    // Configuração inicial do PagBank
    document.addEventListener('DOMContentLoaded', async function () {
        try {
            debug.log('Iniciando configuração do PagBank...');

            // Aguardar o SDK estar disponível
            while (!window.PagSeguro || !window.PagSeguro.encryptCard) {
                await new Promise(resolve => setTimeout(resolve, 100));
            }

            // Aguardar nossa classe de criptografia estar disponível
            while (!window.pagBankEncryption) {
                await new Promise(resolve => setTimeout(resolve, 100));
            }

            debug.log('SDK e classe de criptografia disponíveis');

            // Obter a chave pública do backend
            const response = await fetch('/pagbank/public-key');
            if (!response.ok) {
                throw new Error(`Erro ao obter chave pública: ${response.status}`);
            }

            const data = await response.json();
            if (!data.success || !data.public_key) {
                throw new Error('Chave pública não disponível');
            }

            // Configurar a chave pública
            window.pagBankEncryption.setPublicKey(data.public_key);
            debug.log('PagBank configurado com sucesso');

        } catch (error) {
            debug.error('Erro na configuração do PagBank:', error);
            Swal.fire({
                icon: 'error',
                title: 'Erro na configuração',
                text: 'Não foi possível inicializar o sistema de pagamento. Por favor, recarregue a página.',
                confirmButtonText: 'Recarregar',
                allowOutsideClick: false
            }).then((result) => {
                if (result.isConfirmed) {
                    window.location.reload();
                }
            });
        }
    });

    // Verificar se os scripts foram carregados
    $(document).ready(function () {
        debug.log('Document ready, verificando scripts...');

        // Verificar jQuery
        if (window.jQuery) {
            debug.log('jQuery carregado:', jQuery.fn.jquery);
        } else {
            debug.error('jQuery não carregado!');
        }

        // Verificar PagBank SDK
        if (window.PagSeguro && window.PagSeguro.encryptCard) {
            debug.log('PagBank SDK carregado');
        } else {
            debug.error('PagBank SDK não carregado!');
        }

        // Verificar PagBank Encryption
        if (window.pagBankEncryption) {
            debug.log('PagBank Encryption carregado');
        } else {
            debug.error('PagBank Encryption não carregado!');
        }

        // Verificar Payment Helper
        if (window.processCardPayment) {
            debug.log('Payment Helper carregado');
        } else {
            debug.error('Payment Helper não carregado!');
        }
    });

    // Variáveis para controle de pagamento e download do contrato
    let pagamentoRealizado = false;
    let contratoGerado = false;
    let contratoDownload = false;

    // Verificar sessionStorage para restaurar estado
    try {
        // Verificar se é uma nova sessão e limpar dados de pagamento se necessário
        if (!sessionStorage.getItem('sessaoAtiva')) {
            debug.log('Nova sessão detectada, limpando dados de pagamento anteriores');
            sessionStorage.removeItem('pagamentoRealizado');
            sessionStorage.removeItem('tipoPagamento');
            sessionStorage.removeItem('contratoGerado');
            sessionStorage.removeItem('contratoDownload');
            sessionStorage.setItem('sessaoAtiva', 'true');

            // Remover qualquer mensagem de sucesso existente ao iniciar nova sessão
            setTimeout(function () {
                $('.pagamento-sucesso-mensagem').remove();
            }, 200);
        }

        if (sessionStorage.getItem('pagamentoRealizado') === 'true') {
            pagamentoRealizado = true;
            debug.log('Pagamento realizado: restaurado da sessão');
        } else {
            // Se não há pagamento confirmado, garantir que as mensagens de sucesso sejam removidas
            setTimeout(function () {
                $('.pagamento-sucesso-mensagem').remove();
            }, 200);
        }

        if (sessionStorage.getItem('contratoGerado') === 'true') {
            contratoGerado = true;
            debug.log('Contrato gerado: restaurado da sessão');
        }

        if (sessionStorage.getItem('contratoDownload') === 'true') {
            contratoDownload = true;
            debug.log('Contrato baixado: restaurado da sessão');
        }

        // Se o pagamento foi realizado, redirecionar para Fase 11
        if (pagamentoRealizado) {
            // Verificar se temos assinatura pendente
            const temAssinaturaDigital = sessionStorage.getItem('assinaturaDigitalSelecionada') === 'true' || 
                                       window.assinaturaDigitalAtiva === true || 
                                       (document.getElementById('assinatura-digital') && document.getElementById('assinatura-digital').checked);
            
            const assinaturaValidada = sessionStorage.getItem('assinaturaDigitalValidada') === 'true';

            if (temAssinaturaDigital && !assinaturaValidada) {
                debug.log('🔄 [INICIALIZAÇÃO] Pagamento detectado, mas assinatura digital está PENDENTE. Mantendo na Fase 10 para 2FA.');
                
                // Ir para a fase de pagamento (Fase 10) e forçar o modal 2FA
                setTimeout(function () {
                    $('[id^="step"]').hide();
                    $('#step10').show();
                    updateProgress(10);
                    
                    // Ocultar botões pois o pagamento já foi realizado
                    $('#btn-back-step10').hide();
                    $('#btn-gerar-contrato-demo').hide();
                    
                    // Preencher o ID do pedido no modal para que a validação não falhe após o reload
                    const savedOrderId = sessionStorage.getItem('currentOrderId');
                    if (savedOrderId && $('#order_id_assinatura').length) {
                        $('#order_id_assinatura').val(savedOrderId);
                        debug.log('🔑 Restaurado order_id_assinatura no modal:', savedOrderId);
                    }
                    
                    // Disparar o modal de assinatura digital
                    if (typeof window.abrirModalAssinatura === 'function') {
                        window.abrirModalAssinatura();
                    } else if ($('#modalAssinaturaDigital').length) {
                        $('#modalAssinaturaDigital').modal('show');
                    }
                }, 500);
            } else {
                debug.log('🔄 [INICIALIZAÇÃO] Pagamento detectado - redirecionando para Fase 11');

                // Dar um tempo para os elementos carregarem e depois ir para Fase 11
                setTimeout(function () {
                    // Ocultar todas as fases
                    $('[id^="step"]').hide();

                    // Mostrar apenas a Fase 11
                    $('#step11').show();

                    // Atualizar progresso para Fase 11
                    updateProgress(11);
                    
                    // Restaurar URL do PDF nos botões caso exista
                    const pdfUrl = sessionStorage.getItem('pendingContractUrl');
                    const fileName = sessionStorage.getItem('pendingContractName') || 'contrato.pdf';
                    const publicAccessUrl = sessionStorage.getItem('pendingPublicAccessUrl');
                    
                    if (pdfUrl) {
                        const $btnVer = $('#btn-gerar-contrato-pos-pagamento');
                        if ($btnVer.length) {
                            $btnVer.off('click').on('click', function(e) {
                                e.preventDefault();
                                window.open(pdfUrl, '_blank');
                            }).html('<i class="fas fa-file-pdf me-2"></i>VISUALIZAR CONTRATO');
                        }
                        
                        $('#downloadContratoStep11').attr('href', pdfUrl).attr('download', fileName);
                        $('#downloadContrato').attr('href', pdfUrl).attr('download', fileName);
                        debug.log('📄 [RESTORE] Botões de download do contrato restaurados com URL salva na sessão');
                    }
                    
                    if (publicAccessUrl) {
                        $('#contract-share-url').val(publicAccessUrl);
                        $('.sharing-section').show();
                        debug.log('🔗 [RESTORE] URL de compartilhamento restaurada da sessão');
                    }
                    
                    // Restaurar botões de download extras (cedente, artista, liberação, etc)
                    $('#btn-salvar-dados-liberacao').off('click').on('click', function(e) { e.preventDefault(); if(window.exportarDadosLiberacao) window.exportarDadosLiberacao(false); });
                    $('#btn-salvar-dados-cedente').off('click').on('click', function(e) { e.preventDefault(); if(window.exportarDadosCedente) window.exportarDadosCedente(false); });
                    $('#btn-salvar-dados-artista').off('click').on('click', function(e) { e.preventDefault(); if(window.exportarDadosArtista) window.exportarDadosArtista(false); });
                    $('#btn-salvar-dados-responsavel').off('click').on('click', function(e) { e.preventDefault(); if(window.exportarDadosResponsavel) window.exportarDadosResponsavel(false); });
                    debug.log('💾 [RESTORE] Botões de exportação de dados secundários restaurados');

                    debug.log('✅ [INICIALIZAÇÃO] Usuário redirecionado para Fase 11');
                }, 500);
            }
        }

        // Se chegou aqui, não há pagamento realizado, então garantir interface limpa
        // (código de atualização pós-pagamento removido para evitar conflitos)
    } catch (e) {
        debug.warn('Erro ao acessar sessionStorage:', e);
    }

    // Verificar se o usuário tenta fechar a página sem baixar o contrato
    // Abordagem mais agressiva com múltiplos eventos

    // 1. BeforeUnload - última linha de defesa
    window.addEventListener('beforeunload', function (e) {
        if (pagamentoRealizado && contratoGerado && !contratoDownload) {
            // Forçar um alerta

            // Mensagem padrão do navegador
            const confirmationMessage = 'ATENÇÃO: Você ainda não baixou o contrato de liberação. Tem certeza que deseja sair da página?';
            e.returnValue = confirmationMessage;
            return confirmationMessage;
        }
    });

    // 2. Detectar mouse próximo ao topo da página (onde ficam os controles do navegador)
    // e na área próxima ao "X" de fechar (canto superior direito)
    document.addEventListener('mousemove', function (e) {
        if (pagamentoRealizado && contratoGerado && !contratoDownload) {
            // Se o mouse estiver próximo ao topo da janela (menos de 20px)
            if (e.clientY < 20) {
            }

            // Se o mouse estiver no canto superior direito (onde fica o X para fechar)
            const windowWidth = window.innerWidth;
            if (e.clientY < 40 && e.clientX > windowWidth - 100) {
            }
        }
    });

    // Detectar quando o usuário clica em links ou tenta navegar para outra página
    document.addEventListener('click', function (e) {
        if (pagamentoRealizado && contratoGerado && !contratoDownload) {
            const target = e.target.closest('a[href]');
            if (target && !target.getAttribute('href').startsWith('#')) {
                e.preventDefault();
                return false;
            }
        }
    });

    // 3. Detectar teclas que podem fechar a página (Alt+F4, Ctrl+W)
    document.addEventListener('keydown', function (e) {
        // Alt+F4 ou Ctrl+W
        if ((e.altKey && e.key === 'F4') || (e.ctrlKey && e.key === 'w')) {
            if (pagamentoRealizado && contratoGerado && !contratoDownload) {
                e.preventDefault(); // Tentar prevenir o fechamento
                return false;
            }
        }
    });

    // 4. Periodicamente verificar e lembrar o usuário em intervalos curtos
    function checkDownloadStatus() {
        if (pagamentoRealizado && contratoGerado && !contratoDownload) {
            // Mostrar alerta a cada 30 segundos se o usuário não baixou o contrato
        }
    }

    // Verificar a cada 30 segundos
    const downloadCheckInterval = setInterval(checkDownloadStatus, 30000);

    // Limpar intervalo quando o download for feito
    function limparVerificacoes() {
        clearInterval(downloadCheckInterval);
    }

    // Função auxiliar para gerar QR Code (como fallback caso o arquivo externo não carregue)
    function generateQRCode(qrCodeText, elementId) {
        // Verificar se já incluímos a biblioteca qrcode.js
        if (typeof QRCode === 'undefined') {
            // Adicionar a biblioteca QRCode.js
            const script = document.createElement('script');
            script.src = 'https://cdn.jsdelivr.net/npm/qrcode@1.5.1/build/qrcode.min.js';
            script.onload = function () {
                // Após carregar a biblioteca, criar o QR code
                createQRCodeElement(qrCodeText, elementId);
            };
            document.head.appendChild(script);
        } else {
            // A biblioteca já está carregada, criar o QR code
            createQRCodeElement(qrCodeText, elementId);
        }
    }

    // Função para criar o elemento QR code
    function createQRCodeElement(qrCodeText, elementId) {
        const container = document.getElementById(elementId);
        if (!container) {
            debug.error('Elemento para QR code não encontrado:', elementId);
            return;
        }

        try {
            // Usar o método toCanvas para maior compatibilidade
            QRCode.toCanvas(container, qrCodeText, {
                width: 200,
                margin: 1,
                color: {
                    dark: '#000',
                    light: '#fff'
                }
            }, function (error) {
                if (error) {
                    debug.error('Erro ao gerar QR code:', error);
                    container.innerHTML = '<p class="text-danger">Erro ao gerar QR code. Por favor, use o código PIX abaixo.</p>';
                }
            });
        } catch (error) {
            debug.error('Erro ao gerar QR code:', error);
            container.innerHTML = '<p class="text-danger">Erro ao gerar QR code. Por favor, use o código PIX abaixo.</p>';
        }
    }

    // Aplicar máscaras usando o Inputmask (sem depender do jQuery.inputmask)
    const cpfEl = document.getElementById("cpf");
    if (cpfEl) {
        if ($.fn.mask) {
            $(cpfEl).mask('000.000.000-00');
        } else {
            Inputmask({"mask": "999.999.999-99", "clearIncomplete": false}).mask(cpfEl);
        }
    }

    const artistaCpfEl = document.getElementById("artista_cpf");
    if (artistaCpfEl) {
        if ($.fn.mask) {
            $(artistaCpfEl).mask('000.000.000-00');
        } else {
            Inputmask({"mask": "999.999.999-99", "clearIncomplete": false}).mask(artistaCpfEl);
        }
    }

    // Máscaras para campos do cartão (mesmo padrão do CPF)
    const cartaoNumeroEl = document.getElementById("cartao-numero");
    if (cartaoNumeroEl) Inputmask({"mask": "9999 9999 9999 9999"}).mask(cartaoNumeroEl);

    const cartaoValidadeEl = document.getElementById("cartao-validade");
    if (cartaoValidadeEl) Inputmask({"mask": "99/99"}).mask(cartaoValidadeEl);

    const cartaoCvvEl = document.getElementById("cartao-cvv");
    if (cartaoCvvEl) Inputmask({"mask": "9999"}).mask(cartaoCvvEl);

    // CORREÇÃO: Limpar CPF quando houver preenchimento parcial e perder o foco
    $('#cpf').on('blur', function() {
        const cpfValue = $(this).val().trim();
        const cpfSemMascara = cpfValue.replace(/[^\d]/g, '');

        // Se o CPF tem conteúdo mas não está completo (11 dígitos), limpar o campo
        if (cpfValue && cpfSemMascara.length > 0 && cpfSemMascara.length < 11) {
            debug.log('🧹 CPF com preenchimento parcial detectado - limpando campo');
            $(this).val('');
            $(this).removeClass('is-valid is-invalid');
            $(this).next('.invalid-feedback').hide();

            // Executar validação condicional após limpar o campo
            setTimeout(() => {
                if (typeof window.validarCPFCondicional === 'function') {
                    window.validarCPFCondicional();
                }
            }, 100);
        }
    });
    // Máscaras de telefone com componente customizado
    // Inputmask({"mask": "(99)  أخرى34-9999"}).mask(document.getElementById("telefone"));
    // Inputmask({"mask": "(99) 99999-9999"}).mask(document.getElementById("whatsapp"));
    // Inputmask({"mask": "(99) 99999-9999"}).mask(document.getElementById("artista_telefone"));
    const cepEl = document.getElementById("cep");
    if (cepEl) Inputmask({"mask": "99999-999"}).mask(cepEl);

    const artistaCepEl = document.getElementById("artista_cep");
    if (artistaCepEl) Inputmask({"mask": "99999-999"}).mask(artistaCepEl);

    const responsavelCepEl = document.getElementById("responsavel_cep");
    if (responsavelCepEl) Inputmask({"mask": "99999-999"}).mask(responsavelCepEl);
    // Aplicar máscara monetária usando jQuery Maskmoney
    $('#valor_onus').maskMoney({
        prefix: 'R$ ',
        allowNegative: false,
        thousands: '.',
        decimal: ',',
        affixesStay: true,
        precision: 2
    });

    // Adicionar validação condicional do valor_onus baseado no tipo de liberação
    $('#tipo_liberacao').change(function () {
        const tipoLiberacao = $(this).val();
        const valorOnusInput = $('#valor_onus');

        // Verificar se é um tipo de liberação com ônus
        const isComOnus = tipoLiberacao === 'Simples com ônus' || tipoLiberacao === 'Exclusiva com ônus';
        const isSemOnus = tipoLiberacao === 'Simples sem ônus' || tipoLiberacao === 'Exclusiva sem ônus';

        if (isComOnus) {
            // Habilitar o campo e torná-lo obrigatório
            valorOnusInput.prop('disabled', false);
            valorOnusInput.prop('required', true);
            valorOnusInput.closest('.col-md-6').find('.required').show();
            valorOnusInput.removeClass('is-invalid');

            // ✅ MOSTRAR SEÇÃO DO FAVORECIDO
            $('#secao-favorecido').slideDown(300);

            // Tornar campos do favorecido obrigatórios
            $('#favorecido_nome, #favorecido_chave_pix, #favorecido_num_parcelas, #favorecido_data_primeira').prop('required', true);

            // Focar no campo de valor do ônus
            valorOnusInput.focus();
        } else if (isSemOnus) {
            // Desabilitar o campo, remover obrigatoriedade e limpar valor
            valorOnusInput.prop('disabled', true);
            valorOnusInput.prop('required', false);
            valorOnusInput.closest('.col-md-6').find('.required').hide();
            valorOnusInput.val('');
            valorOnusInput.removeClass('is-invalid');

            // ✅ OCULTAR SEÇÃO DO FAVORECIDO
            $('#secao-favorecido').slideUp(300);

            // Remover obrigatoriedade e limpar campos do favorecido
            $('#favorecido_nome, #favorecido_chave_pix, #favorecido_num_parcelas, #favorecido_data_primeira').prop('required', false).val('');
            $('#grid-parcelas').hide();
            $('#tbody-parcelas').empty();
        } else {
            // Para outros casos (quando o tipo não foi selecionado)
            valorOnusInput.prop('disabled', true);
            valorOnusInput.prop('required', false);
            valorOnusInput.closest('.col-md-6').find('.required').hide();
            valorOnusInput.val('');
            valorOnusInput.removeClass('is-invalid');

            // ✅ OCULTAR SEÇÃO DO FAVORECIDO
            $('#secao-favorecido').slideUp(300);

            // Remover obrigatoriedade e limpar campos do favorecido
            $('#favorecido_nome, #favorecido_chave_pix, #favorecido_num_parcelas, #favorecido_data_primeira').prop('required', false).val('');
            $('#grid-parcelas').hide();
            $('#tbody-parcelas').empty();
        }
    });

    // Trigger change event on page load to set initial state
    $('#tipo_liberacao').trigger('change');

    // ✅ SISTEMA DE PROVISIONAMENTO AUTOMÁTICO DE PARCELAS (MELHORADO)
    function configurarEventosAutomaticos() {
        // Remover eventos anteriores para evitar duplicação
        $('#favorecido_num_parcelas, #favorecido_data_primeira, #valor_onus, #favorecido_nome, #favorecido_chave_pix').off('change input keyup blur');

        // ✅ EVENTOS PARA ATUALIZAÇÃO AUTOMÁTICA
        $('#favorecido_num_parcelas').on('change', function() {
            debug.log('🔢 [AUTO-UPDATE] Número de parcelas alterado:', $(this).val());
            setTimeout(() => gerarCronogramaParcelas(), 100);
        });

        $('#favorecido_data_primeira').on('change input', function() {
            debug.log('📅 [AUTO-UPDATE] Data primeira parcela alterada:', $(this).val());
            setTimeout(() => gerarCronogramaParcelas(), 100);
        });

        $('#valor_onus').on('input keyup blur change', function() {
            debug.log('💰 [AUTO-UPDATE] Valor total alterado:', $(this).val());
            // Delay para permitir formatação de máscara
            setTimeout(() => gerarCronogramaParcelas(), 200);
        });

        // ✅ EVENTO ADICIONAL PARA NOME E CHAVE PIX (PARA VALIDAÇÃO)
        $('#favorecido_nome').on('input blur', function() {
            const nome = $(this).val().trim();
            if (nome) {
                debug.log('👤 [AUTO-UPDATE] Nome favorecido informado:', nome);
                // Validar se tem todos os dados para mostrar cronograma
                setTimeout(() => gerarCronogramaParcelas(), 100);
            }
        });

        $('#favorecido_chave_pix').on('input blur', function() {
            const chave = $(this).val().trim();
            if (chave) {
                debug.log('🏦 [AUTO-UPDATE] Chave PIX informada:', chave);
                // Validar se tem todos os dados para mostrar cronograma
                setTimeout(() => gerarCronogramaParcelas(), 100);
            }
        });

        debug.log('✅ [AUTO-UPDATE] Eventos automáticos configurados para todos os campos do favorecido');
    }

    // ✅ CONFIGURAR EVENTOS AUTOMÁTICOS
    configurarEventosAutomaticos();

// ✅ FUNÇÃO PARA OBTER CRONOGRAMA ATUAL DA TABELA
function obterCronogramaAtual() {
    const cronograma = [];

    // Verificar se a tabela existe e tem dados
    if ($('#tbody-parcelas tr').length === 0) {
        debug.log('📅 [CRONOGRAMA] Tabela vazia, retornando array vazio');
        return cronograma;
    }

    // Iterar sobre as linhas da tabela
    $('#tbody-parcelas tr').each(function(index) {
        const $row = $(this);
        const parcela = index + 1;

        // Obter data da segunda coluna (formato DD/MM/YYYY)
        const dataVencimento = $row.find('td:eq(1)').text().trim();

        // Obter valor da terceira coluna
        let valor = 0;
        const $inputEditavel = $row.find('.valor-parcela-editavel');
        const $valorFixo = $row.find('.valor-parcela-fixo');
        const $valorImportado = $row.find('.valor-parcela-importado');

        if ($inputEditavel.length > 0) {
            // Primeira parcela - campo editável
            valor = parseFloat($inputEditavel.val()) || 0;
            debug.log(`💰 [CRONOGRAMA] Parcela ${parcela} (editável): ${valor}`);
        } else if ($valorFixo.length > 0) {
            // Demais parcelas - valor fixo
            const valorData = $valorFixo.attr('data-valor');
            valor = parseFloat(valorData) || 0;
            debug.log(`💰 [CRONOGRAMA] Parcela ${parcela} (fixo): ${valor}`);
        } else if ($valorImportado.length > 0) {
            // Parcelas importadas - usar data-valor
            const valorData = $valorImportado.attr('data-valor');
            valor = parseFloat(valorData) || 0;
            debug.log(`💰 [CRONOGRAMA] Parcela ${parcela} (importado): ${valor}`);
        }

        if (dataVencimento && valor > 0) {
            cronograma.push({
                parcela: parcela,
                data_vencimento: dataVencimento,
                valor: valor,
                valor_formatado: 'R$ ' + valor.toLocaleString('pt-BR', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2
                })
            });
        }
    });

    debug.log('📋 [CRONOGRAMA] Cronograma coletado:', cronograma);
    return cronograma;
}

    // Máscara para os campos de cartão de crédito - REMOVIDO (aplicado no payment-ready.js)
    // Inputmask({"mask": "9999 9999 9999 9999"}).mask(document.getElementById("cartao-numero"));
    // Inputmask({"mask": "99/99"}).mask(document.getElementById("cartao-validade"));
    // Inputmask({"mask": "9999"}).mask(document.getElementById("cartao-cvv"));

    // Resto do código (movido do script original)

    // Busca CEP automaticamente
    $('#cep').blur(function () {
        // Se houve importação de dados (Fase 4/5/6), não realizar nova consulta de CEP.
        if (window.pularConsultaCepPosImportacao === true || localStorage.getItem('pularConsultaCepPosImportacao') === 'true') {
            debug.log('[CEP FASE 2] Consulta pulada: dados importados.');
            return;
        }
        let cep = $(this).val().replace(/\D/g, '');
        if (cep.length === 8) {
            $.getJSON(`https://viacep.com.br/ws/${cep}/json/`, function (data) {
                if (!data.erro) {
                    if (data.logradouro) $('#logradouro').val(data.logradouro);
                    if (data.bairro) $('#bairro').val(data.bairro);
                    if (data.localidade) $('#cidade').val(data.localidade);
                    if (data.uf) $('#estado').val(data.uf);
                    $('#numero').focus();

                    // CORREÇÃO: Revalidação robusta dos campos após busca do CEP
                    setTimeout(function() {
                        // Validar campos de texto primeiro
                        $('#logradouro').trigger('blur');
                        $('#bairro').trigger('blur');
                        $('#cidade').trigger('blur');

                        // CORREÇÃO: Validação específica e robusta para o campo estado
                        const $estado = $('#estado');
                        const valorEstado = $estado.val();

                        debug.log('[CEP] Validando campo estado após busca CEP:', valorEstado);

                        // Trigger do evento change
                        $estado.trigger('change');

                        // Validação adicional direta
                        if (typeof window.validarCampo === 'function') {
                            const validacao = window.validarCampo($estado[0], 'select', true);
                            debug.log('[CEP] Resultado validação direta estado:', validacao);
                        }

                        // Forçar visual de campo válido se valor existe
                        if (valorEstado && valorEstado !== '') {
                            $estado.removeClass('is-invalid').addClass('is-valid');
                            $estado.next('.invalid-feedback').hide();
                            debug.log('[CEP] Campo estado marcado como válido:', valorEstado);
                        }
                    }, 200);

                    // CORREÇÃO: Segunda validação com delay maior para garantir
                    setTimeout(function() {
                        const $estado = $('#estado');
                        const valorEstado = $estado.val();

                        if (valorEstado && valorEstado !== '') {
                            debug.log('[CEP] Validação final do campo estado:', valorEstado);

                            // Garantir que está marcado como válido
                            $estado.removeClass('is-invalid').addClass('is-valid');
                            $estado.next('.invalid-feedback').hide();

                            // Aplicar efeito visual temporário para indicar preenchimento automático
                            $estado.css({
                                'background-color': '#e8f5e8',
                                'border': '2px solid #28a745'
                            });

                            setTimeout(() => {
                                $estado.css({
                                    'background-color': '',
                                    'border': ''
                                });
                            }, 2000);
                        }
                    }, 500);
                }
            });
        }
    });

    $('#artista_cep').blur(function () {
        // Se houve importação de dados (Fase 4/5/6), não realizar nova consulta de CEP.
        if (window.pularConsultaCepPosImportacao === true || localStorage.getItem('pularConsultaCepPosImportacao') === 'true') {
            debug.log('[CEP ARTISTA] Consulta pulada: dados importados.');
            return;
        }
        let cep = $(this).val().replace(/\D/g, '');
        if (cep.length === 8) {
            $.getJSON(`https://viacep.com.br/ws/${cep}/json/`, function (data) {
                if (!data.erro) {
                    if (data.logradouro) $('#artista_logradouro').val(data.logradouro);
                    if (data.bairro) $('#artista_bairro').val(data.bairro);
                    if (data.localidade) $('#artista_cidade').val(data.localidade);
                    if (data.uf) $('#artista_estado').val(data.uf);
                    $('#artista_numero').focus();

                    // 🔄 Sincronizar com responsável após preenchimento automático
                    setTimeout(function() {
                        if (typeof sincronizarArtistaComResponsavel === 'function') {
                            sincronizarArtistaComResponsavel();
                        }
                    }, 200);

                    // CORREÇÃO: Revalidação robusta dos campos do artista após busca do CEP
                    setTimeout(function() {
                        // Validar campos de texto primeiro
                        $('#artista_logradouro').trigger('blur');
                        $('#artista_bairro').trigger('blur');
                        $('#artista_cidade').trigger('blur');

                        // CORREÇÃO: Validação específica e robusta para o campo estado do artista
                        const $artistaEstado = $('#artista_estado');
                        const valorArtistEstado = $artistaEstado.val();

                        debug.log('[CEP ARTISTA] Validando campo estado do artista após busca CEP:', valorArtistEstado);

                        // Trigger do evento change
                        $artistaEstado.trigger('change');

                        // Validação adicional direta
                        if (typeof window.validarCampo === 'function') {
                            const validacao = window.validarCampo($artistaEstado[0], 'select', true);
                            debug.log('[CEP ARTISTA] Resultado validação direta estado artista:', validacao);
                        }

                        // Forçar visual de campo válido se valor existe
                        if (valorArtistEstado && valorArtistEstado !== '') {
                            $artistaEstado.removeClass('is-invalid').addClass('is-valid');
                            $artistaEstado.next('.invalid-feedback').hide();
                            debug.log('[CEP ARTISTA] Campo estado artista marcado como válido:', valorArtistEstado);
                        }
                    }, 200);

                    // CORREÇÃO: Segunda validação com delay maior para garantir
                    setTimeout(function() {
                        const $artistaEstado = $('#artista_estado');
                        const valorArtistEstado = $artistaEstado.val();

                        if (valorArtistEstado && valorArtistEstado !== '') {
                            debug.log('[CEP ARTISTA] Validação final do campo estado do artista:', valorArtistEstado);

                            // Garantir que está marcado como válido
                            $artistaEstado.removeClass('is-invalid').addClass('is-valid');
                            $artistaEstado.next('.invalid-feedback').hide();

                            // Aplicar efeito visual temporário para indicar preenchimento automático
                            $artistaEstado.css({
                                'background-color': '#e8f5e8',
                                'border': '2px solid #28a745'
                            });

                            setTimeout(() => {
                                $artistaEstado.css({
                                    'background-color': '',
                                    'border': ''
                                });
                            }, 2000);
                        }
                    }, 500);
                }
            });
        }
    });

    // Consulta de CEP para o responsável
    $('#responsavel_cep').blur(function () {
        // Se o artista for o responsável ou houve importação de dados, não realizar nova consulta de CEP.
        if (
            window.artistaEResponsavel === true || window.artistaEResponsavel === 'true' || window.artistaEResponsavel === '1' ||
            window.pularConsultaCepPosImportacao === true || localStorage.getItem('pularConsultaCepPosImportacao') === 'true'
        ) {
            debug.log('[CEP RESPONSAVEL] Consulta pulada: artista é o responsável ou dados importados.');
            return;
        }
        let cep = $(this).val().replace(/\D/g, '');
        if (cep.length === 8) {
            $.getJSON(`https://viacep.com.br/ws/${cep}/json/`, function (data) {
                if (!data.erro) {
                    if (data.logradouro) $('#responsavel_logradouro').val(data.logradouro);
                    if (data.bairro) $('#responsavel_bairro').val(data.bairro);
                    if (data.localidade) $('#responsavel_cidade').val(data.localidade);
                    if (data.uf) $('#responsavel_estado').val(data.uf);
                    $('#responsavel_numero').focus();

                    // Revalidação robusta dos campos do responsável após busca do CEP
                    setTimeout(function() {
                        // Validar campos de texto primeiro
                        $('#responsavel_logradouro').trigger('blur');
                        $('#responsavel_bairro').trigger('blur');
                        $('#responsavel_cidade').trigger('blur');

                        // Validação específica para o campo estado do responsável
                        const $responsavelEstado = $('#responsavel_estado');
                        const valorResponsavelEstado = $responsavelEstado.val();

                        debug.log('[CEP RESPONSAVEL] Validando campo estado do responsável após busca CEP:', valorResponsavelEstado);

                        // Trigger do evento change
                        $responsavelEstado.trigger('change');

                        // Validação adicional direta
                        if (typeof window.validarCampo === 'function') {
                            const validacao = window.validarCampo($responsavelEstado[0], 'select', true);
                            debug.log('[CEP RESPONSAVEL] Resultado validação direta estado responsável:', validacao);
                        }

                        // Forçar visual de campo válido se valor existe
                        if (valorResponsavelEstado && valorResponsavelEstado !== '') {
                            $responsavelEstado.removeClass('is-invalid').addClass('is-valid');
                            $responsavelEstado.next('.invalid-feedback').hide();
                            debug.log('[CEP RESPONSAVEL] Campo estado responsável marcado como válido:', valorResponsavelEstado);
                        }
                    }, 200);

                    // Segunda validação com delay maior para garantir
                    setTimeout(function() {
                        const $responsavelEstado = $('#responsavel_estado');
                        const valorResponsavelEstado = $responsavelEstado.val();

                        if (valorResponsavelEstado && valorResponsavelEstado !== '') {
                            debug.log('[CEP RESPONSAVEL] Validação final do campo estado do responsável:', valorResponsavelEstado);

                            // Garantir que está marcado como válido
                            $responsavelEstado.removeClass('is-invalid').addClass('is-valid');
                            $responsavelEstado.next('.invalid-feedback').hide();

                            // Aplicar efeito visual temporário para indicar preenchimento automático
                            $responsavelEstado.css({
                                'background-color': '#e8f5e8',
                                'border': '2px solid #28a745'
                            });

                            setTimeout(() => {
                                $responsavelEstado.css({
                                    'background-color': '',
                                    'border': ''
                                });
                            }, 2000);
                        }
                    }, 500);
                }
            });
        }
    });

    // Validação da data de liberação baseada na vigência
    $('#vigencia_liberacao, #data_liberacao').on('change', function () {
        validarDataLiberacao();
    });

    function validarDataLiberacao(silent = false) {
        if (window.isClearingForm) return;
        const $dataLiberacao = $('#data_liberacao');
        const $vigencia = $('#vigencia_liberacao');
        const $feedback = $dataLiberacao.next('.invalid-feedback');

        const dataLiberacao = $dataLiberacao.val().trim();
        const vigenciaMeses = parseInt($vigencia.val()) || 0;

        // CORREÇÃO: Verificar primeiro se o campo está vazio (obrigatório)
        if (!dataLiberacao || dataLiberacao === '') {
            if (!silent) {
                $dataLiberacao.removeClass('is-valid').addClass('is-invalid');
                $feedback.text('Por favor, informe a data da liberação.').show();
            }
            return false;
        }

        // Se temos data e vigência, validar o range
        if (dataLiberacao && vigenciaMeses > 0) {
            const hoje = new Date();
            const dataLiberacaoObj = new Date(dataLiberacao);
            const dataMaxima = new Date();
            dataMaxima.setMonth(hoje.getMonth() + vigenciaMeses);

            if (dataLiberacaoObj > dataMaxima) {
                if (!silent) {
                    $dataLiberacao.removeClass('is-valid').addClass('is-invalid');
                    $feedback.text(`A data de liberação não pode ser maior que a data atual mais ${vigenciaMeses} meses.`).show();
                }
                return false;
            }
        }

        // Se chegou até aqui, a data é válida
        if (!silent) {
            $dataLiberacao.removeClass('is-invalid').addClass('is-valid');
            $feedback.hide();
        }
        return true;
    }

    // Template das etapas
    const steps = [
        {
            id: 1,
            title: "Seus Dados Pessoais (Cedente)",
            icon: "fas fa-user"
        },
        {
            id: 2,
            title: "Seu Endereço (Cedente)",
            icon: "fas fa-home"
        },
        {
            id: 3,
            title: "Seus Dados De Contatos (Cedente)",
            icon: "fas fa-phone"
        },
        {
            id: 4,
            title: "Informações da Liberação",
            icon: "fas fa-file-contract"
        },
        {
            id: 5,
            title: "Dados do Artista",
            icon: "fas fa-music"
        },
        {
            id: 6,
            title: "Responsável pela Liberação",
            icon: "fas fa-user-tie"
        },
        {
            id: 7,
            title: "Dados da Letra",
            icon: "fas fa-music"
        },
        {
            id: 8,
            title: "Cláusulas Personalizadas",
            icon: "fas fa-gavel"
        },
        {
            id: 9,
            title: "Compositores da Obra",
            icon: "fas fa-users"
        },
        {
            id: 10,
            title: "Pagamento",
            icon: "fas fa-credit-card"
        }
    ];

    // Armazenar dados do formulário
    let formData = {};

    // Função para atualizar a barra de progresso
    function updateProgress(step) {
        const progress = ((step - 1) / (steps.length - 1)) * 100;
        $('.steps-progress-bar').css('width', progress + '%');

        // Atualizar estado dos círculos de etapa
        $('.step').removeClass('active completed');
        for (let i = 1; i <= steps.length; i++) {
            if (i < step) {
                $(`.step:nth-child(${i})`).addClass('completed');
            } else if (i === step) {
                $(`.step:nth-child(${i})`).addClass('active');
            }
        }
        if (step === 10) {
            $('#btn-novo-contrato').hide();
        }

        // ✅ RESTAURADO: Tratamento específico para Fase 11 (Pós-venda)
        if (step === 11) {
            debug.log('🎯 [FASE 11] Atualizando progresso para pós-venda');

            // Garantir que todos os steps anteriores estejam marcados como completed
            $('.step').removeClass('active completed');
            for (let i = 1; i <= 10; i++) {
                $(`.step:nth-child(${i})`).addClass('completed');
            }
            $('.step:nth-child(11)').addClass('active');

            // Barra de progresso em 100%
            $('.steps-progress-bar').css('width', '100%');

            // Ocultar botões de pagamento se ainda estiverem visíveis
            $('.payment-buttons').hide();
            $('#btn-back-step10').hide();

            debug.log('✅ [FASE 11] Progresso atualizado com sucesso');
        }
    }

    // Função para validar formulário integrada com validação em tempo real
    function originalValidateStep(step, silent = false) {
        let isValid = true;
        debug.log(`🔍 [validateStep] ========== INICIANDO VALIDAÇÃO DA ETAPA ${step} ==========`);

        // Usar as mesmas funções de validação do sistema em tempo real
        const patterns = {
            cpf: /^\d{3}\.\d{3}\.\d{3}\-\d{2}$/,
            email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
            cep: /^\d{5}\-\d{3}$/,
            telefone: /^\(\d{2}\) \d{4,5}\-\d{4}$/,
            nome: /^[a-zA-ZÀ-ÿ0-9\s\-'\.&]{2,}$/,
            nome_artistico: /^[a-zA-ZÀ-ÿ0-9\s\-'\.&\(\)\[\]\{\}\+\=\*\@\#\$\%\^\|\~]{2,}$/
        };

        // Função auxiliar para validação rápida COM mensagens de erro (ou silenciosa)
        function validarCampoRapido(selector, tipo = 'text', obrigatorio = true) {
            const $campo = $(selector);
            const valor = $campo.val() ? $campo.val().trim() : '';
            const $feedback = $campo.next('.invalid-feedback');
            
            if (!silent) debug.log('🔍 [validarCampoRapido] Validando:', selector, 'tipo:', tipo, 'obrigatorio:', obrigatorio, 'valor:', valor);
            
            let valido = true;
            let mensagem = '';

            if (obrigatorio && valor === '') {
                valido = false;
                mensagem = 'Este campo é obrigatório.';
            } else if (valor !== '') {
                switch (tipo) {
                    case 'nome':
                        if (!patterns.nome.test(valor) || valor.length < 2) {
                            valido = false;
                            mensagem = 'Por favor, informe um nome válido.';
                        }
                        break;
                    case 'nome_artistico':
                        if (!patterns.nome_artistico.test(valor) || valor.length < 2) {
                            valido = false;
                            mensagem = 'Por favor, informe um nome artístico válido.';
                        }
                        break;
                    case 'cpf':
                        if (!patterns.cpf.test(valor)) {
                            valido = false;
                            mensagem = 'Por favor, informe um CPF válido.';
                        } else if (typeof window.validarCpfAlgorithm === 'function' && !window.validarCpfAlgorithm(valor)) {
                            valido = false;
                            mensagem = 'CPF inválido (dígitos verificadores incorretos).';
                        }
                        break;
                    case 'email':
                        if (!patterns.email.test(valor)) {
                            valido = false;
                            mensagem = 'Por favor, informe um e-mail válido.';
                        }
                        break;
                    case 'cep':
                        if (!patterns.cep.test(valor)) {
                            valido = false;
                            mensagem = 'Por favor, informe um CEP válido.';
                        }
                        break;
                    case 'telefone':
                        // Verificar se o campo está dentro de um phone-group (formato internacional)
                        const $phoneGroupCampo = $campo.closest('.phone-group');
                        if ($phoneGroupCampo.length) {
                            // Verificar se o campo é obrigatório (whatsapp não é obrigatório)
                            const campoId = $campo.attr('id') || '';
                            const isObrigatorio = campoId !== 'whatsapp' && obrigatorio;
                            // Usar validação internacional flexível, passando o elemento e se é obrigatório
                            if (!window.validarTelefoneInternacional || !window.validarTelefoneInternacional(valor, $campo[0], isObrigatorio)) {
                                valido = false;
                                mensagem = isObrigatorio ? 'Por favor, informe um telefone válido.' : 'Telefone informado é inválido.';
                            }
                        } else {
                            // Usar padrão antigo para compatibilidade
                            if (!patterns.telefone.test(valor)) {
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
                        if (valor === '' || valor === null) {
                            valido = false;
                            mensagem = 'Por favor, selecione uma opção.';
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

            // Aplicar resultado da validação COM mensagem
            // Para campos de telefone, aplicar classes no phone-group em vez do input
            const $phoneGroup = $campo.closest('.phone-group');
            const $target = $phoneGroup.length ? $phoneGroup : $campo;
            
            if (!silent) {
                if (!valido) {
                    $target.removeClass('is-valid').addClass('is-invalid');
                    $campo.removeClass('is-valid').addClass('is-invalid');
                    if ($feedback.length && mensagem) {
                        $feedback.text(mensagem).show();
                    }
                } else {
                    $target.removeClass('is-invalid').addClass('is-valid');
                    $campo.removeClass('is-invalid').addClass('is-valid');
                    if ($feedback.length) {
                        $feedback.hide();
                    }
                }
            }

            if (!valido) isValid = false;

            return valido;
        }

        // Validação condicional especial para CPF/RG
        function validarCPFCompleto() {
            const cpfValue = $('#cpf').val().trim();
            const rgValue = $('#rg').val().trim();
            const orgExpeditorValue = $('#org_expeditor').val().trim();

            const cpfValido = patterns.cpf.test(cpfValue);
            const rgCompleto = rgValue !== '' && orgExpeditorValue !== '';
            const cpfInformado = cpfValue !== '';
            const rgInformado = rgValue !== '';
            const orgInformado = orgExpeditorValue !== '';

            debug.log('🔍 Validação CPF/RG na validateStep:', {
                cpfValue, rgValue, orgExpeditorValue,
                cpfValido, rgCompleto, cpfInformado, rgInformado, orgInformado
            });

            let validacao = true;

            // NOVA LÓGICA: Usar a mesma lógica da validarCPFCondicional

            // 1. Se CPF informado, deve ser válido
            if (cpfInformado) {
                if (cpfValido) {
                    $('#cpf').removeClass('is-invalid').addClass('is-valid');
                    debug.log('✅ CPF válido');
                } else {
                    $('#cpf').removeClass('is-valid').addClass('is-invalid');
                    $('#cpf').next('.invalid-feedback').text('Por favor, informe um CPF válido.').show();
                    validacao = false;
                    debug.log('❌ CPF inválido');
                }
            }

            // 2. Se RG informado, órgão expedidor é obrigatório
            if (rgInformado && orgExpeditorValue === '') {
                $('#org_expeditor').removeClass('is-valid').addClass('is-invalid');
                $('#org_expeditor').next('.invalid-feedback').text('Órgão Expedidor é obrigatório quando RG é informado.').show();
                validacao = false;
                debug.log('❌ RG informado sem órgão expedidor');
            } else if (rgInformado && orgExpeditorValue !== '') {
                    $('#rg').removeClass('is-invalid').addClass('is-valid');
                    $('#org_expeditor').removeClass('is-invalid').addClass('is-valid');
                debug.log('✅ RG completo');
            }

            // 3. Se órgão expedidor informado, RG é obrigatório
            if (orgInformado && rgValue === '') {
                $('#rg').removeClass('is-valid').addClass('is-invalid');
                $('#rg').next('.invalid-feedback').text('RG é obrigatório quando Órgão Expedidor é informado.').show();
                validacao = false;
                debug.log('❌ Órgão expedidor informado sem RG');
            } else if (orgInformado && rgValue !== '') {
                $('#rg').removeClass('is-invalid').addClass('is-valid');
                $('#org_expeditor').removeClass('is-invalid').addClass('is-valid');
                debug.log('✅ Órgão expedidor completo');
            }

            // 4. Pelo menos CPF válido OU RG completo deve existir
            if (!cpfValido && !rgCompleto) {
                // Se nenhum documento válido, mas algum campo preenchido, mostrar erro específico
                if (cpfInformado || rgInformado || orgInformado) {
                    if (cpfInformado && !cpfValido) {
                        // CPF já foi tratado acima
                    }
                    if ((rgInformado || orgInformado) && !rgCompleto) {
                        // RG/Órgão já foram tratados acima
                    }
                    validacao = false;
                    debug.log('❌ Documentos preenchidos mas inválidos');
                } else {
                    // Nenhum documento preenchido - exigir pelo menos um
                    $('#cpf').removeClass('is-valid').addClass('is-invalid');
                    $('#cpf').next('.invalid-feedback').text('Informe CPF ou RG + Órgão Expedidor.').show();
                    validacao = false;
                    debug.log('❌ Nenhum documento informado');
                }
            }

            debug.log('📊 Resultado validação CPF/RG:', validacao);
            return validacao;
        }

        switch (step) {
            case 1:
                // Validar etapa 1 - Dados Pessoais
                validarCampoRapido('#nome_completo', 'nome', true);
                validarCampoRapido('#nome_artistico', 'nome_artistico', true);

                // Validação especial para CPF/RG
                if (!validarCPFCompleto()) {
                    isValid = false;
                }

                // CORREÇÃO: Data de nascimento obrigatória apenas quando CPF preenchido
                const cpfPreenchido = $('#cpf').val().trim() !== '';
                if (cpfPreenchido) {
                validarCampoRapido('#data_nascimento', 'data', true);
                } else {
                    // Se CPF não preenchido, data não é obrigatória, mas se preenchida deve ser válida
                    const dataNascimento = $('#data_nascimento').val().trim();
                    if (dataNascimento !== '') {
                        validarCampoRapido('#data_nascimento', 'data', false);
                    } else {
                        // Limpar validação se não obrigatória e vazia
                        $('#data_nascimento').removeClass('is-invalid is-valid');
                    }
                }

                validarCampoRapido('#nacionalidade', 'text', true);
                break;

            case 2:
                // Validar etapa 2 - Endereço
                // CORREÇÃO: Verificar se checkbox de desativar obrigatoriedade está marcado
                const checkboxEndereco = document.getElementById('desativar_obrigatoriedade_endereco');
                const enderecoObrigatorio = !checkboxEndereco || !checkboxEndereco.checked;

                if (enderecoObrigatorio) {
                    debug.log('📋 Validando endereço (obrigatório)');
                validarCampoRapido('#logradouro', 'text', true);
                validarCampoRapido('#cep', 'cep', true);
                validarCampoRapido('#bairro', 'text', true);
                validarCampoRapido('#cidade', 'text', true);
                validarCampoRapido('#estado', 'select', true);
                } else {
                    debug.log('📋 Endereço marcado como não obrigatório - pulando validação');
                    // Limpar erros de validação se existirem
                    ['logradouro', 'cep', 'bairro', 'cidade', 'estado'].forEach(campo => {
                        $(`#${campo}`).removeClass('is-invalid');
                    });
                }
                break;

            case 3:
                // Validar etapa 3 - Contatos
                validarCampoRapido('#email', 'email', true);
                validarCampoRapido('#telefone', 'telefone', true);
                break;

            case 4:
                // Validar etapa 4 - Informações da Liberação
                debug.log('🔍 [FASE 4] Iniciando validação...');
                
                // Verificar o tipo_liberacao diretamente do DOM
                const tipoLibSelect = document.getElementById('tipo_liberacao');
                const tipoLibValue = tipoLibSelect ? tipoLibSelect.value : '';
                debug.log('🔍 [FASE 4] tipo_liberacao do DOM:', tipoLibValue);
                
                if (!validarCampoRapido('#tipo_liberacao', 'select', true)) {
                    debug.log('❌ [FASE 4] tipo_liberacao falhou');
                    isValid = false;
                }

                // Validação condicional do valor do ônus e campos do favorecido
                let tipoLiberacao = $('#tipo_liberacao').val();
                const tipoSelect = document.getElementById('tipo_liberacao');
                if ((!tipoLiberacao || tipoLiberacao === '') && tipoSelect && tipoSelect.value) {
                    tipoLiberacao = tipoSelect.value;
                }
                
                const isComOnus = tipoLiberacao === 'Simples com ônus' || tipoLiberacao === 'Exclusiva com ônus';
                debug.log('🔍 [FASE 4] tipoLiberacao:', tipoLiberacao, 'isComOnus:', isComOnus);
                
                if (isComOnus) {
                    // Validar valor_onus - com maskMoney o valor pode estar em formato diferente
                    const valorOnusField = $('#valor_onus');
                    let valorOnusRaw = valorOnusField.val();
                    
                    debug.log('🔍 [FASE 4] valor_onus raw:', valorOnusRaw);
                    
                    // Se estiver vazio, verificar o valor do campo DOM diretamente
                    const valorOnusDom = document.getElementById('valor_onus');
                    if ((!valorOnusRaw || valorOnusRaw.trim() === '') && valorOnusDom && valorOnusDom.value) {
                        valorOnusRaw = valorOnusDom.value;
                        debug.log('🔍 [FASE 4] valor_onus via DOM:', valorOnusRaw);
                    }
                    
                    // Verificar se tem valor numérico válido
                    let valorNumerico = '0';
                    if (valorOnusRaw) {
                        // Remover caracteres não numéricos exceto vírgula e ponto
                        valorNumerico = valorOnusRaw.replace(/[^\d,.]/g, '').replace(',', '.');
                        debug.log('🔍 [FASE 4] valor numerico extraído:', valorNumerico);
                    }
                    
                    const valorOnusValido = parseFloat(valorNumerico) > 0;
                    
                    if (!valorOnusValido || !valorOnusRaw || valorOnusRaw.trim() === '') {
                        if (!silent) {
                            valorOnusField.removeClass('is-valid').addClass('is-invalid');
                            valorOnusField.next('.invalid-feedback').text('Por favor, informe o valor do ônus.').show();
                        }
                        isValid = false;
                        if (!silent) debug.log('❌ [FASE 4] Valor do ônus inválido:', valorOnusRaw, '-> numerico:', valorNumerico);
                    } else {
                        if (!silent) {
                            valorOnusField.removeClass('is-invalid').addClass('is-valid');
                            valorOnusField.next('.invalid-feedback').hide();
                        }
                        if (!silent) debug.log('✅ [FASE 4] Valor do ônus válido:', valorOnusRaw);
                    }

                    // ✅ VALIDAR CAMPOS DO FAVORECIDO
                    if (!validarCampoRapido('#favorecido_nome', 'text', true)) {
                        debug.log('❌ [FASE 4] favorecido_nome falhou');
                        isValid = false;
                    }
                    if (!validarCampoRapido('#favorecido_chave_pix', 'text', true)) {
                        debug.log('❌ [FASE 4] favorecido_chave_pix falhou');
                        isValid = false;
                    }
                    if (!validarCampoRapido('#favorecido_num_parcelas', 'select', true)) {
                        debug.log('❌ [FASE 4] favorecido_num_parcelas falhou');
                        isValid = false;
                    }
                    if (!validarCampoRapido('#favorecido_data_primeira', 'date', true)) {
                        debug.log('❌ [FASE 4] favorecido_data_primeira falhou');
                        isValid = false;
                    }
                }

                debug.log('🔍 [FASE 4] Antes de formato_disponibilidade, isValid:', isValid);
                
                if (!validarCampoRapido('#formato_disponibilidade', 'select', true)) {
                    debug.log('❌ [FASE 4] formato_disponibilidade falhou');
                    isValid = false;
                }
                if (!validarCampoRapido('#vigencia_liberacao', 'text', true)) {
                    debug.log('❌ [FASE 4] vigencia_liberacao falhou');
                    isValid = false;
                }

                // CORREÇÃO: Usar apenas validarDataLiberacao() que já trata campo vazio e range
                if (!validarDataLiberacao(silent)) {
                    debug.log('❌ [FASE 4] data_liberacao falhou');
                    isValid = false;
                }
                debug.log('🔍 [FASE 4] Validação completa - isValid:', isValid);
                break;

            case 5:
                // Validar etapa 5 - Dados do Artista
                validarCampoRapido('#artista_nome_artistico', 'nome_artistico', true);
                validarCampoRapido('#artista_nome_completo', 'nome', true);
                validarCampoRapido('#artista_cpf', 'cpf', true);
                validarCampoRapido('#artista_data_nascimento', 'data', false);

                // Dados Residenciais obrigatórios
                validarCampoRapido('#artista_cep', 'cep', true);
                validarCampoRapido('#artista_logradouro', 'text', true);
                validarCampoRapido('#artista_bairro', 'text', true);
                validarCampoRapido('#artista_cidade', 'text', true);
                validarCampoRapido('#artista_estado', 'select', true);

                // Dados de Contato obrigatórios
                validarCampoRapido('#artista_telefone', 'telefone', true);
                break;

            case 6:
                // Validar etapa 6 - Responsável pela Liberação
                debug.log('🔍 [FASE 6] Validando dados do responsável...');

                // Se o artista é o responsável, não validar campos específicos
                if (window.artistaEResponsavel === true) {
                    debug.log('✅ [FASE 6] Artista é responsável - validação pulada');
                    break;
                }

                // Se é outra pessoa, validar campos obrigatórios
                validarCampoRapido('#responsavel_nome_completo', 'nome', true);
                validarCampoRapido('#responsavel_cpf', 'cpf', true);
                validarCampoRapido('#responsavel_data_nascimento', 'data', false);
                validarCampoRapido('#responsavel_cep', 'cep', true);
                validarCampoRapido('#responsavel_logradouro', 'text', true);
                validarCampoRapido('#responsavel_bairro', 'text', true);
                validarCampoRapido('#responsavel_cidade', 'text', true);
                validarCampoRapido('#responsavel_estado', 'select', true);
                validarCampoRapido('#responsavel_telefone', 'telefone', true);
                break;

            case 7:
                // Validar etapa 7 - Dados da Música
                if (!validarCampoRapido('#titulo_musica', 'text', true)) {
                    isValid = false;
                }
                if (!validarCampoRapido('#letra_musica', 'textarea', true)) {
                    isValid = false;
                }
                break;

            case 8:
                // Fase 8 não tem campos obrigatórios
                debug.log('Etapa 8: Cláusulas personalizadas (opcionais)');
                break;

            case 9:
                // Validar etapa 9 - Composição
                // Fase 9 não tem campos obrigatórios para validar no HTML
                // A validação dos compositores é feita via JavaScript
                debug.log('Etapa 9: Validação de compositores (via JavaScript)');
                break;
        }

        // Scroll para o primeiro campo inválido se houver
        if (!isValid && !silent) {
            const $primeiroInvalido = $('.form-control.is-invalid').first();
            if ($primeiroInvalido.length) {
                $('html, body').animate({
                    scrollTop: $primeiroInvalido.offset().top - 100
                }, 300);
                $primeiroInvalido.focus();
            }
        }

        if (!silent) debug.log(`Etapa ${step} ${isValid ? 'válida' : 'inválida'}`);
        return isValid;
    }

    // Função para mostrar mensagem de erro
    function showError(message) {
        Swal.fire({
            icon: 'error',
            title: 'Erro!',
            text: message,
            confirmButtonColor: '#0d6efd'
        });
    }

    // OVERRIDE FINAL: Garantir que a função validateStep seja a correta
    // Isso sobrescreve qualquer versão anterior que possa estar causando problemas
    window.validateStep = function(step, silent = false) {
        let isValid = true;
        
        if (!silent) console.log('🔍 [OVERRIDE validateStep] ========== INICIANDO VALIDAÇÃO DA ETAPA ' + step + ' ==========');
        
        if (step === 4) {
            // Validar etapa 4 - Informações da Liberação
            console.log('🔍 [FASE 4 - OVERRIDE] Validando...');
            
            // Campos básicos
            const tipoLiberacao = $('#tipo_liberacao').val();
            const formatoDisponibilidade = $('#formato_disponibilidade').val();
            const vigenciaLiberacao = $('#vigencia_liberacao').val();
            const dataLiberacao = $('#data_liberacao').val();
            
            console.log('🔍 [FASE 4 - OVERRIDE] tipo_liberacao:', tipoLiberacao);
            console.log('🔍 [FASE 4 - OVERRIDE] formato_disponibilidade:', formatoDisponibilidade);
            console.log('🔍 [FASE 4 - OVERRIDE] vigencia_liberacao:', vigenciaLiberacao);
            console.log('🔍 [FASE 4 - OVERRIDE] data_liberacao:', dataLiberacao);
            
            // Validar campos obrigatórios
            if (!tipoLiberacao || tipoLiberacao === '') {
                if (!silent) $('#tipo_liberacao').addClass('is-invalid');
                isValid = false;
                console.log('❌ [FASE 4 - OVERRIDE] tipo_liberacao vazio');
            } else {
                if (!silent) $('#tipo_liberacao').removeClass('is-invalid').addClass('is-valid');
            }
            
            // Verificar se é com ônus
            if (tipoLiberacao === 'Simples com ônus' || tipoLiberacao === 'Exclusiva com ônus') {
                const valorOnus = $('#valor_onus').val();
                console.log('🔍 [FASE 4 - OVERRIDE] valor_onus:', valorOnus);
                
                if (!valorOnus || valorOnus.trim() === '' || valorOnus === '0,00') {
                    if (!silent) $('#valor_onus').addClass('is-invalid');
                    isValid = false;
                    console.log('❌ [FASE 4 - OVERRIDE] valor_onus vazio');
                } else {
                    if (!silent) $('#valor_onus').removeClass('is-invalid').addClass('is-valid');
                    console.log('✅ [FASE 4 - OVERRIDE] valor_onus OK');
                }
                
                // Validar favorecido
                const favorecidoNome = $('#favorecido_nome').val();
                const favouredPix = $('#favorecido_chave_pix').val();
                const favouredParcelas = $('#favorecido_num_parcelas').val();
                const favouredData = $('#favorecido_data_primeira').val();
                
                console.log('🔍 [FASE 4 - OVERRIDE] favorecido_nome:', favorecidoNome);
                console.log('🔍 [FASE 4 - OVERRIDE] favorecido_chave_pix:', favouredPix);
                console.log('🔍 [FASE 4 - OVERRIDE] favorecido_num_parcelas:', favouredParcelas);
                console.log('🔍 [FASE 4 - OVERRIDE] favorecido_data_primeira:', favouredData);
                
                if (!favorecidoNome || favorecidoNome.trim() === '') { 
                    if (!silent) $('#favorecido_nome').addClass('is-invalid');
                    isValid = false;
                    console.log('❌ [FASE 4 - OVERRIDE] favorecido_nome vazio');
                } else { 
                    if (!silent) $('#favorecido_nome').removeClass('is-invalid').addClass('is-valid');
                    console.log('✅ [FASE 4 - OVERRIDE] favorecido_nome OK');
                }
                
                if (!favouredPix || favouredPix.trim() === '') { 
                    if (!silent) $('#favorecido_chave_pix').addClass('is-invalid'); 
                    isValid = false; 
                    console.log('❌ [FASE 4 - OVERRIDE] favouredPix vazio');
                } else { 
                    if (!silent) $('#favorecido_chave_pix').removeClass('is-invalid').addClass('is-valid');
                    console.log('✅ [FASE 4 - OVERRIDE] favouredPix OK');
                }
                
                if (!favouredParcelas || favouredParcelas === '') { 
                    if (!silent) $('#favorecido_num_parcelas').addClass('is-invalid'); 
                    isValid = false; 
                    console.log('❌ [FASE 4 - OVERRIDE] favorecido_num_parcelas vazio');
                } else { 
                    if (!silent) $('#favorecido_num_parcelas').removeClass('is-invalid').addClass('is-valid');
                    console.log('✅ [FASE 4 - OVERRIDE] favouredParcelas OK');
                }
                
                if (!favouredData || favouredData === '') { 
                    if (!silent) $('#favorecido_data_primeira').addClass('is-invalid'); 
                    isValid = false; 
                    console.log('❌ [FASE 4 - OVERRIDE] favouredData vazio');
                } else { 
                    if (!silent) $('#favorecido_data_primeira').removeClass('is-invalid').addClass('is-valid');
                    console.log('✅ [FASE 4 - OVERRIDE] favouredData OK');
                }
            }
            
            if (!formatoDisponibilidade || formatoDisponibilidade === '') {
                if (!silent) $('#formato_disponibilidade').addClass('is-invalid');
                isValid = false;
            } else {
                if (!silent) $('#formato_disponibilidade').removeClass('is-invalid').addClass('is-valid');
            }
            
            if (!vigenciaLiberacao || vigenciaLiberacao === '') {
                if (!silent) $('#vigencia_liberacao').addClass('is-invalid');
                isValid = false;
            } else {
                if (!silent) $('#vigencia_liberacao').removeClass('is-invalid').addClass('is-valid');
            }
            
            if (!dataLiberacao || dataLiberacao === '') {
                if (!silent) $('#data_liberacao').addClass('is-invalid');
                isValid = false;
            } else {
                if (!silent) $('#data_liberacao').removeClass('is-invalid').addClass('is-valid');
            }
            
            console.log('🔍 [FASE 4 - OVERRIDE] RESULTADO isValid:', isValid);
            return isValid;
        } else if (step === 1) {
            // Validar etapa 1 - Dados do Compositor
            console.log('🔍 [FASE 1 - OVERRIDE] Validando...');
            
            const nome = $('#nome_completo').val();
            const nomeArtistico = $('#nome_artistico').val();
            const cpf = $('#cpf').val();
            const nacionalidade = $('#nacionalidade').val();
            
            console.log('🔍 [FASE 1 - OVERRIDE] nome:', nome);
            console.log('🔍 [FASE 1 - OVERRIDE] nome_artistico:', nomeArtistico);
            console.log('🔍 [FASE 1 - OVERRIDE] cpf:', cpf);
            console.log('🔍 [FASE 1 - OVERRIDE] nacionalidade:', nacionalidade);
            
            // Validar campos obrigatórios
            if (!nome || nome.trim() === '') {
                if (!silent) $('#nome_completo').addClass('is-invalid');
                isValid = false;
            } else {
                if (!silent) $('#nome_completo').removeClass('is-invalid').addClass('is-valid');
            }
            
            if (!nomeArtistico || nomeArtistico.trim() === '') {
                if (!silent) $('#nome_artistico').addClass('is-invalid');
                isValid = false;
            } else {
                if (!silent) $('#nome_artistico').removeClass('is-invalid').addClass('is-valid');
            }
            
            if (!nacionalidade || nacionalidade.trim() === '') {
                if (!silent) $('#nacionalidade').addClass('is-invalid');
                isValid = false;
            } else {
                if (!silent) $('#nacionalidade').removeClass('is-invalid').addClass('is-valid');
            }
            
            // CPF pode estar sem formatação, então aceite
            // Apenas verificar se não está vazio
            if (cpf && cpf.trim().length >= 11) {
                const cpfValidoAlg = typeof window.validarCpfAlgorithm === 'function' ? window.validarCpfAlgorithm(cpf) : true;
                const cpfFormatValid = /^\d{3}\.\d{3}\.\d{3}\-\d{2}$/.test(cpf);
                if (!cpfFormatValid || !cpfValidoAlg) {
                    if (!silent) {
                        $('#cpf').removeClass('is-valid').addClass('is-invalid');
                        $('#cpf').next('.invalid-feedback').text('CPF inválido (dígitos verificadores incorretos).').show();
                    }
                    isValid = false;
                } else {
                    if (!silent) {
                        $('#cpf').removeClass('is-invalid').addClass('is-valid');
                        $('#cpf').next('.invalid-feedback').hide();
                    }
                }
            } else if (cpf && cpf.trim() !== '') {
                // Se foi informado mas não tem 11 dígitos
                if (!silent) {
                    $('#cpf').removeClass('is-valid').addClass('is-invalid');
                    $('#cpf').next('.invalid-feedback').text('CPF deve ter 11 dígitos.').show();
                }
                isValid = false;
            } else {
                // Se vazio
                if (!silent) {
                    $('#cpf').removeClass('is-valid').addClass('is-invalid');
                    $('#cpf').next('.invalid-feedback').text('Este campo é obrigatório.').show();
                }
                isValid = false;
            }
            
            if (!silent) console.log('🔍 [FASE 1 - OVERRIDE] RESULTADO isValid:', isValid);
            return isValid;
        }
        
        // Para outras etapas, usar a função original
        if (!silent) console.log('🔍 [OVERRIDE] Encaminhando para validação original da etapa', step);
        return originalValidateStep(step, silent); // Corrigido para realmente validar as outras etapas
    };

    // Atualiza estado do botão de avançar na etapa atual
    window.checkCurrentStepValidity = function(step) {
        const isValid = window.validateStep(step, true); // true = silent validation
        const nextButton = document.getElementById(`btn-continue-step${step}`);
        if (nextButton) {
            if (isValid) {
                nextButton.removeAttribute('disabled');
                nextButton.style.opacity = '1';
                nextButton.style.cursor = 'pointer';
            } else {
                nextButton.setAttribute('disabled', 'disabled');
                nextButton.style.opacity = '0.6';
                nextButton.style.cursor = 'not-allowed';
            }
        }
    };

    // Adiciona event listeners para monitorar mudanças nos campos e validar em tempo real
    $(document).on('input change', '.form-control, .form-select, input[type="radio"], input[type="checkbox"]', function() {
        const stepContainer = $(this).closest('[id^="step"]');
        if (stepContainer.length) {
            const stepId = parseInt(stepContainer.attr('id').replace('step', ''));
            if (!isNaN(stepId)) {
                window.checkCurrentStepValidity(stepId);
            }
        }
    });

    // Inicializa a validação da etapa 1 assim que o script carregar
    setTimeout(() => {
        window.checkCurrentStepValidity(1);
    }, 500);

    // Função para navegar entre etapas
    function navigateToStep(currentStep, nextStep) {
        console.log(`Navegando da etapa ${currentStep} para a etapa ${nextStep}`);

        // Validar o formulário ao avançar para a próxima etapa
        if (nextStep > currentStep) {
            console.log(`🔍 [navigateToStep] Vai chamar validateStep(${currentStep})`);
            const validationResult = window.validateStep(currentStep);
            console.log(`🔍 [navigateToStep] validateStep retornou:`, validationResult);
            if (!validationResult) {
                console.log('🔍 [navigateToStep] Validação falhou, retornando false');
                return false;
            }
        }

        // Armazenar dados do passo atual
        if (currentStep === 1) {
            formData.fase1 = {
                nome_completo: $('#nome_completo').val(),
                nome_artistico: $('#nome_artistico').val(),
                cpf: $('#cpf').val(),
                data_nascimento: $('#data_nascimento').val(),
                nacionalidade: $('#nacionalidade').val(),
                rg: $('#rg').val(),
                org_expeditor: $('#org_expeditor').val()
            };
        } else if (currentStep === 2) {
            // Verificar se checkbox de desabilitar endereço está marcado
            window.limparCamposEnderecoSeDesabilitado();

            formData.fase2 = {
                cep: $('#cep').val(),
                logradouro: $('#logradouro').val(),
                bairro: $('#bairro').val(),
                cidade: $('#cidade').val(),
                estado: $('#estado').val(),
                numero: $('#numero').val(),
                complemento: $('#complemento').val()
            };
        } else if (currentStep === 3) {
            formData.fase3 = {
                email: $('#email').val(),
                telefone: $('#telefone').val(),
                whatsapp: $('#whatsapp').val()
            };
        }

        // Esconder a seção atual e mostrar a próxima
        $('#step' + currentStep).hide();
        $('#step' + nextStep).show();

        // Checar a validade inicial da etapa recém carregada
        window.checkCurrentStepValidity(nextStep);

        // ✅ VERIFICAR ESTADO DO BOTÃO AVANÇAR AO ENTRAR NA FASE 6
        if (nextStep === 6) {
            debug.log('🔍 [FASE 6] Entrando na Fase 6 - verificando se usuário já completou esta fase');

            // Verificar se já existe uma escolha prévia ou dados preenchidos
            const temEscolhaPrevia = typeof window.artistaEResponsavel !== 'undefined' && window.artistaEResponsavel !== null;
            const temDadosResponsavel = $('#responsavel_nome_completo').val() && $('#responsavel_nome_completo').val().trim() !== '';
            const formularioVisivel = $('#form-responsavel').is(':visible');
            const perguntaOculta = $('#pergunta-responsavel').is(':hidden');

            debug.log('🔍 [FASE 6] Verificações:');
            debug.log('   - Escolha prévia:', temEscolhaPrevia, '(valor:', window.artistaEResponsavel, ')');
            debug.log('   - Dados responsável:', temDadosResponsavel);
            debug.log('   - Formulário visível:', formularioVisivel);
            debug.log('   - Pergunta oculta:', perguntaOculta);

            const btnContinue = $('#btn-continue-step6');

            // ✅ CRITÉRIO MAIS RIGOROSO: SÓ HABILITAR SE REALMENTE JÁ COMPLETOU
            // Deve ter: escolha válida E dados preenchidos E localStorage válido
            const temStorageValido = localStorage.getItem('artistaEResponsavel') !== null &&
                                   localStorage.getItem('artistaEResponsavel') !== 'undefined' &&
                                   localStorage.getItem('artistaEResponsavel') !== '';

            debug.log('   - Storage localStorage:', localStorage.getItem('artistaEResponsavel'));
            debug.log('   - Storage válido:', temStorageValido);

            const faseTotalmenteCompletada = temEscolhaPrevia &&
                                           temDadosResponsavel &&
                                           temStorageValido &&
                                           (formularioVisivel && perguntaOculta);

            debug.log('🎯 [FASE 6] Fase totalmente completada?', faseTotalmenteCompletada);

            if (faseTotalmenteCompletada) {
                // ✅ FASE REALMENTE COMPLETADA - MANTER BOTÃO HABILITADO
                btnContinue.prop('disabled', false);
                btnContinue.css({
                    'opacity': '1',
                    'cursor': 'pointer'
                });
                debug.log('✅ [FASE 6] Botão Avançar HABILITADO - usuário já completou totalmente esta fase');
            } else {
                // 🔒 PRIMEIRA VEZ OU INCOMPLETO - SEMPRE DESABILITAR
                btnContinue.prop('disabled', true);
                btnContinue.css({
                    'opacity': '0.6',
                    'cursor': 'not-allowed'
                });
                debug.log('🔒 [FASE 6] Botão Avançar DESABILITADO - primeira visita ou fase incompleta');

                // ✅ GARANTIR QUE A PERGUNTA SEJA MOSTRADA NA PRIMEIRA VEZ
                if (!temEscolhaPrevia || !temStorageValido) {
                    $('#pergunta-responsavel').show();
                    $('#form-responsavel').hide();
                    debug.log('👆 [FASE 6] Pergunta forçadamente exibida - primeira visita detectada');
                }
                
                // ✅ FORÇAR HABILITAÇÃO DOS BOTÕES DE PERGUNTA SEMPRE (Solicitado pelo usuário)
                // Movemos para fora do IF para garantir que fiquem ativos mesmo se houver importação
                $('#btn-artista-responsavel, #btn-outra-pessoa-responsavel').prop('disabled', false).css({
                    'opacity': '1',
                    'cursor': 'pointer'
                });
                
                // ✅ RESETAR ESTADO DO BOTÃO IMPORTAR POR SEGURANÇA NA ENTRADA
                $('#btn-importar-txt-responsavel, #btn-importar-txt-responsavel-desktop')
                    .prop('disabled', true).addClass('lf-is-disabled');
                    
                if (typeof updateStep6Status === 'function') {
                    updateStep6Status();
                }
            }
        }

                // Verificar se está entrando na fase 7 e atualizar o compositor principal
        if (nextStep === 7) {
            // 🔒 PROTEÇÃO: Só definir automaticamente se não há dados importados ou compositor principal vazio
            const compositorAtual = $('#compositor_principal_nome').text().trim();
            const dadosImportados = window.dadosForamImportados;

            if (!dadosImportados && !compositorAtual) {
                const nomeArtistico = $('#nome_artistico').val() || $('#nome_completo').val() || 'Compositor Principal';
                $('#compositor_principal_nome').text(nomeArtistico);
                debug.log('Entrando na etapa 7, compositor principal definido como:', nomeArtistico);
            } else {
                debug.log('Entrando na etapa 7, mantendo compositor principal existente:', compositorAtual);
            }
        }

        // 🔒 Verificar se está entrando na fase 9 e desabilitar campos se dados foram importados
        if (nextStep === 9) {
            const dadosImportados = window.dadosForamImportados;

            if (dadosImportados) {
                debug.log('🔒 [FASE 9] Dados foram importados - desabilitando campos da fase 9');
                setTimeout(() => {
                    desabilitarCamposFase9();
                    // ✅ Aplicar percentuais imediatamente ao entrar na Fase 9 usando dados globais
                    if (window.compositoresImportados && window.compositoresImportados.length > 0) {
                        debug.log('🎯 [FASE 9] Aplicando percentuais com compositores importados globais...');
                        aplicarPercentuaisCorretosAposImportacao(window.compositoresImportados);
                    } else if (window.dadosImportadosJsonCompleto) {
                        // Caso tenhamos guardado o JSON completo
                        debug.log('🎯 [FASE 9] Tentando extrair compositores do JSON completo armazenado...');
                        try {
                            aplicarPercentuaisAposImportacaoCompleta(window.dadosImportadosJsonCompleto);
                        } catch (e) {
                            debug.log('❌ [FASE 9] Erro ao aplicar percentuais a partir do JSON completo:', e);
                        }
                    } else {
                        debug.log('❌ [FASE 9] Sem dados globais para aplicar percentuais imediatamente');
                    }
                }, 500); // Pequeno delay para garantir que a fase foi carregada
            } else {
                debug.log('✅ [FASE 9] Nenhuma importação detectada - campos da fase 9 permanecem habilitados');
            }

            // 🚫 REORGANIZAÇÃO AUTOMÁTICA TEMPORARIAMENTE DESABILITADA
            // A reorganização pode interferir com a importação de dados JSON
            if (typeof reorganizarCompositores === 'function' && !window.dadosForamImportados) {
                debug.log('Executando reorganização automática ao entrar na etapa 7');
                setTimeout(() => {
                    reorganizarCompositores();
                }, 200);
            } else if (window.dadosForamImportados) {
                debug.log('Reorganização automática pulada - dados foram importados');
            } else {
                debug.warn('[AVISO] Função reorganizarCompositores não encontrada');
            }

            // 🔒 PROTEÇÃO: Só executar recálculo automático se não há dados importados
            const precisaRecalcular = !window.dadosForamImportados;
            debug.log('Recálculo automático necessário:', precisaRecalcular);

            // Mostrar loader dentro dos percentuais
            setTimeout(() => {
                // Criar e mostrar loader se não existir
                let loader = document.getElementById('percentuais-loader');
                if (!loader) {
                    const percentualContainer = document.getElementById('percentual-container');
                    if (percentualContainer) {
                        loader = document.createElement('div');
                        loader.id = 'percentuais-loader';
                        loader.style.cssText = 'text-align: center; margin-top: 10px; padding: 10px;';
                        loader.innerHTML = `
                <div class="spinner-border spinner-border-sm text-primary" role="status">
                  <span class="visually-hidden">Recalculando percentuais...</span>
                </div>
                <div style="font-size: 12px; color: #6c757d; margin-top: 5px;">Recalculando percentuais...</div>
              `;
                        percentualContainer.appendChild(loader);
                    }
                }
                if (loader) {
                    loader.style.display = 'block';
                }

                // Executar recalcularPercentuaisIguais após mostrar o loader (só se necessário)
                setTimeout(() => {
                    if (precisaRecalcular && typeof recalcularPercentuaisIguais === 'function') {
                        recalcularPercentuaisIguais();
                        debug.log('Percentuais recalculated automatically');
                    } else if (!precisaRecalcular) {
                        debug.log('Recalculo pulado - dados foram importados');
                    } else {
                        debug.warn('[AVISO] Função recalcularPercentuaisIguais não encontrada');
                    }

                    // Ocultar loader após executar a função
                    if (loader) {
                        loader.style.display = 'none';
                    }
                }, 800);
            }, 100);

            // Disparar evento personalizado para a etapa 7
            $(document).trigger('show-step7');
        }

        // Atualizar a barra de progresso
        updateProgress(nextStep);

        // Se estiver avançando para a etapa 10, atualizar resumo da liberação
        if (nextStep === 10) {
            debug.log('Atualizando resumo da liberação ao navegar para etapa 10...');

            // Forçar a exibição dos botões de pagamento
            $('.payment-buttons').show();
            $('#btn-pagar-pix, #btn-pagar-cartao').prop('disabled', false);

                    // ✅ CORREÇÃO: Habilitar botão de retorno na fase 10
        debug.log('✅ [FASE 10] Habilitando navegação de retorno');
        $("#btn-back-step10").show().prop('disabled', false);

            // CORREÇÃO: Garantir que o botão gerar contrato demo esteja sempre visível na fase 10
            $('#btn-gerar-contrato-demo').show().css('display', 'inline-block');
            debug.log('[CORREÇÃO] Botão demo forçado a ficar visível na fase 10');

            // ✅ CORREÇÃO RACE CONDITION: Múltiplas tentativas para capturar parceiros importados via delay
            // Os compositores importados são adicionados com timeout de 2.5s cada (data-import.js L279)
            // Por isso fazemos retentativas progressivas para garantir que todos sejam capturados
            function tentarAtualizarResumoParceiros(tentativa) {
                atualizarResumoLiberacao();
                atualizarResumoParceiros();
                $('#btn-gerar-contrato-demo').show().css('display', 'inline-block');
                if (tentativa === 1) verificarCupomGratuitoFase10();
            }

            // Tentativa imediata
            setTimeout(function () { tentarAtualizarResumoParceiros(1); }, 100);
            // Tentativa após 1.5s (1 parceiro importado já deve estar no DOM)
            setTimeout(function () { tentarAtualizarResumoParceiros(2); }, 1500);
            // Tentativa após 3s (até 2 parceiros)
            setTimeout(function () { tentarAtualizarResumoParceiros(3); }, 3000);
            // Tentativa após 5s (até 3 parceiros)
            setTimeout(function () { tentarAtualizarResumoParceiros(4); }, 5000);
            // Tentativa final após 8s (até 4 parceiros)
            setTimeout(function () { tentarAtualizarResumoParceiros(5); }, 8000);
        }

        // 🎯 NOTA: Com a nova abordagem de redirecionamento, não precisamos mais de bloqueios manuais
        // Os usuários que importam dados são redirecionados diretamente para o checkout (Fase 10)

        return true;
    }

    // 🎯 FUNÇÃO REMOVIDA: bloquearCamposFase9AposImportacao
    // Não é mais necessária com a nova abordagem de redirecionamento automático

    // 🔒 Função para ocultar botão "Voltar" da Fase 10 após importação
    function bloquearBotaoVoltarFase10() {
        debug.log('🔒 [PROTEÇÃO] Ocultando botão "Voltar" da Fase 10 após importação de dados');

        const btnVoltar = $('#btn-back-step10');
        if (btnVoltar.length) {
            // Ocultar o botão completamente
            btnVoltar.hide();

            // Marcar botão como bloqueado para evitar que outras funções o mostrem novamente
            btnVoltar.addClass('bloqueado-importacao').attr('data-bloqueado', 'true');

            debug.log('✅ [PROTEÇÃO] Botão "Voltar" da Fase 10 ocultado com sucesso');
        } else {
            debug.log('⚠️ [PROTEÇÃO] Botão "Voltar" da Fase 10 não encontrado');
        }
    }

    // 🛡️ Função para verificar se botão deve permanecer oculto (proteção adicional)
    function verificarProtecaoBotaoVoltar() {
        if (window.dadosForamImportados === true) {
            const btnVoltar = $('#btn-back-step10');
            if (btnVoltar.length && btnVoltar.attr('data-bloqueado') === 'true') {
                btnVoltar.hide();
                debug.log('🔒 [PROTEÇÃO] Mantendo botão "Voltar" oculto - dados importados');
            }
        }
    }

    // 🛡️ Função segura para mostrar botão "Voltar" respeitando proteção
    function mostrarBotaoVoltarSeguro() {
        const btnVoltar = $('#btn-back-step10');

        // Se dados foram importados, não mostrar o botão
        if (window.dadosForamImportados === true) {
            debug.log('🔒 [PROTEÇÃO] Impedindo exibição do botão "Voltar" - dados importados');
            return false;
        }

        // Caso contrário, mostrar normalmente
        if (btnVoltar.length) {
            btnVoltar.show();
            debug.log('✅ [NAVEGAÇÃO] Botão "Voltar" exibido normalmente');
            return true;
        }

        return false;
    }

    // 🛡️ Configurar proteção automática global do botão "Voltar"
    function configurarProtecaoGlobalBotaoVoltar() {
        debug.log('🛡️ [PROTEÇÃO] Configurando proteção global do botão "Voltar"');

        // Interceptar tentativas de mostrar o botão via jQuery
        const btnVoltar = $('#btn-back-step10');
        if (btnVoltar.length) {
            // Observer para detectar mudanças de visibilidade
            const observer = new MutationObserver(function(mutations) {
                mutations.forEach(function(mutation) {
                    if (mutation.type === 'attributes' && mutation.attributeName === 'style') {
                        if (window.dadosForamImportados === true && btnVoltar.attr('data-bloqueado') === 'true') {
                            if (btnVoltar.is(':visible')) {
                                btnVoltar.hide();
                                debug.log('🔒 [PROTEÇÃO] Botão "Voltar" foi automaticamente ocultado novamente');
                            }
                        }
                    }
                });
            });

            observer.observe(btnVoltar[0], {
                attributes: true,
                attributeFilter: ['style', 'class']
            });

            debug.log('✅ [PROTEÇÃO] Observer configurado para o botão "Voltar"');
        }
    }

    // 🔓 Função para reabilitar navegação completa (para validação)
    function reabilitarNavegacaoCompleta() {
        debug.log('🔓 [VALIDAÇÃO] Reabilitando navegação completa para validação de dados');

        // Garantir que todos os botões de navegação estejam visíveis e habilitados
        $('#btn-back-step10').show().prop('disabled', false).removeClass('bloqueado-importacao').removeAttr('data-bloqueado');
        $('#btn-back-step9').show().prop('disabled', false);
        $('#btn-back-step8').show().prop('disabled', false);
        $('#btn-back-step7').show().prop('disabled', false);
        $('#btn-back-step6').show().prop('disabled', false);
        $('#btn-back-step5').show().prop('disabled', false);

        // Limpar estilos de bloqueio
        $('#btn-back-step10').css({
            Opacity: '',
            Cursor: '',
            BackgroundColor: '',
            BorderColor: ''
        }).html('<i class="fas fa-arrow-left"></i> Anterior');

        debug.log('✅ [VALIDAÇÃO] Navegação completa reabilitada');
    }

    // Função para atualizar os botões após pagamento bem-sucedido
    function atualizarBotoesAposPagemento(tipoPagamento) {
        debug.log('Atualizando botões após pagamento:', tipoPagamento);

        // Verificação adicional para evitar execução indevida
        if (!pagamentoRealizado && !window.pagamentoRealizado && !sessionStorage.getItem('pagamentoRealizado')) {
            debug.log('Aviso: Tentativa de atualizar botões sem pagamento confirmado.');
            // Se estivermos na etapa 10 e sem pagamento confirmado, manter os botões de pagamento visíveis
            if ($('#step10').is(':visible')) {
                $('.payment-buttons').show();
                $('#btn-back-step10').show();
                return; // Interromper a execução
            }
        }

        // Verificar se tem assinatura digital para controlar a navegação para Fase 11
        // NOTA: A abertura do modal de assinatura é responsabilidade do código específico de cada
        // método de pagamento (PIX: _js_pix.blade.php, Cartão: _js_pix.blade.php, Créditos: _js_pix.blade.php)
        const temAssinaturaDigital = $('#assinatura-digital').is(':checked');

        // Ocultar os botões de pagamento
        $('.payment-buttons').hide();

        // Ocultar botões de navegação inferiores
        $('#btn-back-step10').hide();

        // Atualizar o botão de gerar contrato
        $('#btn-gerar-contrato')
            .removeClass('btn-success')
            .addClass('btn-warning')
            .html('<i class="fas fa-file-download"></i> Baixar Contrato')
            .prop('disabled', false)
            .addClass('pulsate-button')
            .css('display', 'block')
            .css('margin', '0 auto');

        // Remover mensagem existente para evitar duplicação
        $('.pagamento-sucesso-mensagem').remove();

        /* // Adicionar uma mensagem informativa
        $('.payment-buttons').after(`
            <div class="alert alert-success pagamento-sucesso-mensagem mt-3">
              <i class="fas fa-check-circle me-2"></i>
              <span>Pagamento ${tipoPagamento === 'pix' ? 'PIX' : 'com cartão'} realizado com sucesso! Agora você pode gerar e baixar seu contrato. Uma cópia também será enviada para seu email.</span>
            </div>
         `);*/

        // Atualizar o título da seção de pagamento
        $('.section-title:contains("Pagamento")').html(`
          <i class="fas fa-check-circle section-icon text-success"></i>
          Checkout Top
        `);

        // Armazenar estado no sessionStorage
        try {
            // Garantir que as variáveis de controle estejam atualizadas
            pagamentoRealizado = true;
            window.pagamentoRealizado = true;

            sessionStorage.setItem('pagamentoRealizado', 'true');
            sessionStorage.setItem('tipoPagamento', tipoPagamento);
            debug.log('Estado de pagamento armazenado: realizado =', true, 'tipo =', tipoPagamento);
            
            // ✅ SALVAMENTO AUTOMÁTICO E TRANSPARENTE
            if (window.debug) debug.log('🤖 [AUTO-SAVE] Iniciando sincronização automática de perfis...');
            try {
                if (typeof window.exportarDadosCedente === 'function') window.exportarDadosCedente(true);
                if (typeof window.exportarDadosLiberacao === 'function') window.exportarDadosLiberacao(true);
                if (typeof window.exportarDadosArtista === 'function') window.exportarDadosArtista(true);
                if (typeof window.exportarDadosResponsavel === 'function') window.exportarDadosResponsavel(true);
            } catch (e) {
                console.error('⚠️ [AUTO-SAVE] Erro no salvamento automático:', e);
            }
        } catch (e) {
            debug.warn('Erro ao salvar no sessionStorage:', e);
        }

        // ✅ Redirecionamento para Fase 11 apenas quando NÃO há assinatura digital
        // Quando há assinatura digital, a navegação ocorre após validação do código 2FA
        // via navegarParaFase11() disparada no _js_assinatura.blade.php
        if (!temAssinaturaDigital) {
            debug.log('🎯 [PÓS-VENDA] Sem assinatura digital - redirecionando para Fase 11');

            // Aguardar um pouco para o usuário ver a confirmação
            setTimeout(() => {
                // Navegar para a Fase 11 (Pós-venda)
                navigateToStep(10, 11);

                // Atualizar indicadores de progresso
                updateProgress(11);

                debug.log('✅ [PÓS-VENDA] Usuário redirecionado para Fase 11 com sucesso');
            }, 2000); // 2 segundos de delay para visualização
        } else {
            debug.log('⏳ [PÓS-VENDA] Assinatura digital pendente de validação 2FA - aguardando para navegar para Fase 11');
        }
    }

    // Adicionar evento de clique aos bullets para navegação
    $('.step').click(function () {
        // Desabilitar a navegação por clique nos bullets
        return false;

        /* Código antigo desabilitado
      const targetStep = $(this).index() + 1;
      const currentStep = $('.step.active').index() + 1;

      // Só permite navegar para etapas já completadas ou a próxima etapa
      if (targetStep <= currentStep || targetStep === currentStep + 1) {
        navigateToStep(currentStep, targetStep);
      }
      */
    });

    // Botão para preencher dados de teste
    $('#btn-preencher-teste').click(function () {
        // Etapa 1: Dados do Cliente
        $('#nome_completo').val('Manoel Benedito de Carvalho Neto').removeClass('is-invalid');
        $('#nome_artistico').val('Nétone Carvalho').removeClass('is-invalid');
        $('#cpf').val('19.161.647.0001-23').removeClass('is-invalid');
        $('#data_nascimento').val('1990-01-01').removeClass('is-invalid');
        $('#nacionalidade').val('Brasileiro(a)').removeClass('is-invalid');
        $('#rg').val('1234567890').removeClass('is-invalid');
        $('#org_expeditor').val('SSP/BA').removeClass('is-invalid');

        // Etapa 2: Seu Endereço
        $('#cep').val('40170-010').removeClass('is-invalid');
        $('#logradouro').val('Rua José Alves').removeClass('is-invalid');
        $('#numero').val('40').removeClass('is-invalid');
        $('#complemento').val('').removeClass('is-invalid');
        $('#bairro').val('Nova Brasília de Itapuã').removeClass('is-invalid');
        $('#cidade').val('Salvador').removeClass('is-invalid');
        $('#estado').val('BA').removeClass('is-invalid');

        // Etapa 3: Seus Dados De Contatos
        $('#email').val('nethonecarvalho@gmail.com').removeClass('is-invalid');
        $('#telefone').val('(71) 99999-8888').removeClass('is-invalid');
        $('#whatsapp').val('(71) 99999-8888').removeClass('is-invalid');
        $('#redes_sociais').val('@netonecarvalho').removeClass('is-invalid');

        // Etapa 4: Informações da Liberação
        $('#tipo_liberacao').val('Exclusiva com ônus').removeClass('is-invalid').trigger('change');
        $('#valor_onus').val('6500,00').removeClass('is-invalid').trigger('input');
        $('#vigencia_liberacao').val('12').removeClass('is-invalid');
        $('#formato_disponibilidade').val('Todos (físicos e digitais)').removeClass('is-invalid');
        let dataAtual = new Date();
        let dataFormatada = dataAtual.toISOString().split('T')[0];
        $('#data_liberacao').val(dataFormatada).removeClass('is-invalid');
        
        // Forçar exibição da seção do favorecido
        $('#secao-favorecido').show();
        
        // Preencher campos do favorecido
        $('#favorecido_nome').val('Manoel Benedito de Carvalho Neto').removeClass('is-invalid');
        $('#favorecido_chave_pix').val('068.577.575-50').removeClass('is-invalid');
        $('#favorecido_num_parcelas').val('1').removeClass('is-invalid').trigger('change');
        $('#favorecido_data_primeira').val('2025-09-15').removeClass('is-invalid');

        // Etapa 5: Dados do Artista
        $('#artista_nome_artistico').val('Grupo Musical Top').removeClass('is-invalid');
        $('#artista_nome_completo').val('João da Silva Santos').removeClass('is-invalid');
        $('#artista_cpf').val('987.654.321-00').removeClass('is-invalid');
        $('#artista_data_nascimento').val('1985-05-15').removeClass('is-invalid');
        $('#artista_cep').val('41000-000').removeClass('is-invalid');
        $('#artista_logradouro').val('Rua das Flores').removeClass('is-invalid');
        $('#artista_numero').val('123').removeClass('is-invalid');
        $('#artista_complemento').val('Apt 101').removeClass('is-invalid');
        $('#artista_bairro').val('Bairro Jardim').removeClass('is-invalid');
        $('#artista_cidade').val('Salvador').removeClass('is-invalid');
        $('#artista_estado').val('BA').removeClass('is-invalid');
        $('#artista_telefone').val('(71) 98888-7777').removeClass('is-invalid');
        $('#artista_email').val('joao@grupomusical.com.br').removeClass('is-invalid');

        // Etapa 6: Título e Letra da Música
        $('#titulo_musica').val('Melodia do Compositor').removeClass('is-invalid');
        $('#letra_musica').val(`Verso 1
Sob o céu da Bahia, nossa música nasceu
No coração da cidade, onde tudo aconteceu
Com acordes de violão, e melodias de paixão
O compositor sonhou, com sua inspiração

Refrão
Compositor, compositor
Sua arte é única, seu talento é um primor
Compositor, compositor
Sua música no ar, seu legado é de amor

Verso 2
Nas noites de serenata, sua voz ecoou
Na alma da cidade, seu ritmo se espalhou
O som que vem do coração, não conhece limitação
E no compasso da vida, tudo se transformou

Refrão
Compositor, compositor
Sua arte é única, seu talento é um primor
Compositor, compositor
Sua música no ar, seu legado é de amor

Verso 3
A música é universal, transcende toda fronteira
Conecta povos e culturas, de maneira verdadeira
Cada nota, cada acorde, é uma parte da história
Que o compositor escreveu, com sua alma e memória

Refrão
Compositor, compositor
Sua arte é única, seu talento é um primor
Compositor, compositor
Sua música no ar, seu legado é de amor

Verso Final
No palco da vida, sua música ressoa
É poesia em forma de som, que no ar ecoa
O legado que você deixa, jamais se apagará
Compositor da Bahia, sua arte permanecerá`).removeClass('is-invalid');

        // Etapa 7: Compositores da Obra com percentuais iguais
        $('#percentuais_iguais_sim').prop('checked', true).trigger('change');

        // Atualizar nome do compositor principal
        $('#compositor_principal_nome').text('Manoel Benedito de Carvalho Neto');

        // Compositores existentes
        let compositoresExistentes = $('#compositores_existentes');
        // Remover todos os compositores existentes exceto o principal
        $('#compositores_existentes .composer-item:not(#compositor-principal)').remove();

        // Adicionar compositor adicional
        $('#compositores_existentes').append(`
        <div class="composer-item">
          <div class="flex-grow-1">
            <strong>Compositor Adicional</strong>
            <div class="d-flex justify-content-between align-items-center mt-2 me-2 gap-3">
              <span class="lf-fs-16 text-muted"><span class="composer-name">Maria da Silva</span></span>
              <div class="d-flex align-items-center flex-shrink-0">
                  <span class="percentage-badge">50.00%</span>
                  <button type="button" class="remove-btn">
                    <i class="fas fa-trash"></i>
                  </button>
              </div>
            </div>
          </div>
        </div>
      `);

        // Atualizar percentuais
        // 🔒 CORREÇÃO: Não recalcular se dados foram importados
        if (!window.dadosForamImportados) {
            recalcularPercentuaisIguais();
        } else {
            debug.log('🔒 Recálculo bloqueado - dados foram importados, mantendo percentuais originais');
        }

        // Evento de remoção de compositores é tratado de forma delegada em #compositores_existentes .remove-btn

        // Etapa 8: Cláusulas Personalizadas
        // Simulando adição de cláusulas
        let clausulasExistentes = $('#clausulas_existentes');
        clausulasExistentes.html(`
        <div class="composer-item">
          <div class="flex-grow-1">
            <strong>Cláusula #1</strong>
            <div>
              <p>O COMPOSITOR compromete-se a disponibilizar a obra musical para uso promocional pelo ARTISTA em eventos ao vivo sem custo adicional durante o período de vigência deste contrato.</p>
            </div>
          </div>
          <button type="button" class="remove-btn">
            <i class="fas fa-trash"></i>
          </button>
        </div>
        <div class="composer-item">
          <div class="flex-grow-1">
            <strong>Cláusula Personalizada #2</strong>
            <div>
              <p>O ARTISTA compromete-se a mencionar o nome do COMPOSITOR em todas as apresentações públicas da obra musical.</p>
            </div>
          </button>
        </div>
      `);

        // Exibir mensagem de sucesso
        Swal.fire({
            icon: 'success',
            title: 'Dados preenchidos!',
            text: 'Os dados de teste foram preenchidos em todas as etapas do formulário.',
            confirmButtonColor: '#0d6efd'
        }).then(() => {
            // Após clicar em OK, navegamos para a fase 9
            $('.form-section').hide();
            $('#step10').show();
            updateProgress(10);

            // Atualizar o resumo de liberação
            atualizarResumoLiberacao();

            // Garantir que os botões de pagamento estejam visíveis
            $('.payment-buttons').show();
            $('#btn-pagar-pix, #btn-pagar-cartao').prop('disabled', false);
            // Garantir que o botão Anterior (btn-back-step10) esteja visível
            $("#btn-back-step10").show();

            // Atualizar o texto dos botões com o valor correto
            atualizarValorOriginalTaxaDisplay();
            
            // Verificar o estado dos campos de acordo com o percentual total
            setTimeout(function() {
                verificarBotaoAdicionarCompositor();
            }, 100);
        });
    });

    // Botões de navegação
    $('#btn-continue-step1').click(function () {
        navigateToStep(1, 2);
    });

    // Adicionar cláusula personalizada
    $('#btn-add-clausula').click(function () {
        const texto = $('#nova_clausula').val();

        if (texto) {
            // Contar cláusulas existentes
            const numClausulas = $('#clausulas_existentes .composer-item').length + 1;

            // Adicionar nova cláusula
            const novoItem = `
          <div class="composer-item">
            <div class="flex-grow-1">
              <strong>Cláusula #${numClausulas}</strong>
              <div>
                <p>${texto}</p>
              </div>
            </div>
            <button type="button" class="remove-btn">
              <i class="fas fa-trash"></i>
            </button>
          </div>
        `;

            $('#clausulas_existentes').append(novoItem);

            // Limpar campo
            $('#nova_clausula').val('');
            // Evento de remoção de cláusulas é tratado de forma delegada em #clausulas_existentes .remove-btn
        } else {
            Swal.fire({
                icon: 'error',
                title: 'Texto vazio',
                text: 'Digite o texto da cláusula personalizada.',
                confirmButtonColor: '#0d6efd'
            });
        }
    });

    $('#btn-back-step2').click(function () {
        navigateToStep(2, 1);
    });

    $('#btn-continue-step2').click(function () {
        navigateToStep(2, 3);
    });

    $('#btn-back-step3').click(function () {
        navigateToStep(3, 2);
    });

    $('#btn-continue-step3').click(function () {
        // Verificar se o WhatsApp está vazio e atribuir o telefone
        const telefone = $('#telefone').val();
        const whatsapp = $('#whatsapp').val();

        if (!whatsapp || whatsapp.trim() === '') {
            if (telefone && telefone.trim() !== '') {
                $('#whatsapp').val(telefone);
                debug.log('WhatsApp vazio - atribuído valor do telefone:', telefone);
            }
        }

        navigateToStep(3, 4);
    });

    $('#btn-back-step4').click(function () {
        navigateToStep(4, 3);
    });

    $('#btn-continue-step4').click(function () {
        // Forçar leitura do valor diretamente do DOM para garantir que pegue o valor correto
        const valorOnusField = document.getElementById('valor_onus');
        const tipoLiberacao = document.getElementById('tipo_liberacao');
        
        console.log('🔍 [FASE 4] Botão clicado - tipo_liberacao:', tipoLiberacao ? tipoLiberacao.value : 'N/A');
        console.log('🔍 [FASE 4] Botão clicado - valor_onus:', valorOnusField ? valorOnusField.value : 'N/A');
        
        // Disparar eventos para garantir que maskMoney atualize o valor
        $(valorOnusField).trigger('blur');
        
        // Pequeno atraso para garantir que qualquer operação de preenchimento esteja completa
        setTimeout(function() {
            const result = navigateToStep(4, 5);
            console.log('🔍 [FASE 4] navigateToStep retornou:', result);
            
            // Se falhar, avançar manualmente para diagnóstico com atualização robusta
            if (result === false) {
                console.warn('⚠️ [FASE 4] Validação falhou, mas avançando via bypass de diagnóstico para Step 5...');
                $('#step4').hide();
                $('#step5').show();
                
                // ✅ CORREÇÃO: Usar função global de progresso em vez de manipulação de índice absoluto eq()
                if (typeof updateProgress === 'function') {
                    updateProgress(5);
                } else {
                    $(`.step:nth-child(5)`).addClass('active');
                    $('.steps-progress-bar').css('width', '44.4%');
                }
            }
        }, 100);
    });

    $('#btn-back-step5').click(function () {
        navigateToStep(5, 4);
    });

    $('#btn-continue-step5').click(function () {
        navigateToStep(5, 6);
    });

    $('#btn-back-step6').click(function () {
        navigateToStep(6, 5);
    });

    // Event listeners para os botões da fase 6
    $('#btn-artista-responsavel').click(function () {
        debug.log('🔘 [FASE 6] Usuário escolheu: Artista é o responsável');
        
        // Marcar que o artista é o responsável ANTES da sincronização
        window.artistaEResponsavel = true;
        localStorage.setItem('artistaEResponsavel', 'true');

        // 🔄 Usar nossa função de sincronização automática
        if (typeof sincronizarArtistaComResponsavel === 'function') {
            sincronizarArtistaComResponsavel();
        }

        // Ocultar pergunta e mostrar formulário preenchido
        $('#pergunta-responsavel').hide();
        $('#form-responsavel').show();

        // Bloquear campos para edição (já que é um espelho do artista)
        $('#form-responsavel input, #form-responsavel select').prop('disabled', true);
        
        // Desabilitar botão de importar (não necessário se o artista é o responsável)
        $('#btn-importar-txt-responsavel, #btn-importar-txt-responsavel-desktop')
            .prop('disabled', true).addClass('lf-is-disabled').css('opacity', '0.6');

        updateStep6Status();
    });

    $('#btn-outra-pessoa-responsavel').click(function () {
        debug.log('🔘 [FASE 6] Usuário escolheu: Outra pessoa é o responsável');
        
        // Se é outra pessoa, mostrar formulário para preenchimento
        $('#pergunta-responsavel').hide();
        $('#form-responsavel').show();

        // Habilitar todos os campos para preenchimento manual ou importação
        $('#form-responsavel input, #form-responsavel select').prop('disabled', false);
        
        // ✅ HABILITAR BOTÃO DE IMPORTAR (Solicitado pelo usuário)
        $('#btn-importar-txt-responsavel, #btn-importar-txt-responsavel-desktop')
            .prop('disabled', false).removeClass('lf-is-disabled').css('opacity', '1');

        // Marcar que o artista NÃO é o responsável
        window.artistaEResponsavel = false;
        localStorage.setItem('artistaEResponsavel', 'false');

        // ✅ MANTER AVANÇAR DESABILITADO (será habilitado via updateStep6Status quando válido)
        updateStep6Status();
    });

    // Função para atualizar o status do botão Avançar na Fase 6
    function updateStep6Status() {
        // Garantir que a função só execute se estivermos na etapa 6 ou se os elementos existirem
        const $step6 = $('#step6');
        const isArtista = window.artistaEResponsavel === true || localStorage.getItem('artistaEResponsavel') === 'true';
        let isValid = false;

        if (isArtista) {
            // Se o artista é o responsável, o preenchimento é automático e sempre considerado válido para avançar
            isValid = true;
        } else {
            // Se outra pessoa, validar campos obrigatórios mínimos para habilitar o botão Avançar
            const nome = $('#responsavel_nome_completo').val() || '';
            const cpf = $('#responsavel_cpf').val() || '';
            const cep = $('#responsavel_cep').val() || '';
            const logradouro = $('#responsavel_logradouro').val() || '';
            const telefone = $('#responsavel_telefone').val() || '';

            // Critérios básicos de preenchimento para habilitar o botão "Avançar"
            isValid = nome.trim().length > 3 && 
                      cpf.trim().length >= 11 && 
                      cep.trim().length >= 8 && 
                      logradouro.trim().length > 3 &&
                      telefone.trim().length >= 8;
        }

        const btnContinue = $('#btn-continue-step6');
        if (isValid) {
            btnContinue.prop('disabled', false).removeClass('lf-is-disabled').css({
                'opacity': '1',
                'cursor': 'pointer'
            });
            debug.log('✅ [FASE 6] Validação concluída - Botão Avançar habilitado');
        } else {
            btnContinue.prop('disabled', true).addClass('lf-is-disabled').css({
                'opacity': '0.6',
                'cursor': 'not-allowed'
            });
            debug.log('🔒 [FASE 6] Validação pendente - Botão Avançar desabilitado');
        }
    }

    // Adicionar listeners para os campos da Fase 6 para validação em tempo real
    $(document).on('input change blur', '#responsavel_nome_completo, #responsavel_cpf, #responsavel_cep, #responsavel_logradouro, #responsavel_telefone', function() {
        updateStep6Status();
    });

    $('#btn-continue-step6').click(function () {
        debug.log('🔍 [FASE 6] Botão continuar clicado');
        debug.log('🔍 [FASE 6] window.artistaEResponsavel:', window.artistaEResponsavel);

        // Se o artista é o responsável, avançar diretamente
        if (window.artistaEResponsavel === true) {
            debug.log('✅ [FASE 6] Artista é responsável - avançando diretamente');
        navigateToStep(6, 7);
            return;
        }

        debug.log('🔍 [FASE 6] Verificando campos obrigatórios...');

        // Se é outra pessoa, verificar se os campos obrigatórios estão preenchidos
        let camposObrigatorios = [
            '#responsavel_nome_completo',
            '#responsavel_cpf',
            '#responsavel_cep',
            '#responsavel_logradouro',
            '#responsavel_bairro',
            '#responsavel_cidade',
            '#responsavel_estado',
            '#responsavel_telefone'
        ];

        let camposVazios = [];
        let valoresCampos = {};

        camposObrigatorios.forEach(function(campo) {
            const valor = $(campo).val();
            valoresCampos[campo] = valor;
            debug.log(`🔍 [FASE 6] Campo ${campo}: "${valor}"`);

            if (!valor || valor.trim() === '') {
                camposVazios.push(campo);
                debug.log(`⚠️ [FASE 6] Campo vazio: ${campo}`);
            }
        });

        debug.log('📊 [FASE 6] Valores dos campos:', valoresCampos);
        debug.log('📊 [FASE 6] Campos vazios:', camposVazios);

        if (camposVazios.length > 0) {
            debug.log('❌ [FASE 6] Campos obrigatórios não preenchidos');
            // Se há campos vazios, mostrar erro
            Swal.fire({
                title: 'Campos Obrigatórios',
                text: 'Por favor, preencha todos os campos obrigatórios do responsável pela liberação.',
                icon: 'warning',
                confirmButtonColor: '#0d6efd'
            });

            // Destacar campos vazios
            camposVazios.forEach(function(campo) {
                $(campo).addClass('is-invalid');
                debug.log(`❌ [FASE 6] Campo marcado como inválido: ${campo}`);
            });
        } else {
            debug.log('✅ [FASE 6] Todos os campos estão preenchidos - avançando');
            // Se todos os campos estão preenchidos, avançar normalmente
            navigateToStep(6, 7);
        }
    });

    $('#btn-back-step7').click(function () {
        navigateToStep(7, 6);
    });

    $('#btn-continue-step7').click(function () {
        // ✅ VALIDAÇÃO OBRIGATÓRIA DA FASE 7 - PRIMEIRA COISA A FAZER!
        debug.log('🔍 [FASE 7] Validando campos obrigatórios...');

        let isValid = true;

        // Validar título da música
        const tituloMusica = $('#titulo_musica').val().trim();
        if (tituloMusica === '') {
            $('#titulo_musica').addClass('is-invalid').removeClass('is-valid');
            $('#titulo_musica').next('.invalid-feedback').show(); // ✅ FORÇAR EXIBIÇÃO
            isValid = false;
            debug.log('❌ [FASE 7] Título da música vazio');
        } else {
            $('#titulo_musica').removeClass('is-invalid').addClass('is-valid');
            $('#titulo_musica').next('.invalid-feedback').hide(); // ✅ ESCONDER QUANDO VÁLIDO
            debug.log('✅ [FASE 7] Título da música válido');
        }

        // Validar letra da música
        const letraMusica = $('#letra_musica').val().trim();
        debug.log('🎵 [FASE 7] Valor da letra:', `"${letraMusica}"`);
        debug.log('🎵 [FASE 7] Comprimento da letra:', letraMusica.length);

        if (letraMusica === '') {
            $('#letra_musica').addClass('is-invalid').removeClass('is-valid');
            let $feedback = $('#letra_musica').next('.invalid-feedback');

            debug.log('🎵 [FASE 7] Elemento feedback encontrado:', $feedback.length);

            // ✅ FALLBACK: Criar feedback dinamicamente se não existir
            if ($feedback.length === 0) {
                debug.log('🎵 [FASE 7] Criando feedback dinamicamente...');
                $feedback = $('<div class="invalid-feedback" class="d-block">Por favor, informe a letra da música.</div>');
                $('#letra_musica').after($feedback);
            } else {
                debug.log('🎵 [FASE 7] Texto do feedback:', $feedback.text());
                $feedback.show().css('display', 'block !important');
            }

            isValid = false;
            debug.log('❌ [FASE 7] Letra da música vazia - feedback deveria estar visível');
        } else {
            $('#letra_musica').removeClass('is-invalid').addClass('is-valid');
            $('#letra_musica').next('.invalid-feedback').hide();
            debug.log('✅ [FASE 7] Letra da música válida');
        }

        // ❌🛑 SE INVÁLIDO, PARAR TUDO IMEDIATAMENTE - NÃO EXECUTAR MAIS NADA
        if (!isValid) {
            debug.log('❌ [FASE 7] VALIDAÇÃO FALHOU - PARANDO EXECUÇÃO IMEDIATAMENTE');

            // Scroll para o primeiro campo inválido
            const $primeiroInvalido = $('.form-control.is-invalid').first();
            if ($primeiroInvalido.length) {
                $('html, body').animate({
                    scrollTop: $primeiroInvalido.offset().top - 100
                }, 300);
                $primeiroInvalido.focus();
            }

            Swal.fire({
                title: 'Campos Obrigatórios',
                text: 'Por favor, preencha todos os campos obrigatórios: Título da Música e Letra da Música.',
                icon: 'warning',
                confirmButtonColor: '#0d6efd'
            });

            // 🛑 PARAR EXECUÇÃO COMPLETA - NÃO CHAMAR verificarTermosMusicaisAntesDeAvancar
            return false;
        }

        debug.log('✅ [FASE 7] Validação passou - prosseguindo para verificação de termos musicais');

                // ✅ SÓ CHEGA AQUI SE TODOS OS CAMPOS ESTIVEREM PREENCHIDOS
        // Verificar se há termos musicais na letra antes de avançar
        window.verificarTermosMusicaisAntesDeAvancar(function() {
            debug.log('✅ [FASE 7] Verificação de termos musicais concluída - processando dados...');

            // ✅ MOVIDO: Lógica de processamento do compositor principal (do manipulador antigo)
            const compositorPrincipal = $('#compositor_principal_nome').text().trim() || $('#nome_artistico').val();
            debug.log('Compositor principal ao avançar:', compositorPrincipal);

            if (compositorPrincipal) {
                // Remover qualquer duplicata final
                $('#compositores_existentes .composer-item:not(#compositor-principal)').each(function () {
                    const textoItem = $(this).find('p').text();
                    let nomeItem = '';

                    if (textoItem.includes(' - ')) {
                        nomeItem = textoItem.split(' - ')[0].trim();
                    } else {
                        const spanNome = $(this).find('.composer-name').text().trim();
                        nomeItem = spanNome || textoItem.trim();
                    }

                    if (nomeItem.toLowerCase() === compositorPrincipal.toLowerCase()) {
                        debug.log('Removendo duplicata final antes de avançar:', textoItem);
                        $(this).remove();
                    }
                });
            }

            const percentualPrincipal = $('#compositor-principal .percentage-badge').text().replace('%', '').trim();

            // 🔒 CORREÇÃO: Se dados foram importados, usar o percentual correto do JSON
            let percentualCorreto = percentualPrincipal;
            
            debug.log('🔍 [DEBUG] Verificando condições para correção:');
            debug.log('🔍 [DEBUG] window.dadosForamImportados:', window.dadosForamImportados);
            debug.log('🔍 [DEBUG] window.compositoresImportados:', window.compositoresImportados);
            debug.log('🔍 [DEBUG] compositorPrincipal:', compositorPrincipal);
            debug.log('🔍 [DEBUG] percentualPrincipal (do DOM):', percentualPrincipal);
            
            if (window.dadosForamImportados && window.compositoresImportados) {
                debug.log('🔍 [DEBUG] Condições atendidas, buscando compositor no JSON...');
                debug.log('🔍 [DEBUG] Lista de compositores no JSON:', window.compositoresImportados.map(c => `${c.nome} (${c.percentual}%)`));
                
                const compositorPrincipalNoJson = window.compositoresImportados.find(compositor => 
                    compositor.nome.toLowerCase().trim() === compositorPrincipal.toLowerCase().trim()
                );
                
                debug.log('🔍 [DEBUG] Compositor encontrado no JSON:', compositorPrincipalNoJson);
                
                if (compositorPrincipalNoJson) {
                    percentualCorreto = compositorPrincipalNoJson.percentual;
                    debug.log(`🔒 [CORREÇÃO] Usando percentual do JSON para ${compositorPrincipal}: ${percentualCorreto}%`);
                } else {
                    debug.log(`❌ [DEBUG] Compositor principal "${compositorPrincipal}" não encontrado no JSON`);
                }
            } else {
                debug.log('❌ [DEBUG] Condições não atendidas para correção');
            }

            // Armazenar os dados do compositor principal para exportação
            sessionStorage.setItem('compositorPrincipal', JSON.stringify({
                nome: compositorPrincipal,
                percentual: percentualCorreto
            }));

            debug.log('Dados do compositor principal armazenados:', {
                nome: compositorPrincipal,
                percentual: percentualCorreto
            });

            // 🔒 PROTEÇÃO: Só atualizar nome do compositor principal se estiver vazio ou não há dados importados
            const compositorAtualTexto = $('#compositor_principal_nome').text().trim();
            const dadosImportados = window.dadosForamImportados;

            if (!dadosImportados && !compositorAtualTexto) {
            $('#compositor_principal_nome').text($('#nome_artistico').val() || 'Compositor Principal');
                debug.log('Compositor principal atualizado automaticamente');
            } else {
                debug.log('Mantendo compositor principal existente:', compositorAtualTexto);
            }

            debug.log('✅ [FASE 7] Navegando para Fase 8...');
        navigateToStep(7, 8);
        });
    });

    $('#btn-back-step8').click(function () {
        navigateToStep(8, 7);
    });

    $('#btn-continue-step8').click(function () {
        // Verificar estado dos campos de adição de composers antes de navegar
        setTimeout(function() {
            verificarBotaoAdicionarCompositor();
        }, 100);
        navigateToStep(8, 9);
    });

    $('#btn-back-step9').click(function () {
        navigateToStep(9, 8);
    });

    // No momento que exibe o step 10 (etapa de pagamento), ajustar os botões
    $('#btn-continue-step9').click(function () {
        // Finalizar qualquer edição de percentual aberta antes de validar e avançar
        $('#compositores_existentes .percentage-edit-group').each(function () {
            const fn = $(this).data('finalizar');
            if (typeof fn === 'function') fn();
        });

        // Sincronizar percentual do compositor principal
        const percPrincipalAtual = $('#compositor-principal .percentage-badge').text().replace('%', '').trim();
        if (percPrincipalAtual !== '') {
            $('#percentual_cedido').val(percPrincipalAtual);
        }

        // Garantir que a soma feche exatamente em 100% em qualquer modo (iguais ou não), exceto importados
        if (!window.dadosForamImportados) {
            const totalCentisimos = calcularTotalPercentualCentisimos();
            if (totalCentisimos !== 10000) {
                verificarBotaoAdicionarCompositor();
                const diferenca = (Math.abs(totalCentisimos - 10000) / 100).toFixed(2);
                const msg = totalCentisimos > 10000
                    ? `A soma dos percentuais excede 100% em ${diferenca}%. Ajuste os percentuais para fechar exatamente 100%.`
                    : `A soma dos percentuais está abaixo de 100% (faltam ${diferenca}%). Ajuste os percentuais para fechar exatamente 100%.`;
                Swal.fire({
                    icon: 'warning',
                    title: 'Percentual inválido',
                    text: msg,
                    confirmButtonColor: '#4352AF'
                });
                return;
            }
        }

        // Garantir que não estamos considerando um pagamento anterior
        pagamentoRealizado = false;
        window.pagamentoRealizado = false;
        sessionStorage.removeItem('pagamentoRealizado');

        // Navegar para o passo 10
        navigateToStep(9, 10);

        // Atualizar resumo da liberação ao entrar na etapa 10
        setTimeout(function () {
            debug.log('Atualizando resumo da liberação após navegação para etapa 10...');

            // Remover qualquer mensagem de sucesso de pagamento existente
            $('.pagamento-sucesso-mensagem').remove();

            // Forçar a exibição de todos os itens do resumo
            $('.payment-summary-item').each(function () {
                $(this).show();
                debug.log('Exibindo item de resumo:', $(this).attr('id'));
            });

            // Garantir que os botões de pagamento estejam visíveis
            $('.payment-buttons').show();

            // Garantir que o botão btn-back-step10 esteja visível
            $('#btn-back-step10').show();

            // Garantir que todos os campos estejam visíveis e atualizados
            atualizarResumoLiberacao();
            atualizarResumoParceiros();
        }, 300);
    });

    // Função para atualizar o resumo da liberação na etapa 10
    window.atualizarResumoLiberacao = function() {
        // Tipo de liberação com valor do ônus, se aplicável
        let tipoLiberacao = $('#tipo_liberacao').val() || 'Não informado';

        // Adicionar valor do ônus quando o tipo de liberação for "com ônus"
        if (tipoLiberacao.includes('com ônus')) {
            const valorOnus = $('#valor_onus').val() || '0,00';
            tipoLiberacao += ` (R$ ${valorOnus})`;
        }

        $('#resumo_tipo_liberacao').text(tipoLiberacao);
        debug.log('Tipo de liberação atualizado:', tipoLiberacao);

        // Vigência da liberação com unidade de tempo
        let vigencia = $('#vigencia_liberacao').val() || 'Não informado';
        if (vigencia !== 'Não informado') {
            // Determinar a unidade de tempo (por padrão, meses)
            const unidadeTempo = "meses";
            vigencia = `${vigencia} ${unidadeTempo}`;
        }
        $('#resumo_vigencia').text(vigencia);
        debug.log('Vigência atualizada:', vigencia);

        // Formato de disponibilidade
        let formatoDisponibilidade = $('#formato_disponibilidade').val() || 'Não informado';
        $('#resumo_formato_disponibilidade').text(formatoDisponibilidade);
        debug.log('Formato de disponibilidade atualizado:', formatoDisponibilidade);

        // Percentual do compositor principal
        let percentualCompositorPrincipal = $('#percentual_cedido').val() || 'Não informado';
        if (percentualCompositorPrincipal !== 'Não informado') {
            percentualCompositorPrincipal = `${percentualCompositorPrincipal}%`;
        }
        $('#resumo_percentual').text(percentualCompositorPrincipal);
        debug.log('Percentual do compositor principal atualizado:', percentualCompositorPrincipal);

        // Atualizar Nome do compositor principal com o percentual
        const nomeCompositor = $('#compositor_principal_nome').text() || $('#nome_completo').val() || $('#nome_artistico').val() || 'Não informado';
        $('#resumo_compositor_principal').text(`${nomeCompositor} (${percentualCompositorPrincipal})`);
        debug.log('Nome do compositor principal atualizado:', nomeCompositor);

        // Compositores parceiros
        let compositoresParceirosArr = [];
        $('#compositores_existentes .composer-item:not(#compositor-principal)').each(function () {
            const nomeElement = $(this).find('strong');
            let nome = nomeElement.text().trim();
            // Remover "Compositor Adicional" do nome, se presente
            if (nome === 'Compositor Adicional') {
                nome = $(this).find('span.text-muted').text().trim() || nome;
            }
            if (!nome) {
                // Em alguns layouts, o nome não tem classe text-muted mas está no span sem classe ou num div
                nome = $(this).find('div > span:first-child').text().trim() || 'Desconhecido';
            }
            const percentualTexto = $(this).find('.percentage-badge').text().trim();
            compositoresParceirosArr.push(`${nome} (${percentualTexto})`);
        });

        let compositoresParceiros = compositoresParceirosArr.length > 0 ? compositoresParceirosArr.join(', ') : 'Nenhum compositor parceiro';
        $('#resumo_compositores_parceiros').text(compositoresParceiros);
        debug.log('Compositores parceiros atualizados:', compositoresParceiros);

        // Custo de Geração em Créditos (inteiro, do banco via window.baseAmount)
        const subtotalCreditos = Math.round(window.baseAmount || 4);
        $('#valor-subtotal').text(`${subtotalCreditos} crédito(s)`);
        debug.log('Custo de geração:', subtotalCreditos);

        // Custo de Assinatura Digital
        const signatureCost = Math.round(window.signatureAmount || 1);
        const assinaturaCreditos = $('#assinatura-digital').is(':checked') ? signatureCost : 0;
        $('#valor-assinatura-digital').text(`+ ${assinaturaCreditos} crédito(s)`);
        debug.log('Custo de assinatura:', assinaturaCreditos);

        // Verificar se há desconto (em créditos)
        const valorDescontoFinal = $('#valor_desconto_final').val();
        let descontoValor = 0;
        if (valorDescontoFinal && parseFloat(valorDescontoFinal) > 0) {
            descontoValor = parseFloat(valorDescontoFinal);
            const descontoFormatado = `- ${descontoValor} crédito(s)`;
            $('#valor-desconto-cupom').text(descontoFormatado);
            $('#desconto-cupom-linha').show();
            $('#valor-desconto-cupom').parent().show();
        } else {
            $('#desconto-cupom-linha').hide();
            $('#valor-desconto-cupom').parent().hide();
        }

        // Calcular o valor total a deduzir em créditos
        const valorTotal = Math.max(0, Math.round(subtotalCreditos + assinaturaCreditos - descontoValor));
        $('#valor-total').text(`${valorTotal} crédito(s)`);

        // Atualizar saldo projetado
        const saldoUser = window.userCredits || 0;
        
        // ATUALIZAR DISPLAY DO SALDO ATUAL NO RESUMO
        $('#valor-saldo-creditos').text(`${saldoUser} crédito(s)`);
        
        const saldoProjetado = saldoUser - valorTotal;
        $('#valor-saldo-projetado').text(`${saldoProjetado} crédito(s)`);
        const dynamicContainer = $('#dynamic-credits-button-container');
        if (dynamicContainer.length > 0 && !window.isProcessingPayment) {
            if (saldoUser >= valorTotal) {
                dynamicContainer.html(`
                    <div>
                        <button type="button" class="btn btn-primary btn-lg w-100 py-3 rounded-pill shadow-lg border-0"
                                id="btn-gerar-com-creditos"
                                class="lf-grad-purple fw-bold">
                            <i class="fas fa-magic me-2"></i> Confirmar e Gerar Contrato
                        </button>
                    </div>
                `);
            } else {
                dynamicContainer.html(`
                    <div>
                        <button type="button" onclick="window.openBuyCreditsModal()" class="btn btn-warning btn-lg w-100 py-3 rounded-pill shadow-lg border-0" class="lf-grad-orange fw-bold text-white">
                            <i class="fas fa-shopping-cart me-2"></i> Comprar Créditos para Liberar
                        </button>
                        <p class="mt-3 text-center small text-danger font-weight-bold">Você não possui créditos suficientes.</p>
                    </div>
                `);
            }
        }
        debug.log('Valor total em créditos:', valorTotal);
    }

    // Função para formatar os compositores parceiros para exibição no resumo
    function atualizarResumoParceiros() {
        // 🔒 CORREÇÃO: Permitir atualização do resumo mesmo com dados importados
        // Esta função apenas atualiza a exibição, não recalcula percentuais
        debug.log('Iniciando atualização dos compositores parceiros...');
        const compositores = [];
        $('#compositores_existentes .composer-item').each(function (index) {
            if (index > 0) { // Ignora o compositor principal (primeiro item)
                const nome = $(this).find('.composer-name').text().trim();
                const percentual = $(this).find('.percentage-badge').text().replace('%', '').trim();
                debug.log(`Compositor parceiro encontrado: ${nome} com ${percentual}%`);
                compositores.push(`${nome} (${percentual}%)`);
            }
        });

        if (compositores.length > 0) {
            $('#resumo_compositores_parceiros').text(compositores.join(', '));
        } else {
            $('#resumo_compositores_parceiros').text('Nenhum compositor parceiro');
        }
        debug.log('Resumo dos compositores parceiros atualizado:', $('#resumo_compositores_parceiros').text());
    }

    // Helper exato em centésimos de ponto percentual (100.00% = 10000) para evitar erros de ponto flutuante
    function calcularTotalPercentualCentisimos() {
        let totalCentisimos = 0;
        $('#compositores_existentes .composer-item').each(function () {
            const inputEdicao = $(this).find('.edit-percentual');
            let valor = 0;
            if (inputEdicao.length && inputEdicao.is(':visible')) {
                const raw = String(inputEdicao.val() || '').replace(',', '.').trim();
                valor = parseFloat(raw);
            } else {
                const badge = $(this).find('.percentage-badge');
                if (badge.length) {
                    const raw = badge.text().replace('%', '').replace(',', '.').trim();
                    valor = parseFloat(raw);
                }
            }
            if (!isNaN(valor)) {
                totalCentisimos += Math.round(Math.max(0, valor) * 100);
            }
        });
        return totalCentisimos;
    }

    // Distribui exatamente 10000 centésimos (100.00%) igualmente entre N participantes
    function distribuirCentisimosIguais(totalCompositores) {
        if (totalCompositores <= 0) return [];
        const base = Math.floor(10000 / totalCompositores);
        const resto = 10000 - (base * totalCompositores);
        const valores = [];
        for (let i = 0; i < totalCompositores; i++) {
            valores.push(base + (i < resto ? 1 : 0));
        }
        return valores;
    }

    // Aplica os centésimos calculados nos cards dos compositores e mantém #percentual_cedido sincronizado
    function aplicarPercentuaisCentisimosNosItens($itens, valoresCentisimos) {
        $itens.each(function (idx) {
            const centisimos = valoresCentisimos[idx] ?? 0;
            const textoValor = (centisimos / 100).toFixed(2);
            $(this).find('.percentage-badge').text(textoValor + '%');
            if ($(this).is('#compositor-principal') || idx === 0) {
                $('#percentual_cedido').val(textoValor);
            }
        });
    }

    // Função para recalcular percentuais quando a opção "percentuais iguais" estiver selecionada
    function recalcularPercentuaisIguais() {
        // 🔒 CORREÇÃO CRÍTICA: BLOQUEAR completamente a função se dados foram importados
        if (window.dadosForamImportados) {
            debug.log('🔒 BLOQUEIO TOTAL: recalcularPercentuaisIguais() bloqueada - dados foram importados');
            return;
        }

        // Fechar eventuais campos de edição abertos antes de redistribuir
        $('#compositores_existentes .percentage-edit-group').remove();
        $('#compositores_existentes .percentage-badge').show();

        const $itens = $('#compositores_existentes .composer-item');
        const totalCompositores = $itens.length;
        debug.log(`Recalculando percentuais iguais para ${totalCompositores} compositores`);

        if (totalCompositores <= 0) {
            debug.warn('[AVISO] Nenhum compositor encontrado para recalcular percentuais');
            return;
        }

        const valoresCentisimos = distribuirCentisimosIguais(totalCompositores);
        aplicarPercentuaisCentisimosNosItens($itens, valoresCentisimos);
        debug.log('Percentuais iguais distribuídos (soma exata 100.00%):', valoresCentisimos.map(c => (c / 100).toFixed(2) + '%'));

        // Atualizar resumo
        if (typeof atualizarResumoParceiros === 'function') {
            atualizarResumoParceiros();
        } else {
            debug.warn('[AVISO] Função atualizarResumoParceiros não encontrada');
        }

        // Validar fechamento em 100% também no modo percentuais iguais
        if (typeof verificarBotaoAdicionarCompositor === 'function') {
            verificarBotaoAdicionarCompositor();
        }

        debug.log(`Recálculo de percentuais iguais concluído`);
    }

    // Recalcula os percentuais dos participantes restantes sempre que um compositor é removido,
    // fechando exatamente em 100.00% tanto no modo "Sim" (igualitário) quanto no modo "Não" (proporcional).
    function recalcularPercentuaisAposRemocao() {
        if (window.dadosForamImportados) {
            debug.log('🔒 Recálculo bloqueado - dados foram importados, mantendo percentuais originais');
            return;
        }

        // Finalizar eventuais edições inline abertas nos participantes restantes antes de ler os valores
        $('#compositores_existentes .percentage-edit-group').each(function () {
            const fn = $(this).data('finalizar');
            if (typeof fn === 'function') {
                fn();
            } else {
                $(this).remove();
            }
        });
        $('#compositores_existentes .percentage-badge').show();

        const $itens = $('#compositores_existentes .composer-item');
        const totalCompositores = $itens.length;
        if (totalCompositores <= 0) return;

        // No modo "Manter Percentuais Iguais = Sim" ou quando resta apenas 1 participante,
        // distribui 100.00% de forma igualitária com fechamento exato.
        if ($('#percentuais_iguais_sim').is(':checked') || totalCompositores === 1) {
            recalcularPercentuaisIguais();
            return;
        }

        // Modo "Não": ler os valores atuais em centésimos de cada participante restante
        const atuaisCentisimos = [];
        let somaAtual = 0;
        $itens.each(function () {
            const raw = $(this).find('.percentage-badge').text().replace('%', '').replace(',', '.').trim();
            const parsed = parseFloat(raw);
            const cent = isNaN(parsed) ? 0 : Math.round(Math.max(0, parsed) * 100);
            atuaisCentisimos.push(cent);
            somaAtual += cent;
        });

        const minVal = Math.min(...atuaisCentisimos);
        const maxVal = Math.max(...atuaisCentisimos);
        let novosCentisimos;

        // Se todos os restantes estavam zerados ou com valores iguais (diferença <= 0.01% por arredondamento anterior),
        // distribui igualmente para fechar em 100.00% exatos (ex: 4 restantes -> 25.00% cada).
        if (somaAtual <= 0 || (maxVal - minVal) <= 1) {
            novosCentisimos = distribuirCentisimosIguais(totalCompositores);
        } else {
            // Redistribuição proporcional exata pelo método do maior resto (Hamilton),
            // preservando a proporção relativa entre os compositores restantes e fechando em 100.00%.
            const partes = atuaisCentisimos.map((valor, index) => {
                const exato = (valor * 10000) / somaAtual;
                const piso = Math.floor(exato);
                return { index, piso, resto: exato - piso };
            });

            const somaPisos = partes.reduce((acc, p) => acc + p.piso, 0);
            const faltante = 10000 - somaPisos;

            const ordenadoPorResto = [...partes].sort((a, b) => {
                if (Math.abs(b.resto - a.resto) > 1e-12) {
                    return b.resto - a.resto;
                }
                return a.index - b.index;
            });

            novosCentisimos = partes.map((p) => p.piso);
            for (let i = 0; i < faltante; i++) {
                novosCentisimos[ordenadoPorResto[i].index] += 1;
            }
        }

        aplicarPercentuaisCentisimosNosItens($itens, novosCentisimos);
        debug.log('Percentuais recalculados após remoção (modo Não):', novosCentisimos.map(c => (c / 100).toFixed(2) + '%'));

        if (typeof atualizarResumoParceiros === 'function') {
            atualizarResumoParceiros();
        }
        if (typeof verificarBotaoAdicionarCompositor === 'function') {
            verificarBotaoAdicionarCompositor();
        }
    }

    // Função para validar percentuais no modo Desiguais (AGORA SEM AUTO-AJUSTE)
    function validarPercentuaisDesiguais(novoPercentualRecebido = null) {
        // No modo Manter Percentuais Iguais = Não, o sistema não deve mais
        // ajustar o compositor principal automaticamente durante edição manual
        return true;
    }

    // Função para verificar composers duplicados
    function verificarCompositorDuplicado(nomeCompositor) {
        debug.log('🔍 Verificando compositor duplicado:', nomeCompositor);

        // Obter nome do compositor principal
        const compositorPrincipalNome = $('#compositor_principal_nome').text().trim();
        debug.log('🔍 Compositor principal:', compositorPrincipalNome);

        // Verificar se the nome é igual ao compositor principal (ignorando maiúsculas/minúsculas)
        if (nomeCompositor.toLowerCase() === compositorPrincipalNome.toLowerCase()) {
            debug.log('⚠️ Compositor duplicado detectado!');
            return {
                isDuplicate: true,
                type: 'principal',
                message: 'Este compositor já é o compositor principal da obra.'
            };
        }

        // Verificar se já existe entre os compositores adicionais
        let isDuplicateAdditional = false;
        $('#compositores_existentes .composer-item:not(#compositor-principal)').each(function() {
            const spanNome = $(this).find('.composer-name').text().trim();
            const pNome = $(this).find('p').length ? $(this).find('p').text().split(' - ')[0].trim() : '';
            const nomeExistente = spanNome || pNome;
            
            if (nomeExistente.toLowerCase() === nomeCompositor.toLowerCase()) {
                isDuplicateAdditional = true;
                return false; // break do loop
            }
        });

        if (isDuplicateAdditional) {
            debug.log('⚠️ Compositor adicional duplicado detectado!');
            return {
                isDuplicate: true,
                type: 'adicional',
                message: 'Este compositor já foi adicionado à lista.'
            };
        }

        return {
            isDuplicate: false
        };
    }

    // Função para remover compositores duplicados automaticamente
    function removerCompositorDuplicado() {
        debug.log('🔧 Removendo compositores duplicados...');

        const compositorPrincipalNome = $('#compositor_principal_nome').text().trim();
        let compositoresRemovidos = 0;

        // Verificar todos os compositores adicionais
        $('#compositores_existentes .composer-item:not(#compositor-principal)').each(function() {
            const $compositor = $(this);
            const spanNome = $compositor.find('.composer-name').text().trim();
            const pNome = $compositor.find('p').length ? $compositor.find('p').text().split(' - ')[0].trim() : '';
            const nomeCompositor = spanNome || pNome;

            // Se o nome for igual ao compositor principal, remover
            if (nomeCompositor.toLowerCase() === compositorPrincipalNome.toLowerCase()) {
                debug.log('🗑️ Removendo compositor duplicado:', nomeCompositor);
                $compositor.remove();
                compositoresRemovidos++;
            }
        });

        if (compositoresRemovidos > 0) {
            debug.log(`✅ ${compositoresRemovidos} compositor(es) duplicado(s) removido(s) silenciosamente`);

            // Recalcular percentuais após remoção (modos Sim e Não)
            recalcularPercentuaisAposRemocao();

            // NOVA CORREÇÃO: Processo silencioso - não mostrar alerta ao usuário
            verificarBotaoAdicionarCompositor();
            debug.log(`🔧 Percentuais recalculated automatically após remoção silenciosa`);
        }

        return compositoresRemovidos;
    }

    var bordaVerdePiscaTimeout = null;

    function verificarBotaoAdicionarCompositor() {
        const totalCentisimos = calcularTotalPercentualCentisimos();
        const totalPercentual = totalCentisimos / 100;
        const compositorItems = $('#compositores_existentes .composer-item');
        
        const btnAdicionar = $('#btn-add-compositor');
        const inputPercentual = $('#novo_compositor_percentual');
        const selectNome = $('#novo_compositor_nome');
        const percentuaisContainer = $('#percentual-container');
        const btnAvancar = $('#btn-continue-step9');
        const percentuaisIguais = $('#percentuais_iguais_sim').is(':checked');
        
        console.log('🔍 [verificarBotaoAdicionarCompositor] Total percentual:', totalPercentual.toFixed(2) + '%, Percentuais iguais:', percentuaisIguais);
        
        // Controle de visibilidade/habilitação dos campos de adição conforme o modo
        if (percentuaisIguais) {
            percentuaisContainer.hide();
        } else {
            percentuaisContainer.show();
            inputPercentual.prop('disabled', false).removeAttr('disabled').removeClass('disabled');
        }
        btnAdicionar.prop('disabled', false).removeClass('disabled').removeAttr('disabled');
        selectNome.prop('disabled', false).removeAttr('disabled');
        btnAdicionar.removeAttr('title');
        
        // A soma dos percentuais deve SEMPRE fechar em 100% em ambos os modos (Sim e Não)
        const isExactly100 = totalCentisimos === 10000;
        const isOver100 = totalCentisimos > 10000;
        
        const alertaExcesso = $('#alerta-excesso-percentual');
        const labelAlerta = alertaExcesso.find('.lf-alert-copyright-label');
        const badgeExcesso = $('#valor-excedido-badge');

        if (bordaVerdePiscaTimeout) {
            clearTimeout(bordaVerdePiscaTimeout);
            bordaVerdePiscaTimeout = null;
        }
        
        if (isOver100) {
            // ✅ Permitir avanço se houver importação, mesmo com excesso
            if (window.dadosForamImportados) {
                btnAvancar.prop('disabled', false).removeClass('bloqueado');
                console.log('🛡️ [IMPORT] Botão avançar mantido habilitado apesar do excesso de percentual');
            } else {
                btnAvancar.prop('disabled', true).addClass('bloqueado');
            }
            
            alertaExcesso.removeClass('d-none');
            const excesso = (totalCentisimos - 10000) / 100;
            labelAlerta.text('Direito autoral excedido em:');
            badgeExcesso.text(excesso.toFixed(2) + '%');
            
            compositorItems.removeClass('borda-verde-pisca').addClass('borda-vermelha');
            console.log('🔒 Percentual excedido (' + totalPercentual.toFixed(2) + '%), botão bloqueado, borda vermelha');
        } else if (isExactly100) {
            // Exatamente 100% - esconder alerta, habilitar botão e aplicar animação verde
            alertaExcesso.addClass('d-none');
            
            btnAvancar.prop('disabled', false);
            btnAvancar.removeClass('bloqueado');
            
            // Aplicar animação de borda verde piscando
            compositorItems.removeClass('borda-vermelha borda-verde-pisca').addClass('borda-verde-pisca');
            
            // Remover animação após 2 segundos
            bordaVerdePiscaTimeout = setTimeout(function() {
                $('#compositores_existentes .composer-item').removeClass('borda-verde-pisca');
                bordaVerdePiscaTimeout = null;
            }, 2000);
            
            console.log('✅ 100% atingido, botão habilitado, animação verde');
        } else {
            // Menos de 100% - mostrar alerta de percentual faltante em ambos os modos
            alertaExcesso.removeClass('d-none');
            const faltante = (10000 - totalCentisimos) / 100;
            labelAlerta.text('Direito autoral faltante:');
            badgeExcesso.text(faltante.toFixed(2) + '%');
            
            // ✅ Permitir avanço se houver importação, mesmo com erro (arredondamento de parceiros)
            if (window.dadosForamImportados) {
                btnAvancar.prop('disabled', false).removeClass('bloqueado');
                console.log('🛡️ [IMPORT] Botão avançar mantido habilitado apesar do erro de percentual');
            } else {
                btnAvancar.prop('disabled', true).addClass('bloqueado');
            }
            
            compositorItems.removeClass('borda-verde-pisca').addClass('borda-vermelha');
            console.log('🔒 Percentual abaixo de 100% (' + totalPercentual.toFixed(2) + '%), botão bloqueado, borda vermelha');
        }
    }

    // Função para tornar os percentuais editáveis ao clicar com botões de + e -
    function inicializarEdicaoPercentuais() {
        $(document).on('click', '.composer-item .percentage-badge', function(e) {
            // ✅ Bloquear edição se dados foram importados
            if (window.dadosForamImportados) {
                console.log('🔒 Edição de percentuais bloqueada - dados importados');
                return;
            }
            
            const badge = $(this);
            // Evitar múltiplas instâncias no mesmo badge
            if (badge.next('.percentage-edit-group').length) return;

            // Finalizar qualquer outra edição aberta antes de abrir esta
            $('#compositores_existentes .percentage-edit-group').each(function () {
                const fn = $(this).data('finalizar');
                if (typeof fn === 'function') fn();
            });

            const currentValue = parseFloat(badge.text().replace('%', '').replace(',', '.').trim()) || 0;
            
            // Criar grupo de input moderno padronizado com botões + e -
            const inputGroup = $(`
                <div class="input-group input-group-sm percentage-edit-group lf-percentage-group">
                    <button class="btn btn-primary btn-decrement px-2 fw-bold lf-border-radius-left" type="button">-</button>
                    <input type="number" class="form-control form-control-sm edit-percentual text-center lf-percentage-input" 
                           min="0" max="100" step="0.01" 
                           value="${currentValue.toFixed(2)}">
                    <button class="btn btn-primary btn-increment px-2 fw-bold lf-border-radius-right" type="button">+</button>
                </div>
            `);

            const input = inputGroup.find('input');
            
            // Esconder o badge e mostrar o grupo de edição
            badge.hide().after(inputGroup);
            input.focus().select();
            
            let blurTimeout;
            let finalizado = false;

            // Função para finalizar a edição e salvar
            const finalizar = () => {
                if (finalizado) return;
                finalizado = true;
                clearTimeout(blurTimeout);

                const rawVal = String(input.val() || '').replace(',', '.').trim();
                const valor = parseFloat(rawVal);
                const valorSeguro = isNaN(valor) ? 0 : Math.min(100, Math.max(0, valor));
                const valorFinal = valorSeguro.toFixed(2);
                
                badge.text(valorFinal + '%').show();
                inputGroup.remove();
                
                // Manter o campo oculto sincronizado com o percentual do compositor principal
                const percPrincipal = $('#compositor-principal .percentage-badge').text().replace('%', '').trim();
                if (percPrincipal !== '') {
                    $('#percentual_cedido').val(percPrincipal);
                }

                if (typeof atualizarResumoParceiros === 'function') {
                    atualizarResumoParceiros();
                }
                
                // Disparar validações do sistema
                verificarBotaoAdicionarCompositor();
                if (typeof validarPercentuaisDesiguais === 'function') {
                    validarPercentuaisDesiguais();
                }
            };

            inputGroup.data('finalizar', finalizar);

            // Evitar que mousedown nos botões +/- dispare blur prematuro do input
            inputGroup.find('.btn-decrement, .btn-increment').on('mousedown', function(ev) {
                ev.preventDefault();
                clearTimeout(blurTimeout);
            });

            // Eventos dos botões de incremento/decremento
            inputGroup.find('.btn-decrement').on('click', function(ev) {
                ev.stopPropagation();
                clearTimeout(blurTimeout);
                const raw = String(input.val() || '').replace(',', '.').trim();
                let val = parseFloat(raw);
                if (isNaN(val)) val = 0;
                input.val(Math.max(0, val - 1).toFixed(2));
                input.trigger('input');
                input.focus();
            });

            inputGroup.find('.btn-increment').on('click', function(ev) {
                ev.stopPropagation();
                clearTimeout(blurTimeout);
                const raw = String(input.val() || '').replace(',', '.').trim();
                let val = parseFloat(raw);
                if (isNaN(val)) val = 0;
                input.val(Math.min(100, val + 1).toFixed(2));
                input.trigger('input');
                input.focus();
            });
            
            // Evento para atualizar a validação e o alerta em tempo real
            input.on('input change', function() {
                verificarBotaoAdicionarCompositor();
            });

            // Prevenir que o clique no grupo feche a edição
            inputGroup.on('click', function(ev) {
                ev.stopPropagation();
            });

            // Lógica de desfoque (blur) inteligente
            inputGroup.find('input, button').on('blur', function() {
                blurTimeout = setTimeout(() => {
                    if (!inputGroup.find(':focus').length) {
                        finalizar();
                    }
                }, 200);
            }).on('focus', function() {
                clearTimeout(blurTimeout);
            });

            // Atalhos de teclado
            input.on('keydown', function(ev) {
                if (ev.key === 'Enter' || ev.which === 13) {
                    ev.preventDefault();
                    finalizar();
                } else if (ev.key === 'Escape' || ev.which === 27) {
                    ev.preventDefault();
                    finalizado = true;
                    clearTimeout(blurTimeout);
                    badge.show();
                    inputGroup.remove();
                    verificarBotaoAdicionarCompositor();
                }
            });
            
            e.stopPropagation();
        });
    }

    // Inicializar a edição de percentuais
    inicializarEdicaoPercentuais();

    // Eventos para adicionar e remover composers
    $(document).ready(function () {
        // Verificar estado inicial do botão
        setTimeout(verificarBotaoAdicionarCompositor, 500);
        
        // Toggle de percentuais iguais/desiguais
        $('input[name="percentuais_iguais"]').change(function () {
            // 🔒 CORREÇÃO CRÍTICA: Bloquear qualquer ação se dados foram importados
            if (window.dadosForamImportados) {
                debug.log('🔒 BLOQUEIO TOTAL: Evento change de percentuais bloqueado - dados foram importados');
                return;
            }
            
            if ($('#percentuais_iguais_sim').is(':checked')) {
                // No modo iguais, o sistema redistribui os percentuais automaticamente
                recalcularPercentuaisIguais();
            } else {
                // Modo desiguais
                verificarBotaoAdicionarCompositor();
            }
            
            // Garantir sincronização após mudança
            setTimeout(verificarBotaoAdicionarCompositor, 100);
        });

        // Adicionar novo compositor
        $('#btn-add-compositor').click(function () {
            // Primeiro verificar se o botão está desabilitado
            if ($(this).prop('disabled')) {
                Swal.fire({
                    icon: 'warning',
                    title: 'Atenção!',
                    text: 'O percentual total já atingiu 100%. Não é possível adicionar mais composers.',
                    confirmButtonColor: '#0d6efd'
                });
                return;
            }
            
            let nome = '';
            try {
                // 🚀 SOLUÇÃO NUCLEAR: Verificar override global de importação primeiro
                if (window.LF_IMPORT_OVERRIDE_NAME) {
                    nome = String(window.LF_IMPORT_OVERRIDE_NAME).trim();
                    debug.log(`🚀 [OVERRIDE] Usando nome importado diretamente: ${nome}`);
                } else {
                    const $selectNome = $('#novo_compositor_nome');
                    const rawVal = $selectNome.val();
                    const rawText = $selectNome.find('option:selected').text();
                    
                    if (rawText && rawText.trim() !== '' && rawText.trim() !== $selectNome.attr('data-placeholder')) {
                        nome = String(rawText).trim();
                    } else if (rawVal !== null && rawVal !== undefined) {
                        nome = String(rawVal).trim();
                    } else {
                        nome = '';
                    }
                }
            } catch (e) {
                console.warn('Erro ao obter nome do compositor:', e);
                nome = '';
            }
            
            // Remover prefixo "novo_" se o usuário foi adicionado como tag
            if (nome.startsWith('novo_')) {
                nome = nome.substring(5);
            }
            
            // Verificar se the nome ainda está vazio após remover o prefixo
            if (!nome) {
                Swal.fire({
                    icon: 'error',
                    title: 'Erro!',
                    text: 'Por favor, informe o nome do compositor.',
                    confirmButtonColor: '#0d6efd'
                });
                return;
            }

            // NOVA CORREÇÃO: Verificar se é compositor duplicado e remover silenciosamente
            const verificacaoDuplicado = verificarCompositorDuplicado(nome);
            if (verificacaoDuplicado.isDuplicate) {
                debug.log(`⚠️ Compositor duplicado detectado: ${nome} - removendo silenciosamente`);
                // Não mostrar alerta, apenas ignorar a adição
                return;
            }

            let percentual;
            if ($('#percentuais_iguais_sim').is(':checked')) {
                // Recalcular percentuais automaticamente
                const totalCompositoresAtuais = $('#compositores_existentes .composer-item').length;
                percentual = (100 / (totalCompositoresAtuais + 1)).toFixed(2);
            } else {
                let inputVal = window.LF_IMPORT_OVERRIDE_PERCENTUAL || $('#novo_compositor_percentual').val() || 0;
                percentual = parseFloat(inputVal).toFixed(2);
                if (percentual <= 0 || percentual >= 100) {
                    // 🔒 CORREÇÃO: Silenciar erro se dados foram importados
                    if (window.dadosForamImportados) {
                        debug.log('🛡️ [IMPORT] Percentual inválido detectado mas silenciado (modo importação)');
                    } else {
                        Swal.fire({
                            icon: 'error',
                            title: 'Erro!',
                            text: 'Por favor, informe um percentual válido (maior que 0 e menor que 100).',
                            confirmButtonColor: '#0d6efd'
                        });
                    }
                    return;
                }
            }

            // Criar novo compositor
            const novoCompositor = `
        <div class="composer-item">
          <div class="flex-grow-1">
            <strong>Compositor Adicional</strong>
            <div class="d-flex justify-content-between align-items-center mt-2 me-2 gap-3">
                <span class="lf-fs-16 text-muted"><span class="composer-name">${nome}</span></span>
                <div class="d-flex align-items-center flex-shrink-0">
                    <span class="percentage-badge">${percentual}%</span>
                    <button type="button" class="remove-btn">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
          </div>
        </div>
      `;

            // Adicionar à lista
            $('#compositores_existentes').append(novoCompositor);

            // Limpar campos com segurança
            const $selectNome = $('#novo_compositor_nome');
            try {
                if ($selectNome.length && typeof $selectNome.val === 'function') {
                    const currentVal = $selectNome.val();
                    if (currentVal !== null && currentVal !== undefined) {
                        $selectNome.val('').trigger('change');
                    }
                }
            } catch (e) {
                // Se falhar, tente limpar diretamente
                try {
                    const selectEl = document.getElementById('novo_compositor_nome');
                    if (selectEl) {
                        selectEl.value = '';
                    }
                } catch (e2) {
                    console.warn('Erro ao limpar campo compositor:', e2);
                }
            }
            $('#novo_compositor_percentual').val('');

            // Recalcular todos se for 'Sim'
            if ($('#percentuais_iguais_sim').is(':checked')) {
                if (!window.dadosForamImportados) {
                    recalcularPercentuaisIguais();
                }
            }

            // Verificar estado dos campos e botão avançar
            verificarBotaoAdicionarCompositor();

            // Atualizar resumo
            atualizarResumoParceiros();
        });

        // Evento delegado exclusivo para remoção de compositores na Etapa 9
        // Evita conflito com .remove-btn das cláusulas (Etapa 8) e garante recálculo sempre que um participante for removido
        $(document)
            .off('click.liberacaoCompositorRemove', '#compositores_existentes .remove-btn')
            .on('click.liberacaoCompositorRemove', '#compositores_existentes .remove-btn', function () {
                const $item = $(this).closest('.composer-item');
                if (!$item.length || $item.is('#compositor-principal')) return;

                const compositorRemovido = $item.find('.composer-name').text().trim() || 'Compositor Adicional';
                debug.log('Removendo compositor:', compositorRemovido);

                $item.remove();

                // Recalcular percentuais dos participantes restantes (modos Sim e Não)
                recalcularPercentuaisAposRemocao();

                // Atualizar resumo e estado da validação
                atualizarResumoParceiros();
                verificarBotaoAdicionarCompositor();

                debug.log('Compositor removido com sucesso. Total de composers restantes:', $('#compositores_existentes .composer-item').length);
            });

        // Evento delegado exclusivo para remoção de cláusulas na Etapa 8
        $(document)
            .off('click.liberacaoClausulaRemove', '#clausulas_existentes .remove-btn')
            .on('click.liberacaoClausulaRemove', '#clausulas_existentes .remove-btn', function () {
                $(this).closest('.composer-item').remove();

                // Renumerar cláusulas
                $('#clausulas_existentes .composer-item').each(function (index) {
                    $(this).find('strong').text(`Cláusula #${index + 1}`);
                });
            });

        // ❌ REMOVIDO: Manipulador duplicado que causava conflito
        // O manipulador correto está nas linhas 6878-6941 com validação obrigatória

        // ❌ REMOVIDO: Manipulador duplicado que causava conflito
        // O manipulador correto está na linha 6874-6876

        // Evento que é executado quando a etapa 7 é mostrada
        $(document).on('show-step7', function () {
            debug.log('Etapa 7 sendo exibida, verificando compositor principal...');

            // Garantir que the nome do compositor principal esteja preenchido
            let nomeCompositorPrincipal = $('#compositor_principal_nome').text().trim();

            if (!nomeCompositorPrincipal) {
                // Tentar obter do nome artístico ou nome completo
                nomeCompositorPrincipal = $('#nome_artistico').val() || $('#nome_completo').val() || '';

                if (nomeCompositorPrincipal) {
                    $('#compositor_principal_nome').text(nomeCompositorPrincipal);
                    debug.log('Nome do compositor principal definido automaticamente:', nomeCompositorPrincipal);
                }
            }

            // Verificar e remover compositores duplicados
            setTimeout(() => {
                removerCompositorDuplicado();
            }, 100);

            // 🔒 CORREÇÃO: Não recalcular se dados foram importados
            if (!window.dadosForamImportados) {
                recalcularPercentuaisIguais();
            } else {
                debug.log('🔒 Recálculo bloqueado - dados foram importados, mantendo percentuais originais');
            }
        });
    });

// ✅ FUNÇÃO PARA OBTER CRONOGRAMA ATUAL DA TABELA
window.obterCronogramaAtual = function() {
    const cronograma = [];

    // Verificar se a tabela existe e tem dados
    if ($('#tbody-parcelas tr').length === 0) {
        debug.log('📅 [CRONOGRAMA] Tabela vazia, retornando array vazio');
        return cronograma;
    }

    // Iterar sobre as linhas da tabela
    $('#tbody-parcelas tr').each(function(index) {
        const $row = $(this);
        const parcela = index + 1;

        // Obter data da segunda coluna (formato DD/MM/YYYY)
        const dataVencimento = $row.find('td:eq(1)').text().trim();

        // Obter valor da terceira coluna
        let valor = 0;
        const $inputEditavel = $row.find('.valor-parcela-editavel');
        const $valorFixo = $row.find('.valor-parcela-fixo');
        const $valorImportado = $row.find('.valor-parcela-importado');

        if ($inputEditavel.length > 0) {
            // Primeira parcela - campo editável
            valor = parseFloat($inputEditavel.val()) || 0;
            debug.log(`💰 [CRONOGRAMA] Parcela ${parcela} (editável): ${valor}`);
        } else if ($valorFixo.length > 0) {
            // Demais parcelas - valor fixo
            const valorData = $valorFixo.attr('data-valor');
            valor = parseFloat(valorData) || 0;
            debug.log(`💰 [CRONOGRAMA] Parcela ${parcela} (fixo): ${valor}`);
        } else if ($valorImportado.length > 0) {
            // Parcelas importadas - usar data-valor
            const valorData = $valorImportado.attr('data-valor');
            valor = parseFloat(valorData) || 0;
            debug.log(`💰 [CRONOGRAMA] Parcela ${parcela} (importado): ${valor}`);
        }

        if (dataVencimento && valor > 0) {
            cronograma.push({
                parcela: parcela,
                data_vencimento: dataVencimento,
                valor: valor,
                valor_formatado: 'R$ ' + valor.toLocaleString('pt-BR', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2
                })
            });
        }
    });

    debug.log('📋 [CRONOGRAMA] Cronograma coletado:', cronograma);
    return cronograma;
};

// ✅ FUNÇÃO PARA GERAR CRONOGRAMA DE PARCELAS
window.gerarCronogramaParcelas = function() {
    const numParcelasInput = $('#favorecido_num_parcelas').val();
    const numParcelas = parseInt(numParcelasInput);
    const dataPrimeira = $('#favorecido_data_primeira').val();
    const valorOnusRaw = $('#valor_onus').val() || '';
    const valorTotal = parseFloat(valorOnusRaw.replace(/[^\d,]/g, '').replace(',', '.'));

    debug.log('🏦 [PARCELAS] Gerando cronograma MELHORADO:', {
        numParcelas,
        dataPrimeira,
        valorTotal
    });

    // Validações básicas
    if (!numParcelas || !dataPrimeira || !valorTotal || valorTotal <= 0) {
        $('#grid-parcelas').hide();
        $('#tbody-parcelas').empty();
        return;
    }

    // Calcular valor por parcela
    const valorPorParcela = valorTotal / numParcelas;

    // Limpar grid existente
    $('#tbody-parcelas').empty();

    // Parser robusto para datas do input (aceita DD/MM/YYYY e YYYY-MM-DD)
    const parseDataFlex = (str) => {
        if (!str || typeof str !== 'string') return null;
        let dia, mes, ano;
        let m = str.match(/^(\d{2})\/(\d{2})\/(\d{4})$/); // DD/MM/YYYY
        if (m) {
            dia = parseInt(m[1], 10);
            mes = parseInt(m[2], 10) - 1;
            ano = parseInt(m[3], 10);
        } else {
            m = str.match(/^(\d{4})\-(\d{2})\-(\d{2})$/); // YYYY-MM-DD
            if (m) {
                ano = parseInt(m[1], 10);
                mes = parseInt(m[2], 10) - 1;
                dia = parseInt(m[3], 10);
            } else {
                return null;
            }
        }
        return new Date(ano, mes, dia, 12, 0, 0);
    };

    const dataBase = parseDataFlex(dataPrimeira);
    if (!dataBase) {
        debug.warn('❌ [PARCELAS] Data da primeira parcela inválida:', dataPrimeira);
        $('#grid-parcelas').hide();
        $('#tbody-parcelas').empty();
        return;
    }
    const diaPreferido = dataBase.getDate();
    for (let i = 1; i <= numParcelas; i++) {
        // Calcular data de vencimento preservando o dia da primeira parcela,
        // e antecipando para o último dia do mês quando não existir (30/31, fevereiro, etc.)
        const alvoMesIndex = dataBase.getMonth() + (i - 1);
        const alvoAno = dataBase.getFullYear() + Math.floor(alvoMesIndex / 12);
        const alvoMes = ((alvoMesIndex % 12) + 12) % 12;
        const ultimoDiaMes = new Date(alvoAno, alvoMes + 1, 0).getDate();
        const diaVenc = Math.min(diaPreferido, ultimoDiaMes);
        const dataVencimento = new Date(alvoAno, alvoMes, diaVenc);

        // Formatar data para exibição (DD/MM/YYYY)
        const dataFormatada = dataVencimento.toLocaleDateString('pt-BR');

        // ✅ PRIMEIRA PARCELA É EDITÁVEL
        let valorCelula;
        if (i === 1) {
            // Primeira parcela - campo editável
            valorCelula = `
                <div class="d-flex align-items-center justify-content-center">
                    <i class="fas fa-edit text-warning me-2" title="Editável"></i>
                    <input type="number"
                           class="form-control form-control-sm text-center valor-parcela-editavel"
                           data-parcela="1"
                           value="${valorPorParcela.toFixed(2)}"
                           step="0.01"
                           min="0.01"
                           max="${valorTotal}"
                           style="width: 120px;"
                           title="Clique para editar o valor da entrada">
                </div>
            `;
        } else {
            // Demais parcelas - somente leitura
            const valorFormatado = valorPorParcela.toLocaleString('pt-BR', {
                style: 'currency',
                currency: 'BRL'
            });

            valorCelula = `
                <div class="d-flex align-items-center justify-content-center">
                    <i class="fas fa-dollar-sign text-success me-2"></i>
                    <strong class="valor-parcela-fixo" data-parcela="${i}" data-valor="${valorPorParcela.toFixed(2)}">${valorFormatado}</strong>
                </div>
            `;
        }

        // Criar linha da tabela
        const linha = `
            <tr data-parcela="${i}">
                <td class="text-center">
                    <span class="badge bg-primary">${i}ª</span>
                </td>
                <td>
                    <i class="fas fa-calendar-alt text-primary me-2"></i>
                    ${dataFormatada}
                </td>
                <td class="text-center">
                    ${valorCelula}
                </td>
            </tr>
        `;

        $('#tbody-parcelas').append(linha);
    }

    // Mostrar grid com animação
    $('#grid-parcelas').slideDown(300);

    // ✅ CONFIGURAR EVENTOS DE EDIÇÃO
    if (typeof configurarEdicaoPrimeiraParcela === 'function') {
        configurarEdicaoPrimeiraParcela();
    }

    debug.log(`✅ [PARCELAS] Cronograma MELHORADO gerado: ${numParcelas} parcelas de ${valorPorParcela.toLocaleString('pt-BR', {style: 'currency', currency: 'BRL'})}`);
};

// ✅ FUNÇÃO PARA CONFIGURAR EDIÇÃO DA PRIMEIRA PARCELA
window.configurarEdicaoPrimeiraParcela = function() {
    // Remover eventos anteriores para evitar duplicação
    $(document).off('input change blur', '.valor-parcela-editavel');

    // ✅ EVENTO PARA RECALCULAR DEMAIS PARCELAS
    $(document).on('input change blur', '.valor-parcela-editavel', function() {
        const valorPrimeiraParcela = parseFloat($(this).val()) || 0;
        const numParcelasInput = $('#favorecido_num_parcelas').val();
        const numParcelas = parseInt(numParcelasInput) || 1;
        const valorOnusRaw = $('#valor_onus').val() || '';
        const valorTotal = parseFloat(valorOnusRaw.replace(/[^\d,]/g, '').replace(',', '.')) || 0;

        debug.log('✏️ [EDIÇÃO] Valor primeira parcela alterado:', {
            valorPrimeiraParcela,
            numParcelas,
            valorTotal
        });

        // Validar valor da primeira parcela
        if (valorPrimeiraParcela > valorTotal) {
            $(this).val(valorTotal.toFixed(2));
            if (typeof Swal !== 'undefined') {
                Swal.fire({
                    icon: 'warning',
                    title: 'Valor inválido',
                    text: 'O valor da primeira parcela não pode ser maior que o valor total!',
                    timer: 3000
                });
            }
            return;
        }

        if (valorPrimeiraParcela > 0 && numParcelas > 1) {
            // Calcular valor restante para as demais parcelas
            const valorRestante = valorTotal - valorPrimeiraParcela;
            const valorDemaisParcelas = valorRestante / (numParcelas - 1);

            debug.log('💰 [EDIÇÃO] Recalculando parcelas:', {
                valorRestante,
                valorDemaisParcelas,
                parcelasRestantes: numParcelas - 1
            });

            // Atualizar valores das demais parcelas
            for (let i = 2; i <= numParcelas; i++) {
                const valorFormatado = valorDemaisParcelas.toLocaleString('pt-BR', {
                    style: 'currency',
                    currency: 'BRL'
                });

                const elemento = $(`.valor-parcela-fixo[data-parcela="${i}"]`);
                elemento.text(valorFormatado);
                elemento.attr('data-valor', valorDemaisParcelas.toFixed(2));
            }

            // ✅ FEEDBACK VISUAL PARA O USUÁRIO
            $('.valor-parcela-fixo').addClass('animate__animated animate__pulse');
            setTimeout(() => {
                $('.valor-parcela-fixo').removeClass('animate__animated animate__pulse');
            }, 1000);

            debug.log('✅ [EDIÇÃO] Parcelas recalculadas com sucesso');
        } else if (numParcelas === 1) {
            // Se é só uma parcela, verificar se valor está correto
            if (valorPrimeiraParcela !== valorTotal) {
                $(this).val(valorTotal.toFixed(2));
                debug.log('🔄 [EDIÇÃO] Ajustado valor único para valor total');
            }
        }
    });

    // ✅ FEEDBACK VISUAL AO FOCAR NO CAMPO EDITÁVEL
    $(document).on('focus', '.valor-parcela-editavel', function() {
        $(this).addClass('border-warning shadow-sm');
        $(this).attr('title', 'Digite o valor desejado para a primeira parcela');
    });

    $(document).on('blur', '.valor-parcela-editavel', function() {
        $(this).removeClass('border-warning shadow-sm');
    });
};

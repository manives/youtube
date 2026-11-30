/**
 * SCRIPT PARA CORRIGIR PROBLEMAS DE PAGAMENTO
 * 1. Valor da assinatura digital não sendo incluído nos botões
 * 2. Botão "Anterior" desaparecendo após fechar modal
 * 3. ✅ NOVO: Botões de pagamento não funcionando na fase 9
 */

debug.log('🚀 [fix-pagamento-problemas.js] Script carregado e iniciando...');

// ✅ NOVO: Função para restaurar event handlers dos botões de pagamento
function restaurarEventHandlersPagamento() {
    if (window.debug) {
        debug.log('🔧 [HANDLERS] Restaurando event handlers dos botões de pagamento...');
    // Remover event handlers antigos para evitar duplicação
    $('#btn-pagar-pix, #btn-pagar-cartao').off('click');
    
    // Restaurar event handler do botão PIX
    $('#btn-pagar-pix').on('click', function() {
        if (window.debug) {
            debug.log('💳 [PIX] Botão PIX clicado');
        // Verificar se PIX está habilitado
        if (window.paymentConfig?.pix_enabled === false) {
            if (window.debug) {
                debug.warn('[AVISO] Tentativa de usar PIX desabilitado');
            Swal.fire({
                icon: 'warning',
                title: 'Forma de pagamento indisponível',
                text: 'O pagamento via PIX não está disponível no momento. Tente outra forma de pagamento.',
                confirmButtonColor: '#0d6efd');
            return;
        }

        // Mostrar o modal de processamento de pagamento
        const pagamentoModal = new bootstrap.Modal(document.getElementById('pagamentoModal'));
        pagamentoModal.show();

        // Configurar a visualização inicial
        $('#pagamento-processando').show();
        $('#pagamento-qrcode, #pagamento-cartao-form, #pagamento-sucesso, #pagamento-erro').hide();
        $('#pagamento-status').text('Conectando ao PagBank...');
        $('#pagamento-progresso').css('width', '25%').attr('aria-valuenow', 25);

        // Desabilitar ambos os botões de pagamento para evitar duplos pagamentos
        $(this).prop('disabled', true);
        $(this).html('<i class="fas fa-spinner fa-spin"></i> Processando...');
        $('#btn-pagar-cartao').prop('disabled', true);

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

        // Simular processamento completo após 3 segundos
        setTimeout(function () {
            $('#pagamento-progresso').css('width', '100%').attr('aria-valuenow', 100);
            $('#pagamento-status').text('Transação processada com sucesso!');
            
            // Aguardar mais um pouco e mostrar sucesso
            setTimeout(function () {
                $('#pagamento-processando').hide();
                $('#pagamento-sucesso').show();
                
                // Marcar pagamento como realizado
                window.pagamentoRealizado = true;
                sessionStorage.setItem('pagamentoRealizado', 'true');
                sessionStorage.setItem('tipoPagamento', 'pix');
                
                if (window.debug) {
                    debug.log('✅ [PIX] Pagamento PIX simulado com sucesso');
                }
            , 1000);
        }, 3000););

    // Restaurar event handler do botão Cartão
    $('#btn-pagar-cartao').on('click', function() {
        if (window.debug) {
            debug.log('💳 [CARTÃO] Botão Cartão clicado');
        // Verificar se cartão está habilitado
        if (window.paymentConfig?.card_enabled === false) {
            if (window.debug) {
                debug.warn('[AVISO] Tentativa de usar cartão desabilitado');
            Swal.fire({
                icon: 'warning',
                title: 'Forma de pagamento indisponível',
                text: 'O pagamento com cartão não está disponível no momento. Tente outra forma de pagamento.',
                confirmButtonColor: '#0d6efd');
            return;
        }

        // Mostrar o modal de processamento de pagamento
        const pagamentoModal = new bootstrap.Modal(document.getElementById('pagamentoModal'));
        pagamentoModal.show();

        // Configurar a visualização inicial para cartão
        $('#pagamento-processando').hide();
        $('#pagamento-qrcode, #pagamento-sucesso, #pagamento-erro').hide();
        $('#pagamento-cartao-form').show();
        
        if (window.debug) {
            debug.log('✅ [CARTÃO] Modal de cartão aberto'););

    if (window.debug) {
        debug.log('✅ [HANDLERS] Event handlers dos botões de pagamento restaurados');
    }
// ✅ NOVO: Função para garantir que os botões estejam sempre visíveis e funcionais na fase 9
function garantirBotoesFuncionaisFase9() {
    if (window.debug) {
        debug.log('🔧 [FASE 9] Garantindo que botões estejam funcionais...');
    // Verificar se estamos na fase 9
    if (!$('#step9').is(':visible')) {
        if (window.debug) {
            debug.log('ℹ️ [FASE 9] Não estamos na fase 9, pulando verificação');
        }
        return;
    }
    
    // Verificar estado dos botões
    const btnPix = document.getElementById('btn-pagar-pix');
    const btnCartao = document.getElementById('btn-pagar-cartao');
    const btnBack = document.getElementById('btn-back-step9');
    
    if (window.debug) {
        debug.log('🔍 [FASE 9] Estado atual dos botões:', {
    }
        pixExists: !!btnPix,
        pixVisible: btnPix ? btnPix.style.display !== 'none' : false,
        pixDisabled: btnPix ? btnPix.disabled : false,
        cartaoExists: !!btnCartao,
        cartaoVisible: btnCartao ? btnCartao.style.display !== 'none' : false,
        cartaoDisabled: btnCartao ? btnCartao.disabled : false,
        backExists: !!btnBack,
        backVisible: btnBack ? btnBack.style.display !== 'none' : false
    );
    
    // Forçar visibilidade e habilitação dos botões
    if (btnPix) {
        btnPix.style.display = 'flex';
        btnPix.style.visibility = 'visible';
        btnPix.disabled = false;
        btnPix.classList.remove('d-none', 'hidden');
        if (window.debug) {
            debug.log('✅ [FASE 9] Botão PIX forçado como visível e habilitado');
        }
    if (btnCartao) {
        btnCartao.style.display = 'flex';
        btnCartao.style.visibility = 'visible';
        btnCartao.disabled = false;
        btnCartao.classList.remove('d-none', 'hidden');
        if (window.debug) {
            debug.log('✅ [FASE 9] Botão Cartão forçado como visível e habilitado');
        }
    if (btnBack) {
        btnBack.style.display = 'inline-block';
        btnBack.style.visibility = 'visible';
        btnBack.disabled = false;
        btnBack.classList.remove('d-none', 'hidden');
        if (window.debug) {
            debug.log('✅ [FASE 9] Botão Anterior forçado como visível e habilitado');
        }
    // Garantir que o container dos botões esteja visível
    const paymentButtons = document.querySelector('.payment-buttons');
    if (paymentButtons) {
        paymentButtons.style.display = 'flex';
        paymentButtons.style.visibility = 'visible';
        paymentButtons.classList.remove('d-none', 'hidden');
        if (window.debug) {
            debug.log('✅ [FASE 9] Container de botões de pagamento forçado como visível');
        }
    // CORREÇÃO: Garantir que o botão "Gerar Contrato" também esteja visível
    const btnGerarContrato = document.getElementById('btn-gerar-contrato-demo');
    if (btnGerarContrato) {
        btnGerarContrato.style.display = 'inline-block';
        btnGerarContrato.style.visibility = 'visible';
        btnGerarContrato.disabled = false;
        btnGerarContrato.classList.remove('d-none', 'hidden');
        if (window.debug) {
            debug.log('✅ [FASE 9] Botão Gerar Contrato forçado como visível e habilitado');
        }
    // Restaurar event handlers
    restaurarEventHandlersPagamento();
    
    if (window.debug) {
        debug.log('✅ [FASE 9] Botões da fase 9 garantidos como funcionais');
    }
// ✅ NOVO: Função para interceptar mudanças que podem afetar os botões
function interceptarMudancasBotoes() {
    if (window.debug) {
        debug.log('🔍 [INTERCEPTOR] Configurando interceptação de mudanças nos botões...');
    // Interceptar mudanças no display dos botões
    const observer = new MutationObserver(function(mutations) {
        mutations.forEach(function(mutation) {
            if (mutation.type === 'attributes' && mutation.attributeName === 'style') {
                const target = mutation.target;
                
                // Se for um botão de pagamento que foi ocultado
                if (target.id === 'btn-pagar-pix' || target.id === 'btn-pagar-cartao' || target.id === 'btn-back-step9' || target.id === 'btn-gerar-contrato-demo') {
                    const isHidden = target.style.display === 'none' || target.style.visibility === 'hidden';
                    
                    if (isHidden && $('#step9').is(':visible')) {
                        if (window.debug) {
                            debug.log(`🔧 [INTERCEPTOR] Botão ${target.idfoi ocultado na fase 9, restaurando...`);
                        }
                        setTimeout(() => {
                            garantirBotoesFuncionaisFase9();
                        }, 100);
                    }
                }
            }););
    
    // Observar mudanças nos botões
    const btnPix = document.getElementById('btn-pagar-pix');
    const btnCartao = document.getElementById('btn-pagar-cartao');
    const btnBack = document.getElementById('btn-back-step9');
    
    [btnPix, btnCartao, btnBack].forEach(btn => {
        if (btn) {
            observer.observe(btn, {
                attributes: true,
                attributeFilter: ['style', 'class', 'disabled']);
        });
    
    if (window.debug) {
        debug.log('✅ [INTERCEPTOR] Interceptação de mudanças configurada');
    }
// Função para calcular valor total corretamente
function calcularValorTotalCorreto() {
    if (window.debug) {
        debug.log('🔢 [CÁLCULO] Iniciando cálculo de valor total...');
    // Obter valores base
    const valorBase = parseFloat(window.valorOriginalTaxa) || 0;
    const assinaturaCheckbox = document.getElementById('assinatura-digital');
    const valorAssinaturaDigital = parseFloat(document.querySelector('meta[name="signature-amount"]')?.content) || 5.00;
    
    if (window.debug) {
        debug.log('🔢 [CÁLCULO] Valores iniciais:', {
    }
        valorBase: valorBase,
        assinaturaCheckboxChecked: assinaturaCheckbox ? assinaturaCheckbox.checked : false,
        valorAssinaturaDigital: valorAssinaturaDigital
    );
    
    // Calcular valor dos produtos (base + assinatura se marcada)
    const valorAssinatura = assinaturaCheckbox && assinaturaCheckbox.checked ? valorAssinaturaDigital : 0;
    const valorProdutos = valorBase + valorAssinatura;
    
    if (window.debug) {
        debug.log('🔢 [CÁLCULO] Valores produtos (base + assinatura):', {
    }
        valorAssinatura: valorAssinatura,
        valorProdutos: valorProdutos);
    
    // Obter informações do cupom
    const cupomInfo = JSON.parse(sessionStorage.getItem('cupomInfo') || '{}');
    
    // Calcular desconto
    let valorDesconto = 0;
    if (cupomInfo && cupomInfo.id) {
        if (cupomInfo.percentual_desconto > 0) {
            // CORREÇÃO: Aplicar desconto sobre o valor total (base + assinatura)
            valorDesconto = (valorProdutos * cupomInfo.percentual_desconto) / 100;
        } else if (cupomInfo.valor_desconto > 0) {
            valorDesconto = Math.min(cupomInfo.valor_desconto, valorProdutos);
        }
    }
    
    if (window.debug) {
        debug.log('🔢 [CÁLCULO] Valores desconto:', {
    }
        cupomInfo: cupomInfo,
        valorDesconto: valorDesconto
    );
    
    // Calcular valor final
    const valorTotal = Math.max(0, valorProdutos - valorDesconto);
    
    if (window.debug) {
        debug.log('🔢 [CÁLCULO] Valor total final:', valorTotal);
    }
    
    return {
        valorBase,
        valorAssinatura,
        valorProdutos,
        valorDesconto,
        valorTotal
    };
}

// Função para atualizar todos os botões de pagamento
function atualizarBotoesPagamento() {
    if (window.debug) {
        debug.log('🔄 [BOTÕES] Atualizando botões de pagamento...');
    const valores = calcularValorTotalCorreto();
    const valorFormatado = window.formatarMoeda ? window.formatarMoeda(valores.valorTotal) : `R$ ${valores.valorTotal.toFixed(2).replace('.', ',')}`;
    
    if (window.debug) {
        debug.log('🔄 [BOTÕES] Valor final formatado para botões:', valorFormatado);
    }
    
    // Atualizar botões principais
    const btnPix = document.getElementById('btn-pagar-pix');
    const btnCartao = document.getElementById('btn-pagar-cartao');
    
    if (btnPix) {
        // btnPix.innerHTML = `<i class="fas fa-qrcode me-2" style="font-size: 20px;"></i>Pagar com PIX - ${valorFormatado}`;
        btnPix.innerHTML = `<i class="fas fa-qrcode me-2" style="font-size: 20px;"></i>Pagar com PIX`;
        if (window.debug) {
            debug.log('✅ [BOTÕES] Botão PIX atualizado. innerHTML:', btnPix.innerHTML);
        }
    } else {
        if (window.debug) {
            debug.warn('⚠️ [BOTÕES] Botão PIX não encontrado.');
        }
    if (btnCartao) {
        // btnCartao.innerHTML = `<i class="fas fa-credit-card me-2" style="font-size: 20px;"></i>Pagar com Cartão - ${valorFormatado}`;
        btnCartao.innerHTML = `<i class="fas fa-credit-card me-2" style="font-size: 20px;"></i>Pagar com Cartão`;
        if (window.debug) {
            debug.log('✅ [BOTÕES] Botão Cartão atualizado. innerHTML:', btnCartao.innerHTML);
        }
    } else {
        if (window.debug) {
            debug.warn('⚠️ [BOTÕES] Botão Cartão não encontrado.');
        }
    // Atualizar botões dentro do modal de cartão
    const btnModalCartao = document.querySelector('#form-cartao button[type="submit"]');
    const btnModalCartaoAlt = document.querySelector('.modal-cartao-btn-pagar');
    
    if (btnModalCartao) {
        btnModalCartao.innerHTML = `<i class="fas fa-credit-card me-2" style="font-size: 20px;"></i><span>Pagar ${valorFormatado}</span>`;
        if (window.debug) {
            debug.log('✅ [BOTÕES] Botão modal cartão (submit) atualizado. innerHTML:', btnModalCartao.innerHTML);
        }
    } else {
        if (window.debug) {
            debug.warn('⚠️ [BOTÕES] Botão modal cartão (submit) não encontrado.');
        }
    if (btnModalCartaoAlt) {
        btnModalCartaoAlt.innerHTML = `Pagar ${valorFormatado}`;
        if (window.debug) {
            debug.log('✅ [BOTÕES] Botão modal cartão alternativo atualizado. innerHTML:', btnModalCartaoAlt.innerHTML);
        }
    } else {
        if (window.debug) {
            debug.warn('⚠️ [BOTÕES] Botão modal cartão alternativo não encontrado.');
        }
    // Salvar valor final no sessionStorage
    sessionStorage.setItem('valorFinalPagamento', valores.valorTotal.toString());
    if (window.debug) {
        debug.log('🔄 [BOTÕES] valorFinalPagamento salvo no sessionStorage:', valores.valorTotal);
    }
    
    // Atualizar hidden input do desconto final para outros scripts lerem
    const inputDescontoFinal = document.getElementById('valor_desconto_final');
    if (inputDescontoFinal) {
        inputDescontoFinal.value = valores.valorDesconto;
    }

    // Atualizar valores na tela
    const valorSubtotal = document.getElementById('valor-subtotal');
    const valorAssinaturaElement = document.getElementById('valor-assinatura-digital');
    const valorDescontoElement = document.getElementById('valor-desconto-cupom');
    const valorTotalElement = document.getElementById('valor-total');
    
    if (valorSubtotal) {
        valorSubtotal.textContent = window.formatarMoeda ? window.formatarMoeda(valores.valorBase) : `R$ ${valores.valorBase.toFixed(2).replace('.', ',')}`;
        if (window.debug) {
            debug.log('✅ [DISPLAY] Valor Subtotal atualizado:', valorSubtotal.textContent);
        }
    }
    
    if (valorAssinaturaElement) {
        valorAssinaturaElement.textContent = window.formatarMoeda ? window.formatarMoeda(valores.valorAssinatura) : `R$ ${valores.valorAssinatura.toFixed(2).replace('.', ',')}`;
        if (window.debug) {
            debug.log('✅ [DISPLAY] Valor Assinatura Digital atualizado:', valorAssinaturaElement.textContent);
        }
    }
    
    if (valorDescontoElement) {
        if (valores.valorDesconto > 0) {
            valorDescontoElement.textContent = `- ${window.formatarMoeda ? window.formatarMoeda(valores.valorDesconto) : `R$ ${valores.valorDesconto.toFixed(2).replace('.', ',')}`}`;
            if (window.debug) {
                debug.log('✅ [DISPLAY] Valor Desconto Cupom atualizado:', valorDescontoElement.textContent);
            }
        } else {
            valorDescontoElement.textContent = `- ${window.formatarMoeda ? window.formatarMoeda(0) : `R$ 0,00`}`;
            if (window.debug) {
                debug.log('✅ [DISPLAY] Valor Desconto Cupom zerado:', valorDescontoElement.textContent);
            }
        }
    }
    
    if (valorTotalElement) {
        valorTotalElement.textContent = valorFormatado;
        if (window.debug) {
            debug.log('✅ [DISPLAY] Valor Total a Pagar atualizado:', valorTotalElement.textContent);
        }
    }
    
    return valores;
}

// Função para garantir que o botão "Anterior" permaneça visível
function garantirBotaoAnteriorVisivel() {
    if (window.debug) {
        debug.log('🔙 [BOTÃO] Garantindo que botão "Anterior" esteja visível...');
    const btnBack = document.getElementById('btn-back-step9');
    
    if (btnBack) {
        if (window.debug) {
            debug.log('🔙 [BOTÃO] Estado do botão Anterior ANTES da correção:', {
        }
            display: btnBack.style.display,
            visibility: btnBack.style.visibility,
            opacity: btnBack.style.opacity,
            classList: Array.from(btnBack.classList));
        
        // Forçar visibilidade do botão
        btnBack.style.display = 'inline-block';
        btnBack.style.visibility = 'visible';
        btnBack.style.opacity = '1';
        
        // Remover qualquer classe que possa estar ocultando
        btnBack.classList.remove('d-none', 'hidden');
        
        if (window.debug) {
            debug.log('✅ [BOTÃO] Botão "Anterior" garantido como visível. Estado APÓS correção:', {
        }
            display: btnBack.style.display,
            visibility: btnBack.style.visibility,
            opacity: btnBack.style.opacity,
            classList: Array.from(btnBack.classList));
    } else {
        if (window.debug) {
            debug.warn('⚠️ [BOTÃO] Botão "Anterior" não encontrado');
        }
    // CORREÇÃO: Também garantir que o botão "Gerar Contrato" esteja visível
    const btnGerarContrato = document.getElementById('btn-gerar-contrato-demo');
    
    if (btnGerarContrato) {
        if (window.debug) {
            debug.log('🔙 [BOTÃO] Estado do botão Gerar Contrato ANTES da correção:', {
        }
            display: btnGerarContrato.style.display,
            visibility: btnGerarContrato.style.visibility,
            opacity: btnGerarContrato.style.opacity,
            classList: Array.from(btnGerarContrato.classList));
        
        // Forçar visibilidade do botão
        btnGerarContrato.style.display = 'inline-block';
        btnGerarContrato.style.visibility = 'visible';
        btnGerarContrato.style.opacity = '1';
        
        // Remover qualquer classe que possa estar ocultando
        btnGerarContrato.classList.remove('d-none', 'hidden');
        
        if (window.debug) {
            debug.log('✅ [BOTÃO] Botão "Gerar Contrato" garantido como visível. Estado APÓS correção:', {
        }
            display: btnGerarContrato.style.display,
            visibility: btnGerarContrato.style.visibility,
            opacity: btnGerarContrato.style.opacity,
            classList: Array.from(btnGerarContrato.classList));
    } else {
        if (window.debug) {
            debug.warn('⚠️ [BOTÃO] Botão "Gerar Contrato" não encontrado');
        }
    }
// Função para corrigir problemas após fechar modal
function corrigirProblemasAposFecharModal() {
    if (window.debug) {
        debug.log('🔧 [CORREÇÃO] Aplicando correções após fechar modal...');
    // CORREÇÃO CRÍTICA: Verificar se pagamento foi realmente realizado antes de ocultar botões
    const pagamentoRealizado = window.pagamentoRealizado || sessionStorage.getItem('pagamentoRealizado') === 'true';
    
    if (window.debug) {
        debug.log('🔧 [CORREÇÃO] Status do pagamento:', {
    }
        pagamentoRealizado: pagamentoRealizado,
        windowValue: window.pagamentoRealizado,
        sessionValue: sessionStorage.getItem('pagamentoRealizado'));
    
    // Se o pagamento NÃO foi realizado (modal foi apenas cancelado), garantir visibilidade dos botões
    if (!pagamentoRealizado) {
        if (window.debug) {
            debug.log('🔧 [CORREÇÃO] Pagamento não foi realizado, garantindo visibilidade dos botões...');
        }
        
        // Garantir que os containers estejam visíveis
        const paymentButtons = document.querySelector('.payment-buttons');
        if (paymentButtons) {
            paymentButtons.style.display = 'flex';
            paymentButtons.style.visibility = 'visible';
            paymentButtons.classList.remove('d-none', 'hidden');
            $(paymentButtons).show(); // jQuery show para garantir
            if (window.debug) {
                debug.log('✅ [CORREÇÃO] Container de botões de pagamento restaurado');
            }
        // Garantir que o botão "Anterior" permaneça visível - MÚLTIPLAS TENTATIVAS
        setTimeout(() => {
            garantirBotaoAnteriorVisivel();
        }, 50);
        
        setTimeout(() => {
            garantirBotaoAnteriorVisivel();
        }, 100);
        
        setTimeout(() => {
            garantirBotaoAnteriorVisivel();
        }, 200);
        
        // Garantir que os botões de pagamento estejam funcionais
        setTimeout(() => {
            garantirBotoesFuncionaisFase9();
        }, 150);
        
        // Atualizar valores dos botões
        setTimeout(() => {
            atualizarBotoesPagamento();
        }, 250);
    }
    
    // Restaurar estado dos botões
    const btnPix = document.getElementById('btn-pagar-pix');
    const btnCartao = document.getElementById('btn-pagar-cartao');
    
    if (window.debug) {
        debug.log('🔧 [CORREÇÃO] Restaurando estado dos botões de pagamento...', {
    }
        pixExists: !!btnPix,
        cartaoExists: !!btnCartao
    );
    
    if (btnPix) {
        btnPix.disabled = false;
        btnPix.innerHTML = btnPix.innerHTML.replace(/Processando|spinner/g, '');
        if (!btnPix.innerHTML.includes('Pagar com PIX')) {
            btnPix.innerHTML = `<i class="fas fa-qrcode me-2" style="font-size: 20px;"></i>Pagar com PIX`;
        }
        if (window.debug) {
            debug.log('✅ [CORREÇÃO] Botão PIX restaurado');
        }
    if (btnCartao) {
        btnCartao.disabled = false;
        // CORREÇÃO: Melhor limpeza do estado de loading/spinner no botão cartão
        btnCartao.innerHTML = btnCartao.innerHTML.replace(/Processando|spinner|Carregando/g, '');
        btnCartao.innerHTML = btnCartao.innerHTML.replace(/<i[^>]*fa-spinner[^>]*><\/i>/g, '');
        btnCartao.innerHTML = btnCartao.innerHTML.replace(/<i[^>]*fa-spin[^>]*><\/i>/g, '');
        
        if (!btnCartao.innerHTML.includes('Pagar com Cartão')) {
            btnCartao.innerHTML = `<i class="fas fa-credit-card me-2" style="font-size: 20px;"></i>Pagar com Cartão`;
        }
        if (window.debug) {
            debug.log('✅ [CORREÇÃO] Botão Cartão restaurado');
        }
    if (window.debug) {
        debug.log('✅ [CORREÇÃO] Correções aplicadas com sucesso');
    }
// ✅ NOVO: Função para interceptar mudanças na assinatura digital
function interceptarMudancasAssinatura() {
    if (window.debug) {
        debug.log('📝 [ASSINATURA] Configurando interceptação de mudanças na assinatura digital...');
    const assinaturaCheckbox = document.getElementById('assinatura-digital');
    
    if (assinaturaCheckbox) {
        // Remover listeners antigos
        assinaturaCheckbox.removeEventListener('change', atualizarBotoesPagamento);
        
        // Adicionar novo listener
        assinaturaCheckbox.addEventListener('change', function() {
            if (window.debug) {
                debug.log('📝 [ASSINATURA] Checkbox de assinatura digital alterado:', this.checked);
            }
            
            setTimeout(() => {
                atualizarBotoesPagamento();
                garantirBotoesFuncionaisFase9();
                
                // Disparar o recálculo do cupom simulando um clique no botão "Aplicar"
                // Isso garante que TODAS as lógicas espalhadas no sistema sejam rodadas
                const hasCouponCode = $('#codigo_cupom').val() && $('#codigo_cupom').val().trim() !== '';
                const isCouponActive = $('#cupom-feedback').text().toLowerCase().includes('sucesso');
                
                if (hasCouponCode && isCouponActive) {
                    if (window.debug) debug.log('🔄 [INTERCEPT] Recalculando cupom devido a mudança na assinatura');
                    $('#btn-aplicar-cupom').prop('disabled', false).click();
                }
            }, 100);
        });
        
        if (window.debug) {
            debug.log('✅ [ASSINATURA] Interceptação de mudanças na assinatura digital configurada');
        }
    } else {
        if (window.debug) {
            debug.warn('⚠️ [ASSINATURA] Checkbox de assinatura digital não encontrado');
        }
    }
// ✅ NOVO: Função para interceptar eventos do modal
function interceptarEventosModal() {
    if (window.debug) {
        debug.log('🎭 [MODAL] Configurando interceptação de eventos do modal...');
    // Interceptar abertura do modal
    $('#pagamentoModal').off('show.bs.modal').on('show.bs.modal', function () {
        if (window.debug) {
            debug.log('🎭 [MODAL] Modal de pagamento sendo aberto...');
        // Não ocultar botões durante o modal - apenas desabilitar
        const btnPix = document.getElementById('btn-pagar-pix');
        const btnCartao = document.getElementById('btn-pagar-cartao');
        
        if (btnPix) btnPix.disabled = true;
        if (btnCartao) btnCartao.disabled = true;
        
        if (window.debug) {
            debug.log('🎭 [MODAL] Botões desabilitados durante abertura do modal'););
    
    // Interceptar fechamento do modal
    $('#pagamentoModal').off('hidden.bs.modal').on('hidden.bs.modal', function () {
        if (window.debug) {
            debug.log('🎭 [MODAL] Modal de pagamento fechado, aplicando correções...');
        }
        
        // Aplicar correções após fechar modal
        corrigirProblemasAposFecharModal(););
    
    if (window.debug) {
        debug.log('✅ [MODAL] Interceptação de eventos do modal configurada');
    }
// ✅ NOVO: Função específica para corrigir spinner infinito nos botões
function corrigirSpinnerInfinito() {
    if (window.debug) {
        debug.log('🌀 [SPINNER] Verificando e corrigindo spinners infinitos...');
    const botoes = ['btn-pagar-pix', 'btn-pagar-cartao'];
    
    botoes.forEach(btnId => {
        const botao = document.getElementById(btnId);
        
        if (botao) {
            const html = botao.innerHTML;
            
            // Verificar se o botão tem spinner ou loading
            const temSpinner = html.includes('fa-spinner') || 
                              html.includes('fa-spin') || 
                              html.includes('Processando') || 
                              html.includes('Carregando');
            
            if (temSpinner) {
                if (window.debug) {
                    debug.log(`🌀 [SPINNER] Spinner infinito detectado no botão ${btnId, corrigindo...`);
                }
                
                // Restaurar botão baseado no tipo
                botao.disabled = false;
                
                if (btnId === 'btn-pagar-pix') {
                    botao.innerHTML = '<i class="fas fa-qrcode me-2"></i>Pagar com PIX';
                } else if (btnId === 'btn-pagar-cartao') {
                    botao.innerHTML = '<i class="fas fa-credit-card me-2"></i>Pagar com Cartão';
                }
                
                if (window.debug) {
                    debug.log(`✅ [SPINNER] Botão ${btnIdrestaurado com sucesso`);
                }
            }
        });
}

// ✅ NOVO: Executar verificação de spinner periodicamente
function iniciarMonitoramentoSpinner() {
    if (window.debug) {
        debug.log('🌀 [SPINNER] Iniciando monitoramento periódico de spinners...');
    setInterval(() => {
        // Só verificar se não estamos em um modal de pagamento ativo
        const modalAberto = document.querySelector('.modal.show #pagamento-qrcode') !== null ||
                           document.querySelector('.modal.show #pagamento-cartao-form') !== null;
        
        if (!modalAberto) {
            corrigirSpinnerInfinito();
        }
    }, 2000); // Verificar a cada 2 segundos
}

// ✅ NOVO: Função para monitorar mudanças no DOM
function monitorarMudancasDOM() {
    if (window.debug) {
        debug.log('👀 [DOM] Configurando monitoramento de mudanças no DOM...');
    // Observar mudanças na fase atual
    const observer = new MutationObserver(function(mutations) {
        mutations.forEach(function(mutation) {
            // Verificar se a fase 9 ficou visível
            if (mutation.type === 'attributes' && mutation.attributeName === 'style') {
                const target = mutation.target;
                
                if (target.id === 'step9' && target.style.display !== 'none') {
                    if (window.debug) {
                        debug.log('👀 [DOM] Fase 9 ficou visível, garantindo funcionalidade dos botões...');
                    }
                    setTimeout(() => {
                        garantirBotoesFuncionaisFase9();
                    }, 100);
                }
            }););
    
    // Observar mudanças na fase 9
    const step9 = document.getElementById('step9');
    if (step9) {
        observer.observe(step9, {
            attributes: true,
            attributeFilter: ['style', 'class']);
        if (window.debug) {
            debug.log('✅ [DOM] Monitoramento da fase 9 configurado');
        }
    if (window.debug) {
        debug.log('✅ [DOM] Monitoramento de mudanças no DOM configurado');
    }
// ✅ NOVO: Função para monitorar especificamente o botão "Anterior"
function monitorarBotaoAnterior() {
    if (window.debug) {
        debug.log('👁️ [MONITOR] Configurando monitoramento específico do botão "Anterior"...');
    const btnBack = document.getElementById('btn-back-step9');
    
    if (!btnBack) {
        if (window.debug) {
            debug.warn('⚠️ [MONITOR] Botão "Anterior" não encontrado para monitoramento');
        }
        return;
    // Configurar MutationObserver para monitorar mudanças no botão
    const observer = new MutationObserver(function(mutations) {
        mutations.forEach(function(mutation) {
            if (mutation.type === 'attributes') {
                const target = mutation.target;
                
                // Verificar se o botão ficou oculto
                const isHidden = target.style.display === 'none' || 
                               target.style.visibility === 'hidden' ||
                               target.classList.contains('d-none') ||
                               target.classList.contains('hidden');
                
                if (isHidden && $('#step9').is(':visible')) {
                    if (window.debug) {
                        debug.warn('👁️ [MONITOR] Botão "Anterior" foi ocultado indevidamente! Restaurando...');
                    // Verificar se pagamento não foi realizado
                    const pagamentoRealizado = window.pagamentoRealizado || sessionStorage.getItem('pagamentoRealizado') === 'true';
                    
                    if (!pagamentoRealizado) {
                        // Restaurar imediatamente
                        setTimeout(() => {
                            garantirBotaoAnteriorVisivel();
                            if (window.debug) {
                                debug.log('✅ [MONITOR] Botão "Anterior" restaurado automaticamente');
                            }
                        , 10);
                        
                        // Tentar novamente após um pouco mais de tempo
                        setTimeout(() => {
                            garantirBotaoAnteriorVisivel();
                        }, 100);
                    }
                }
            }););
    
    // Observar mudanças no botão
    observer.observe(btnBack, {
        attributes: true,
        attributeFilter: ['style', 'class']);
    
    // Também observar mudanças via jQuery show/hide
    const originalHide = $.fn.hide;
    $.fn.hide = function() {
        if (this.is('#btn-back-step9') && $('#step9').is(':visible')) {
            const pagamentoRealizado = window.pagamentoRealizado || sessionStorage.getItem('pagamentoRealizado') === 'true';
            
            if (!pagamentoRealizado) {
                if (window.debug) {
                    debug.warn('👁️ [MONITOR] Bloqueando hide() no botão "Anterior" - pagamento não realizado');
                }
                return this; // Bloquear a operação
            }
        return originalHide.apply(this, arguments);
    };
    
    if (window.debug) {
        debug.log('✅ [MONITOR] Monitoramento específico do botão "Anterior" configurado');
    }
// ✅ SOLUÇÃO DIRETA: Proteção absoluta contra ocultação do botão "Anterior"
function protecaoAbsolutaBotaoAnterior() {
    if (window.debug) {
        debug.log('🛡️ [PROTEÇÃO ABSOLUTA] Configurando proteção máxima para botão "Anterior"...');
    // 1. Sobrescrever jQuery hide() especificamente para o botão
    const originalJQueryHide = $.fn.hide;
    $.fn.hide = function() {
        // Se é o botão anterior e estamos na fase 9, bloquear SEMPRE (exceto se pagamento foi realizado)
        if (this.is('#btn-back-step9') && $('#step9').is(':visible')) {
            const pagamentoRealizado = window.pagamentoRealizado === true && sessionStorage.getItem('pagamentoRealizado') === 'true';
            
            if (!pagamentoRealizado) {
                if (window.debug) {
                    debug.warn('🛡️ [PROTEÇÃO] BLOQUEANDO hide() do botão "Anterior" - pagamento não realizado');
                }
                return this; // NÃO executar o hide
            }
        return originalJQueryHide.apply(this, arguments);
    };
    
    // 2. Interceptar diretamente o style.display
    const btnBack = document.getElementById('btn-back-step9');
    if (btnBack) {
        Object.defineProperty(btnBack.style, 'display', {
            get: function() {
                return this._display || '';
            },
            set: function(value) {
                const pagamentoRealizado = window.pagamentoRealizado === true && sessionStorage.getItem('pagamentoRealizado') === 'true';
                
                if (value === 'none' && $('#step9').is(':visible') && !pagamentoRealizado) {
                    if (window.debug) {
                        debug.warn('🛡️ [PROTEÇÃO] BLOQUEANDO style.display = "none" do botão "Anterior"');
                    }
                    this._display = 'inline-block'; // Forçar visível
                    return;
                }
                
                this._display = value;
            });
    // 3. Monitoramento ultra-agressivo - verificar a cada 100ms
    setInterval(() => {
        if ($('#step9').is(':visible')) {
            const btnBack = document.getElementById('btn-back-step9');
            const pagamentoRealizado = window.pagamentoRealizado === true && sessionStorage.getItem('pagamentoRealizado') === 'true';
            
            if (btnBack && !pagamentoRealizado) {
                const isHidden = btnBack.style.display === 'none' || 
                               btnBack.style.visibility === 'hidden' ||
                               $(btnBack).is(':hidden') ||
                               btnBack.classList.contains('d-none') ||
                               btnBack.classList.contains('hidden');
                
                if (isHidden) {
                    if (window.debug) {
                        debug.warn('🛡️ [MONITOR ULTRA] Botão "Anterior" detectado oculto! Restaurando FORÇADAMENTE...');
                    // Restauração ultra-agressiva
                    btnBack.style.display = 'inline-block';
                    btnBack.style.visibility = 'visible';
                    btnBack.style.opacity = '1';
                    btnBack.classList.remove('d-none', 'hidden');
                    $(btnBack).show();
                    
                    // Também restaurar container se necessário
                    const paymentButtons = document.querySelector('.payment-buttons');
                    if (paymentButtons) {
                        paymentButtons.style.display = 'flex';
                        paymentButtons.style.visibility = 'visible';
                        $(paymentButtons).show();
                    }
                }
            }
        }
    }, 100); // Verificar a cada 100ms - muito agressivo
    
    if (window.debug) {
        debug.log('✅ [PROTEÇÃO ABSOLUTA] Proteção máxima configurada para botão "Anterior"');
    }
// ✅ SOLUÇÃO DIRETA: Sobrescrever completamente atualizarBotoesAposPagemento
function sobrescreverAtualizacaoBotoes() {
    if (window.debug) {
        debug.log('🔄 [SOBRESCRITA] Sobrescrevendo atualizarBotoesAposPagemento...');
    // Salvar referência original
    const originalFunction = window.atualizarBotoesAposPagemento;
    
    // Sobrescrever com versão que SÓ executa quando pagamento for real
    window.atualizarBotoesAposPagemento = function(tipoPagamento) {
        if (window.debug) {
            debug.log('🔄 [SOBRESCRITA] atualizarBotoesAposPagemento interceptada:', {
        }
            tipoPagamento: tipoPagamento,
            pagamentoRealizado: window.pagamentoRealizado,
            sessionValue: sessionStorage.getItem('pagamentoRealizado'));
        
        // VERIFICAÇÃO DUPLA: window E sessionStorage devem confirmar pagamento
        const pagamentoRealizadoWindow = window.pagamentoRealizado === true;
        const pagamentoRealizadoSession = sessionStorage.getItem('pagamentoRealizado') === 'true';
        const pagamentoConfirmado = pagamentoRealizadoWindow && pagamentoRealizadoSession;
        
        if (!pagamentoConfirmado) {
            if (window.debug) {
                debug.error('🔄 [SOBRESCRITA] BLOQUEANDO atualizarBotoesAposPagemento - pagamento NÃO confirmado');
            if (window.debug) {
                debug.error('🔄 [SOBRESCRITA] Estado:', {
            }
                windowValue: window.pagamentoRealizado,
                sessionValue: sessionStorage.getItem('pagamentoRealizado'),
                confirmed: pagamentoConfirmado);
            
            // FORÇAR visibilidade dos botões em vez de ocultá-los
            setTimeout(() => {
                const btnBack = document.getElementById('btn-back-step9');
                const paymentButtons = document.querySelector('.payment-buttons');
                
                if (btnBack) {
                    btnBack.style.display = 'inline-block';
                    btnBack.style.visibility = 'visible';
                    $(btnBack).show();
                    if (window.debug) {
                        debug.log('🔄 [SOBRESCRITA] Botão "Anterior" forçado como visível');
                    }
                if (paymentButtons) {
                    paymentButtons.style.display = 'flex';
                    paymentButtons.style.visibility = 'visible';
                    $(paymentButtons).show();
                    if (window.debug) {
                        debug.log('🔄 [SOBRESCRITA] Container de botões forçado como visível');
                    }
                }
            , 50);
            
            return; // NÃO executar função original
        }
        
        if (window.debug) {
            debug.log('✅ [SOBRESCRITA] Pagamento confirmado - permitindo atualizarBotoesAposPagemento');
        // Se chegou aqui, pagamento foi realmente realizado - executar função original
        if (originalFunction && typeof originalFunction === 'function') {
            originalFunction.call(this, tipoPagamento);
        }
    };
    
    if (window.debug) {
        debug.log('✅ [SOBRESCRITA] atualizarBotoesAposPagemento sobrescrita com sucesso');
    }
// ✅ NOVO: Função principal de inicialização
function inicializarCorrecoesPagamento() {
    if (window.debug) {
        debug.log('🚀 [INIT] Inicializando correções de pagamento...');
    // Aguardar o DOM estar pronto
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', inicializarCorrecoesPagamento);
        return;
    }
    
    // Aguardar um pouco para garantir que outros scripts carregaram
    setTimeout(() => {
        if (window.debug) {
            debug.log('🔧 [INIT] Aplicando todas as correções...');
        // Aplicar todas as correções
        interceptarMudancasAssinatura();
        interceptarEventosModal();
        monitorarMudancasDOM();
        interceptarMudancasBotoes();
        sobrescreverAtualizacaoBotoes(); // NOVO: Proteger contra função que oculta botões
        iniciarMonitoramentoSpinner(); // Iniciar o monitoramento de spinners
        monitorarBotaoAnterior(); // Iniciar o monitoramento do botão "Anterior"
        protecaoAbsolutaBotaoAnterior(); // NOVO: Proteger contra ocultação absoluta
        
        // Se já estamos na fase 9, garantir funcionalidade imediatamente
        if ($('#step9').is(':visible')) {
            if (window.debug) {
                debug.log('🎯 [INIT] Já estamos na fase 9, aplicando correções imediatamente...');
            }
            garantirBotoesFuncionaisFase9();
            atualizarBotoesPagamento();
        }
        
        if (window.debug) {
            debug.log('✅ [INIT] Todas as correções de pagamento inicializadas');
        }
    , 1000);
}

// Inicializar correções quando o script for carregado
inicializarCorrecoesPagamento();

// Expor funções globalmente para debug
window.garantirBotoesFuncionaisFase9 = garantirBotoesFuncionaisFase9;
window.atualizarBotoesPagamento = atualizarBotoesPagamento;
window.restaurarEventHandlersPagamento = restaurarEventHandlersPagamento;

debug.log('✅ [fix-pagamento-problemas.js] Script totalmente carregado e configurado'); 
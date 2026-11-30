/**
 * Manipulador de formulário para processamento de pagamento com cartão
 * Este script corrige os problemas com o processamento de pagamento
 */



// Inicializar quando o documento estiver pronto
document.addEventListener('DOMContentLoaded', function() {
  debug.log('Inicializando manipulador de formulário de cartão...');
  
  // Configurar manipulador de formulário
  const form = document.getElementById('form-cartao');
  if (form) {
    setupCardFormHandler(form);
  } else {
    debug.error('Formulário de cartão não encontrado!');
  }
  
  // Configurar manipuladores para os cartões de teste
  setupTestCardHandlers();
  
  // Garantir que o botão de fechar do modal funcione
  setupModalCloseButton();
});

/**
 * Configurar manipulador para o formulário de cartão de crédito
 * @param {HTMLFormElement} form Elemento do formulário
 */
function setupCardFormHandler(form) {
  debug.log('Configurando manipulador de formulário de cartão...');
  
  // Variável para controlar envios múltiplos
  let isProcessingPayment = false;
  
  // Limpar erros quando o usuário começa a digitar
  ['cartao-numero', 'cartao-validade', 'cartao-cvv', 'cartao-nome'].forEach(id => {
    const field = document.getElementById(id);
    if (field) {
      field.addEventListener('input', function() {
        this.classList.remove('is-invalid');
        const feedback = this.nextElementSibling;
        if (feedback && feedback.classList.contains('invalid-feedback')) {
          feedback.style.display = 'none';
        }
      });
    }
  });
  
  // Manipulador de envio do formulário
  form.addEventListener('submit', async function(e) {
    e.preventDefault();
    e.stopPropagation();
    
    // Verificar se já está processando um pagamento
    if (isProcessingPayment) {
      debug.log('Pagamento já está sendo processado, ignorando requisição duplicada');
      return false;
    }
    
    // Ativar flag para evitar processamentos duplicados
    isProcessingPayment = true;
    
    try {
      // Validar campos obrigatórios
      const cardNumber = document.getElementById('cartao-numero').value?.replace(/\D/g, '');
      const cardExpiry = document.getElementById('cartao-validade').value;
      const cardCvv = document.getElementById('cartao-cvv').value?.replace(/\D/g, '');
      const cardName = document.getElementById('cartao-nome').value;
      
      // Para validações mais precisas
      const [month, year] = cardExpiry.split('/');
      
      // Validar campos
      let isValid = true;
      
      if (!cardNumber || cardNumber.length < 13 || cardNumber.length > 19) {
        showCardError('cartao-numero', true, 'Número de cartão inválido');
        isValid = false;
      }
      
      if (!cardExpiry || !month || !year || month < 1 || month > 12) {
        showCardError('cartao-validade', true, 'Data de validade inválida');
        isValid = false;
      }
      
      if (!cardCvv || cardCvv.length < 3 || cardCvv.length > 4) {
        showCardError('cartao-cvv', true, 'CVV inválido');
        isValid = false;
      }
      
      if (!cardName || cardName.trim().length < 3) {
        showCardError('cartao-nome', true, 'Nome inválido');
        isValid = false;
      }
      
      if (!isValid) {
        isProcessingPayment = false; // Resetar flag se validação falhar
        return false;
      }
      
      // Mostrar processamento e esconder formulário
      const formElement = document.getElementById('pagamento-cartao-form');
      const processingElement = document.getElementById('pagamento-processando');
      const statusElement = document.getElementById('pagamento-status');
      const progressBarElement = document.getElementById('pagamento-progresso');
      const messageElement = document.getElementById('pagamento-mensagem');
      
      if (formElement) formElement.style.display = 'none';
      if (processingElement) processingElement.style.display = 'block';
      if (statusElement) statusElement.textContent = 'Processando pagamento com cartão...';
      if (progressBarElement) {
        progressBarElement.style.width = '50%';
        progressBarElement.setAttribute('aria-valuenow', 50);
      }
      if (messageElement) {
        messageElement.textContent = 'Por favor, aguarde enquanto processamos seu pagamento. Não feche esta janela.';
      }
      
      // Preparar dados para envio
      // ✅ Usar getCedenteEmail() para garantir email do Cedente Principal (Fase 3)
      const cedenteEmail = (typeof window.getCedenteEmail === 'function')
          ? window.getCedenteEmail()
          : (document.getElementById('email')?.value || '');

      const cardData = {
        card_number: cardNumber,
        card_expiry_month: month,
        card_expiry_year: year,
        card_cvv: cardCvv,
        card_holder: cardName,
        payment_type: 'credit_card',
        customer_name: document.getElementById('nome_completo')?.value || '',
        customer_email: cedenteEmail,
        customer_cpf: document.getElementById('cpf')?.value?.replace(/\D/g, '') || '',
        customer_phone: document.getElementById('telefone')?.value?.replace(/\D/g, '') || ''
      };
      
      debug.log('Dados do cartão preparados:', {
        numberLength: cardData.card_number.length,
        expiryMonth: cardData.card_expiry_month,
        expiryYear: cardData.card_expiry_year,
        cvvLength: cardData.card_cvv.length,
        holderName: cardData.card_holder
      });
      
      // Aguardar um momento para mostrar o progresso visualmente
      setTimeout(() => {
        if (statusElement) statusElement.textContent = 'Criptografando dados do cartão...';
        if (progressBarElement) {
          progressBarElement.style.width = '75%';
          progressBarElement.setAttribute('aria-valuenow', 75);
        }
      }, 1000);
      
      // Verificar se a rota de pagamento existe
      const rotaExiste = await verificarRotaPagamento();
      if (!rotaExiste) {
        showPaymentError('Erro de configuração do sistema', 'A rota de processamento de pagamento não está disponível.');
        return false;
      }
      
      // Tentar criptografar o cartão
      try {
        // Verificar se o sistema de criptografia está disponível
        if (!window.pagBankEncryption) {
          throw new Error('Sistema de pagamento não está inicializado');
        }
        
        // Verificar se a função encrypt está disponível
        if (typeof window.pagBankEncryption.encrypt !== 'function') {
          throw new Error('Sistema de criptografia não está funcionando corretamente');
        }
        
        // Dados para criptografar
        const cardToEncrypt = {
          number: cardData.card_number,
          expMonth: cardData.card_expiry_month,
          expYear: '20' + cardData.card_expiry_year, // Adicionar prefixo '20' ao ano
          securityCode: cardData.card_cvv,
          holder: cardData.card_holder
        };
        
        debug.log('Tentando criptografar cartão:', {
          expMonth: cardToEncrypt.expMonth,
          expYear: cardToEncrypt.expYear,
          holderLength: cardToEncrypt.holder.length
        });
        
        // Verificar se o SDK do PagBank está disponível
        if (!window.PagSeguro || typeof window.PagSeguro.encryptCard !== 'function') {
          debug.error('SDK do PagBank não está disponível');
          throw new Error('Serviço de criptografia indisponível');
        }
        
        // Verificar se temos uma chave pública
        if (!window.pagBankEncryption.publicKey && window.pagBankPublicKey) {
          debug.log('Usando chave pública global do PagBank');
          window.pagBankEncryption.setPublicKey(window.pagBankPublicKey);
        }
        
        // Se ainda não temos chave pública, tentar buscar
        if (!window.pagBankEncryption.publicKey) {
          debug.log('Buscando chave pública do servidor...');
          try {
            const response = await fetch('/pagbank/public-key');
            if (response.ok) {
              const data = await response.json();
              if (data.success && data.public_key) {
                window.pagBankEncryption.setPublicKey(data.public_key);
                debug.log('Chave pública obtida com sucesso');
              } else {
                throw new Error('Chave pública não disponível na resposta');
              }
            } else {
              throw new Error(`Erro ao buscar chave pública: ${response.status}`);
            }
          } catch (error) {
            debug.error('Erro ao buscar chave pública:', error);
            throw new Error('Não foi possível obter a chave pública para criptografia');
          }
        }
        
        // Criptografar os dados do cartão
        const encryptedCard = await window.pagBankEncryption.encrypt(cardToEncrypt);
        if (!encryptedCard) {
          throw new Error('Falha ao criptografar os dados do cartão');
        }
        
        debug.log('Cartão criptografado com sucesso, enviando dados para processamento');
        
        // CORREÇÃO: Capturar estado da assinatura digital
        const assinaturaDigitalCheckbox = document.getElementById('assinatura-digital');
        const hasDigitalSignature = assinaturaDigitalCheckbox ? assinaturaDigitalCheckbox.checked : false;
        
        debug.log('[PAYMENT-HANDLER] Estado da assinatura digital:', {
          checkbox_exists: !!assinaturaDigitalCheckbox,
          checkbox_checked: hasDigitalSignature,
          will_include_in_payment: hasDigitalSignature
        });

        // Preparar dados para enviar ao backend com o cartão criptografado
        const paymentData = {
          payment_type: 'credit_card',
          encrypted_card: encryptedCard,
          card_holder: cardData.card_holder,
          customer_name: cardData.customer_name,
          customer_email: cardData.customer_email,
          customer_cpf: cardData.customer_cpf,
          customer_phone: cardData.customer_phone,
          has_digital_signature: hasDigitalSignature  // CORREÇÃO: Campo adicionado
        };
        
        // Adicionar o ID do cupom se estiver disponível
        const couponIdField = document.getElementById('coupon_id_aplicado');
        if (couponIdField && couponIdField.value) {
          paymentData.coupon_id = couponIdField.value;
        }
        
        debug.log('[PAYMENT-HANDLER] Dados finais do pagamento:', paymentData);
        
        // Atualizar status
        if (statusElement) statusElement.textContent = 'Enviando dados para processamento...';
        
        // Enviar dados para o backend
        const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content');
        
        const response = await fetch('/processar-pagamento-cartao', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-CSRF-TOKEN': csrfToken,
            'Accept': 'application/json'
          },
          body: JSON.stringify({
            _token: csrfToken,
            pagamento: paymentData
          })
        });
        
        // Processar resposta
        if (response.ok) {
          const result = await response.json();
          debug.log('Resposta do servidor:', result);
          
          // Finalizar barra de progresso
          if (progressBarElement) {
            progressBarElement.style.width = '100%';
            progressBarElement.setAttribute('aria-valuenow', 100);
          }
          
          if (result.success && (result.status === 'PAID' || result.status === 'APPROVED' || result.status === 'AUTHORIZED')) {
            debug.log('Pagamento processado com sucesso:', result);
            
            // Atualizar interface para sucesso
            if (formElement) formElement.style.display = 'none';
            if (processingElement) processingElement.style.display = 'none';
            
            const successElement = document.getElementById('pagamento-sucesso');
            if (successElement) successElement.style.display = 'block';
            
            // Atualizar status do pagamento
            window.pagamentoRealizado = true;
            window.currentOrderId = result.order_id;
            
            // Armazenar no sessionStorage para persistência
            try {
              sessionStorage.setItem('pagamentoRealizado', 'true');
            } catch (e) {
              debug.warn('Erro ao salvar no sessionStorage:', e);
            }
            
            // Atualizar botões
            const btnCartao = document.getElementById('btn-pagar-cartao');
            if (btnCartao) {
              btnCartao.classList.remove('btn-primary');
              btnCartao.classList.add('btn-outline-success');
              btnCartao.disabled = true;
              btnCartao.innerHTML = '<i class="fas fa-check me-2"></i>Pago com Cartão';
            }
            
            const btnPix = document.getElementById('btn-pagar-pix');
            if (btnPix) {
              btnPix.disabled = true;
            }
            
            // CORREÇÃO: Verificar se deve mostrar modal de assinatura digital
            if (hasDigitalSignature && result.order_id) {
              debug.log('[PAYMENT-HANDLER] Assinatura digital detectada - preparando modal');
              
              // Aguardar um pouco e então fechar o modal de pagamento e abrir o de assinatura
              setTimeout(() => {
                const pagamentoModal = document.getElementById('pagamentoModal');
                if (pagamentoModal) {
                  // Fechar modal de pagamento
                  const modalInstance = bootstrap.Modal.getInstance(pagamentoModal);
                  if (modalInstance) {
                    modalInstance.hide();
                  }
                  
                  // Aguardar modal fechar e mostrar modal de assinatura
                  setTimeout(() => {
                    const customerEmail = paymentData.customer_email || 'email@exemplo.com';
                    if (typeof mostrarModalAssinaturaDigital === 'function') {
                      mostrarModalAssinaturaDigital(result.order_id, customerEmail);
                    }
                  }, 500);
                }
              }, 2000);
            }
            
            // Atualizar botões e layout após pagamento
            if (typeof atualizarBotoesAposPagemento === 'function') {
              atualizarBotoesAposPagemento('cartao');
            }
            
            // Não fechar o modal automaticamente - melhor UX
            // O modal só deve fechar quando o usuário clicar em "Continuar"
            // O controle de navegação está no evento 'hidden.bs.modal' do modal
            
            // Função auxiliar disponível para navegação direta se necessário
            window.navegarParaStep10 = function() {
              const step9 = document.getElementById('step9');
              const step10 = document.getElementById('step10');
              if (step9 && step10) {
                step9.style.display = 'none';
                step10.style.display = 'block';
                
                // Ocultar a navegação entre fases
                const stepsElements = document.querySelectorAll('.steps, .steps-progress');
                stepsElements.forEach(el => el.style.display = 'none');
                
                // Alterar o estilo do card para não ter sombra
                const cardElements = document.querySelectorAll('.card');
                cardElements.forEach(el => el.style.boxShadow = 'none');
              }
            };
          } else {
            // Pagamento não aprovado
            showPaymentError(
              result.message || 'Pagamento não aprovado',
              'Verifique os dados do cartão e tente novamente.'
            );
          }
        } else {
          // Erro na resposta do servidor
          let errorMessage = 'Falha ao processar o pagamento';
          try {
            const errorData = await response.json();
            errorMessage = errorData.message || errorMessage;
          } catch (error) {
            debug.error('Erro ao parsear resposta de erro:', error);
          }
          
          showPaymentError(errorMessage, 'Verifique os dados do cartão e tente novamente.');
        }
      } catch (error) {
        debug.error('Erro durante o processamento do cartão:', error);
        showPaymentError(error.message || 'Falha ao processar o pagamento', 'Verifique os dados e tente novamente.');
      }
    } finally {
      // Sempre resetar a flag ao final do processo, independente do resultado
      setTimeout(() => {
        isProcessingPayment = false;
      }, 3000);
    }
    
    return false;
  });
}

/**
 * Verificar se a rota de pagamento existe
 * @returns {Promise<boolean>} True se a rota existe
 */
async function verificarRotaPagamento() {
  try {
    const response = await fetch('/processar-pagamento-cartao', {
      method: 'OPTIONS',
      headers: {
        'Accept': 'application/json'
      }
    });
    
    return response.status !== 404;
  } catch (error) {
    debug.error('Erro ao verificar rota de pagamento:', error);
    return false;
  }
}

/**
 * Exibir erro no campo do formulário
 * @param {string} fieldId ID do campo com erro
 * @param {boolean} show Exibir ou ocultar erro
 * @param {string|null} message Mensagem de erro (opcional)
 */
function showCardError(fieldId, show, message = null) {
  const field = document.getElementById(fieldId);
  if (!field) return;
  
  const feedbackElement = field.nextElementSibling;
  const hasFeedback = feedbackElement && feedbackElement.classList.contains('invalid-feedback');
  
  if (show) {
    field.classList.add('is-invalid');
    if (message && hasFeedback) {
      feedbackElement.textContent = message;
    }
    if (hasFeedback) {
      feedbackElement.style.display = 'block';
    }
  } else {
    field.classList.remove('is-invalid');
    if (hasFeedback) {
      feedbackElement.style.display = 'none';
    }
  }
}

/**
 * Exibir erro de pagamento
 * @param {string} message Mensagem principal
 * @param {string} detail Detalhes adicionais
 */
function showPaymentError(message, detail) {
  const processingElement = document.getElementById('pagamento-processando');
  const errorElement = document.getElementById('pagamento-erro');
  const errorMessageElement = document.getElementById('pagamento-erro-mensagem');
  const errorDetailElement = document.getElementById('erro-detalhe');
  
  if (processingElement) processingElement.style.display = 'none';
  if (errorElement) errorElement.style.display = 'block';
  if (errorMessageElement) errorMessageElement.textContent = message;
  if (errorDetailElement) errorDetailElement.textContent = detail;
  
  // Reativar botões
  const btnCartao = document.getElementById('btn-pagar-cartao');
  if (btnCartao) {
    btnCartao.disabled = false;
    btnCartao.innerHTML = `<i class="fas fa-credit-card me-2"></i>Pagar com Cartão`;
  }
  
  const btnPix = document.getElementById('btn-pagar-pix');
  if (btnPix) {
    btnPix.disabled = false;
  }
}

/**
 * Configurar manipuladores para os seletores de cartão de teste
 */
function setupTestCardHandlers() {
  debug.log('Configurando manipuladores para cartões de teste...');
  
  // Selecionar os elementos dos seletores de cartão
  const testeAprovados = document.getElementById('teste-aprovados');
  const testeReprovados = document.getElementById('teste-reprovados');
  
  if (testeAprovados) {
    testeAprovados.addEventListener('change', function() {
      handleTestCardSelection(this);
    });
  }
  
  if (testeReprovados) {
    testeReprovados.addEventListener('change', function() {
      handleTestCardSelection(this);
    });
  }
}

/**
 * Manipular a seleção de um cartão de teste
 * @param {HTMLSelectElement} select O elemento select que foi alterado
 */
function handleTestCardSelection(select) {
  debug.log('Cartão de teste selecionado:', select.id);
  
  const value = select.value;
  if (!value) return;
  
  // Extrair os dados do cartão selecionado
  const [cardNumber, brand, cvv, expiry] = value.split('|');
  
  // Preencher os campos do formulário
  const numeroCartao = document.getElementById('cartao-numero');
  const validadeCartao = document.getElementById('cartao-validade');
  const cvvCartao = document.getElementById('cartao-cvv');
  const nomeCartao = document.getElementById('cartao-nome');
  
  if (numeroCartao) {
    numeroCartao.value = cardNumber;
    // Disparar evento de input para atualizar a visualização
    triggerInputEvent(numeroCartao);
  }
  
  if (validadeCartao) {
    validadeCartao.value = expiry;
    triggerInputEvent(validadeCartao);
  }
  
  if (cvvCartao) {
    cvvCartao.value = cvv;
    triggerInputEvent(cvvCartao);
  }
  
  if (nomeCartao) {
    nomeCartao.value = 'CLIENTE TESTE';
    triggerInputEvent(nomeCartao);
  }
  
  // Limpar o outro select
  const outroSelect = select.id === 'teste-aprovados' ? 'teste-reprovados' : 'teste-aprovados';
  const outroSelectElement = document.getElementById(outroSelect);
  if (outroSelectElement) {
    outroSelectElement.value = '';
  }
  
  // Atualizar a visualização do cartão
  updateCardDisplay(cardNumber, 'CLIENTE TESTE', expiry, brand);
  
  debug.log('Dados do cartão de teste preenchidos com sucesso');
}

/**
 * Disparar evento de input para um elemento
 * @param {HTMLElement} element O elemento para disparar o evento
 */
function triggerInputEvent(element) {
  const event = new Event('input', {
    bubbles: true,
    cancelable: true,
  });
  element.dispatchEvent(event);
}

/**
 * Atualizar a visualização do cartão
 * @param {string} number Número do cartão
 * @param {string} name Nome no cartão
 * @param {string} expiry Data de validade
 * @param {string} brand Bandeira do cartão
 */
function updateCardDisplay(number, name, expiry, brand) {
  // Atualizar número do cartão
  const cardNumberDisplay = document.getElementById('cartao-numero-display');
  if (cardNumberDisplay) {
    cardNumberDisplay.textContent = number.replace(/(\d{4})/g, '$1 ').trim();
  }
  
  // Atualizar nome no cartão
  const cardNameDisplay = document.getElementById('card-name-display');
  if (cardNameDisplay) {
    cardNameDisplay.textContent = name;
  }
  
  // Atualizar data de validade
  const cardExpiryDisplay = document.getElementById('card-expiry-display');
  if (cardExpiryDisplay) {
    cardExpiryDisplay.textContent = expiry;
  }
  
  // Atualizar bandeira do cartão
  const cardBrandLogo = document.getElementById('card-brand-logo');
  const cardBrandPlaceholder = document.getElementById('card-brand-placeholder');
  
  if (cardBrandLogo && cardBrandPlaceholder) {
    let brandImage = '';
    
    // Mapear a bandeira para a imagem correspondente
    switch (brand.toLowerCase()) {
      case 'visa':
        brandImage = '/images/icons-pay/visa.svg';
        break;
      case 'mastercard':
        brandImage = '/images/icons-pay/mastercard.svg';
        break;
      case 'amex':
        brandImage = '/images/icons-pay/amex.svg';
        break;
      case 'elo':
        brandImage = '/images/icons-pay/elo.svg';
        break;
      case 'hiper':
        brandImage = '/images/icons-pay/hipercard.svg';
        break;
      case 'diners':
        brandImage = '/images/icons-pay/diners-club.svg';
        break;
      default:
        brandImage = '';
    }
    
    if (brandImage) {
      cardBrandLogo.src = brandImage;
      cardBrandLogo.style.display = 'block';
      cardBrandPlaceholder.style.display = 'none';
    } else {
      cardBrandLogo.style.display = 'none';
      cardBrandPlaceholder.style.display = 'block';
    }
  }
}

/**
 * Configurar o botão de fechar do modal de pagamento
 */
function setupModalCloseButton() {
  debug.log('Configurando botão de fechar do modal...');
  
  // Garantir que o botão de fechar do modal funcione
  const fecharButton = document.getElementById('fechar-pagamento-modal');
  if (fecharButton) {
    fecharButton.addEventListener('click', function() {
      const modal = document.getElementById('pagamentoModal');
      if (modal && window.bootstrap && bootstrap.Modal) {
        const bsModal = bootstrap.Modal.getInstance(modal);
        if (bsModal) {
          bsModal.hide();
        } else {
          // Fallback se não conseguir obter a instância do modal
          jQuery('#pagamentoModal').modal('hide');
        }
      } else {
        // Fallback se bootstrap não estiver disponível
        jQuery('#pagamentoModal').modal('hide');
      }
    });
  }
  
  // Adicionar manipuladores para os botões de erro e sucesso no modal
  const btnFecharErro = document.getElementById('btn-fechar-erro');
  if (btnFecharErro) {
    btnFecharErro.addEventListener('click', function() {
      closePaymentModal();
    });
  }
  
  const btnTentarNovamente = document.getElementById('btn-tentar-novamente');
  if (btnTentarNovamente) {
    btnTentarNovamente.addEventListener('click', function() {
      // Esconder erro e mostrar formulário
      const errorElement = document.getElementById('pagamento-erro');
      const formElement = document.getElementById('pagamento-cartao-form');
      
      if (errorElement) errorElement.style.display = 'none';
      if (formElement) formElement.style.display = 'block';
    });
  }
  
  const btnContinuarSucesso = document.getElementById('btn-continuar-sucesso');
  if (btnContinuarSucesso) {
    btnContinuarSucesso.addEventListener('click', function() {
      closePaymentModal();
    });
  }
}

/**
 * Fechar o modal de pagamento
 */
function closePaymentModal() {
  const modal = document.getElementById('pagamentoModal');
  if (modal && window.bootstrap && bootstrap.Modal) {
    const bsModal = bootstrap.Modal.getInstance(modal);
    if (bsModal) {
      bsModal.hide();
    } else {
      // Fallback se não conseguir obter a instância do modal
      jQuery('#pagamentoModal').modal('hide');
    }
  } else {
    // Fallback se bootstrap não estiver disponível
    jQuery('#pagamentoModal').modal('hide');
  }
}

// Exportar funções para uso global
window.paymentHandler = {
  setupCardFormHandler,
  showCardError,
  showPaymentError,
  verificarRotaPagamento,
  setupTestCardHandlers,
  handleTestCardSelection,
  closePaymentModal
}; 
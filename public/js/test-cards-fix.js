/**
 * Script para corrigir o problema com os cartões de teste no formulário de pagamento
 * Este script garante que os seletores de cartões de teste funcionem corretamente
 * mesmo se o arquivo payment-handler.js falhar.
 */



// Executar imediatamente e também quando o DOM estiver carregado
(function() {
  // Função para verificar se o documento já está carregado
  function onReady(callback) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', callback);
    } else {
      callback();
    }
  }

  // Inicializar o script
  onReady(function() {
    debug.log('Script de correção de cartões de teste iniciado');
    
    // Função para manipular a seleção de cartão de teste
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
        triggerEvent(numeroCartao, 'input');
      }
      
      if (validadeCartao) {
        validadeCartao.value = expiry;
        triggerEvent(validadeCartao, 'input');
      }
      
      if (cvvCartao) {
        cvvCartao.value = cvv;
      }
      
      if (nomeCartao) {
        nomeCartao.value = 'CLIENTE TESTE';
        triggerEvent(nomeCartao, 'input');
      }
      
      // Limpar o outro select
      const outroSelectId = select.id === 'teste-aprovados' ? 'teste-reprovados' : 'teste-aprovados';
      const outroSelect = document.getElementById(outroSelectId);
      if (outroSelect) {
        outroSelect.value = '';
      }
      
      // Atualizar visualização do cartão
      updateCardDisplay(cardNumber, 'CLIENTE TESTE', expiry);
      
      debug.log('Dados do cartão de teste preenchidos com sucesso');
    }
    
    // Função para disparar evento
    function triggerEvent(element, eventType) {
      if (!element) return;
      
      if (typeof jQuery !== 'undefined') {
        // Usar jQuery se disponível
        jQuery(element).trigger(eventType);
      } else {
        // Fallback para JavaScript puro
        const event = new Event(eventType, { bubbles: true });
        element.dispatchEvent(event);
      }
    }
    
    // Função para atualizar a visualização do cartão
    function updateCardDisplay(number, name, expiry) {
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
    }
    
    // Função para configurar os eventos dos seletores de cartão
    function setupCardSelectors() {
      debug.log('Configurando seletores de cartão de teste');
      
      // Obter os elementos
      const testeAprovados = document.getElementById('teste-aprovados');
      const testeReprovados = document.getElementById('teste-reprovados');
      
      // Adicionar eventos usando JavaScript puro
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
      
      // Configurar botão de fechar modal
      setupModalCloseButton();
      
      debug.log('Seletores de cartão de teste configurados');
    }
    
    // Função para configurar o botão de fechar do modal
    function setupModalCloseButton() {
      debug.log('Configurando botão de fechar do modal e eventos relacionados...');
      
      // Garantir que o botão de fechar do modal funcione
      document.querySelectorAll('[data-bs-dismiss="modal"]').forEach(button => {
        button.addEventListener('click', function() {
          closePaymentModal();
        });
      });
      
      // Monitorar fechamento do modal de pagamento para mostrar step10
      document.getElementById('pagamentoModal')?.addEventListener('hidden.bs.modal', function() {
        // Verificar se o pagamento foi realizado com sucesso E se a variável de continuação está definida
        // Isso garante que o modal não redirecionará automaticamente ao ser fechado pelo X
        if (window.pagamentoRealizado === true && window.continuarAposPagamento === true) {
          debug.log('Pagamento confirmado e botão Continuar clicado, exibindo tela de sucesso');
          
          const step9 = document.getElementById('step9');
          const step10 = document.getElementById('step10');
          
          if (step9 && step10) {
            step9.style.display = 'none';
            step10.style.display = 'block';
            
            // Ocultar a navegação entre fases
            document.querySelectorAll('.steps, .steps-progress').forEach(el => {
              el.style.display = 'none';
            });
            
            // Alterar o estilo do card para não ter sombra
            document.querySelectorAll('.card').forEach(el => {
              el.style.boxShadow = 'none';
            });
          }
          
          // Resetar flag após uso
          window.continuarAposPagamento = false;
        } else {
          debug.log('Modal fechado sem navegar para tela de sucesso');
        }
      });
      
      // Adicionar manipuladores para os botões de erro e sucesso no modal
      const fecharBtn = document.getElementById('fechar-pagamento-modal');
      const fecharErroBtn = document.getElementById('btn-fechar-erro');
      const continuarSucessoBtn = document.getElementById('btn-continuar-sucesso');
      
      // Configurar eventos para fechar o modal
      [fecharBtn, fecharErroBtn, continuarSucessoBtn].forEach(function(btn) {
        if (btn) {
          btn.addEventListener('click', function() {
            closePaymentModal();
          });
        }
      });
      
      // Configurar botão de tentar novamente
      const tentarNovamenteBtn = document.getElementById('btn-tentar-novamente');
      if (tentarNovamenteBtn) {
        tentarNovamenteBtn.addEventListener('click', function() {
          const errorElement = document.getElementById('pagamento-erro');
          const formElement = document.getElementById('pagamento-cartao-form');
          
          if (errorElement) errorElement.style.display = 'none';
          if (formElement) formElement.style.display = 'block';
        });
      }
    }
    
    // Função para fechar o modal de pagamento
    function closePaymentModal() {
      debug.log('Tentando fechar o modal de pagamento');
      
      const modal = document.getElementById('pagamentoModal');
      if (!modal) return;
      
      // Tentar fechar usando Bootstrap
      if (typeof bootstrap !== 'undefined' && bootstrap.Modal) {
        const bsModal = bootstrap.Modal.getInstance(modal);
        if (bsModal) {
          bsModal.hide();
          return;
        }
      }
      
      // Tentar fechar usando jQuery
      if (typeof jQuery !== 'undefined') {
        jQuery(modal).modal('hide');
        return;
      }
      
      // Fallback: adicionar classe hidden e remover classe show
      modal.classList.remove('show');
      modal.style.display = 'none';
      
      // Remover backdrop manualmente
      const backdrop = document.querySelector('.modal-backdrop');
      if (backdrop) {
        backdrop.remove();
      }
      
      // Permitir rolagem no body
      document.body.classList.remove('modal-open');
      document.body.style.overflow = '';
      document.body.style.paddingRight = '';
    }
    
    // Configurar monitoramento do modal
    function setupModalMonitoring() {
      const pagamentoModal = document.getElementById('pagamentoModal');
      if (!pagamentoModal) return;
      
      // Usar MutationObserver para detectar quando o modal fica visível
      const observer = new MutationObserver(function(mutations) {
        mutations.forEach(function(mutation) {
          if (mutation.type === 'attributes' && 
              mutation.attributeName === 'class' && 
              pagamentoModal.classList.contains('show')) {
            debug.log('Modal de pagamento exibido, configurando eventos');
            setupCardSelectors();
          }
        });
      });
      
      // Iniciar observação
      observer.observe(pagamentoModal, { attributes: true });
      
      // Monitorar também com eventos do Bootstrap se disponível
      if (typeof jQuery !== 'undefined') {
        jQuery(pagamentoModal).on('shown.bs.modal', function() {
          debug.log('Evento shown.bs.modal disparado, configurando eventos');
          setupCardSelectors();
        });
      }
    }
    
    // Configurar o script
    setupCardSelectors();
    setupModalMonitoring();
    
    // Expor funções para uso global
    window.testCardsFix = {
      handleTestCardSelection: handleTestCardSelection,
      setupCardSelectors: setupCardSelectors,
      closePaymentModal: closePaymentModal
    };
    
    debug.log('Script de correção de cartões de teste inicializado com sucesso');
  });
})(); 
/**
 * Script para corrigir problemas com processamento de pagamento com cartão
 */



// Verificar se o documento já foi carregado
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initPaymentFix);
} else {
  initPaymentFix();
}

function initPaymentFix() {
  debug.log('Inicializando correções para processamento de pagamento...');
  
  // Verificar se todos os scripts necessários estão carregados
  verificarScriptsCarregados();
  
  // Verificar se as rotas estão disponíveis no servidor
  verificarRotasPagamento();
  
  // Configurar handlers para os botões de erro
  configurarBotoesErro();
}

/**
 * Verificar se todos os scripts necessários estão carregados
 */
async function verificarScriptsCarregados() {
  debug.log('Verificando se todos os scripts necessários estão carregados...');
  
  const verificacoes = [
    { nome: 'jQuery', verificacao: () => typeof jQuery !== 'undefined' },
    { nome: 'Bootstrap', verificacao: () => typeof bootstrap !== 'undefined' },
    { nome: 'PagSeguro SDK', verificacao: () => typeof window.PagSeguro !== 'undefined' && typeof window.PagSeguro.encryptCard === 'function' },
    { nome: 'SweetAlert2', verificacao: () => typeof Swal !== 'undefined' }
  ];
  
  const resultados = {};
  let todosCarregados = true;
  
  for (const item of verificacoes) {
    const estaCarregado = item.verificacao();
    resultados[item.nome] = estaCarregado;
    if (!estaCarregado) {
      todosCarregados = false;
      debug.error(`Biblioteca ${item.nome} não está carregada`);
      
      // Tentar carregar as bibliotecas faltantes
      try {
        if (item.nome === 'jQuery' && !window.jQuery) {
          await carregarScript('https://code.jquery.com/jquery-3.6.0.min.js');
          resultados[item.nome] = true;
        } 
        else if (item.nome === 'Bootstrap' && !window.bootstrap) {
          await carregarScript('https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/js/bootstrap.bundle.min.js');
          resultados[item.nome] = true;
        }
        else if (item.nome === 'SweetAlert2' && !window.Swal) {
          await carregarScript('https://cdn.jsdelivr.net/npm/sweetalert2@11.7.32/dist/sweetalert2.all.min.js');
          resultados[item.nome] = true;
        }
      } catch (error) {
        debug.error(`Erro ao carregar ${item.nome}:`, error);
      }
    }
  }
  
  debug.log('Resultado da verificação de scripts:', resultados);
  
  // Verificar novamente após tentativas de carregamento
  todosCarregados = Object.values(resultados).every(val => val === true);
  
  // Se PagBank Encryption não estiver carregado, tentar inicializar
  if (!window.pagBankEncryption || typeof window.pagBankEncryption.encrypt !== 'function') {
    debug.log('PagBank Encryption não encontrado, tentando inicializar...');
    
    try {
      // Verificar se o SDK está carregado
      if (typeof window.PagSeguro !== 'undefined' && typeof window.PagSeguro.encryptCard === 'function') {
        debug.log('SDK PagBank encontrado, criando instância de pagBankEncryption');
        
        // Criar a classe se ela não existir
        if (!window.pagBankEncryption) {
          window.pagBankEncryption = {
            publicKey: null,
            sdkLoaded: true,
            
            setPublicKey: function(key) {
              this.publicKey = key;
              debug.log('Chave pública configurada manualmente');
              return true;
            },
            
            encrypt: async function(cardData) {
              debug.log('Chamando método encrypt manual');
              try {
                if (!this.publicKey) {
                  throw new Error('Chave pública não configurada');
                }
                
                // Usar o SDK do PagBank para criptografar
                const encryptedData = window.PagSeguro.encryptCard({
                  publicKey: this.publicKey,
                  holder: cardData.holder,
                  number: cardData.number,
                  expMonth: cardData.expMonth,
                  expYear: cardData.expYear,
                  securityCode: cardData.securityCode
                });
                
                if (encryptedData.hasErrors) {
                  const errors = encryptedData.errors.map(e => e.code).join(', ');
                  throw new Error(`Erro na criptografia: ${errors}`);
                }
                
                return encryptedData.encryptedCard;
              } catch (error) {
                debug.error('Erro na criptografia manual:', error);
                throw error;
              }
            }
          };
          
          // Buscar a chave pública
          fetch('/pagbank/public-key')
            .then(response => response.json())
            .then(data => {
              if (data.success && data.public_key) {
                window.pagBankEncryption.setPublicKey(data.public_key);
              }
            })
            .catch(error => debug.error('Erro ao buscar chave pública:', error));
        }
      } else {
        debug.error('SDK PagBank não encontrado, não é possível criar pagBankEncryption');
        return false;
      }
    } catch (error) {
      debug.error('Erro ao inicializar pagBankEncryption:', error);
      return false;
    }
  }
  
  return todosCarregados;
}

/**
 * Verificar se as rotas de pagamento estão disponíveis
 */
async function verificarRotasPagamento() {
  debug.log('Verificando a existência das rotas de pagamento...');
  
  try {
    // Verificar se a rota de cartão existe
    const responseCartao = await fetch('/processar-pagamento-cartao', {
      method: 'OPTIONS',
      headers: {
        'Accept': 'application/json'
      }
    });
    
    // Verificar se a rota de PIX existe
    const responsePix = await fetch('/processar-pagamento-pix', {
      method: 'OPTIONS',
      headers: {
        'Accept': 'application/json'
      }
    });
    
    debug.log('Resultado da verificação de rotas:', {
      cartao: {
        status: responseCartao.status,
        ok: responseCartao.ok
      },
      pix: {
        status: responsePix.status,
        ok: responsePix.ok
      }
    });
    
    // Se alguma rota não existe (resposta 404), exibir aviso no console
    if (responseCartao.status === 404) {
      debug.warn('Rota de processamento de pagamento com cartão não encontrada');
    }
    
    if (responsePix.status === 404) {
      debug.warn('Rota de processamento de pagamento com PIX não encontrada');
    }
    
    return {
      cartao: responseCartao.status !== 404,
      pix: responsePix.status !== 404
    };
  } catch (error) {
    debug.error('Erro ao verificar rotas de pagamento:', error);
    return {
      cartao: false,
      pix: false
    };
  }
}

/**
 * Configurar handlers para os botões de erro
 */
function configurarBotoesErro() {
  // Botão "Tentar Novamente" no modal de erro
  document.getElementById('btn-tentar-novamente')?.addEventListener('click', function() {
    debug.log('Botão Tentar Novamente clicado');
    
    // Esconder a tela de erro
    document.getElementById('pagamento-erro').style.display = 'none';
    
    // Mostrar o formulário de cartão novamente
    document.getElementById('pagamento-cartao-form').style.display = 'block';
    
    // Restaurar os botões
    const btnCartao = document.getElementById('btn-pagar-cartao');
    if (btnCartao) {
      btnCartao.disabled = false;
      btnCartao.innerHTML = `<i class="fas fa-credit-card me-2"></i>Pagar com Cartão`;
    }
    
    const btnPix = document.getElementById('btn-pagar-pix');
    if (btnPix) {
      btnPix.disabled = false;
    }
  });
  
  // Botão "Fechar" no modal de erro
  document.getElementById('btn-fechar-erro')?.addEventListener('click', function() {
    debug.log('Botão Fechar Erro clicado');
    
    // Fechar o modal
    const modal = document.getElementById('pagamentoModal');
    if (modal && window.bootstrap && bootstrap.Modal) {
      const bsModal = bootstrap.Modal.getInstance(modal);
      if (bsModal) {
        bsModal.hide();
      }
    } else {
      // Fallback se bootstrap não estiver disponível
      modal.style.display = 'none';
    }
    
    // Restaurar os botões
    const btnCartao = document.getElementById('btn-pagar-cartao');
    if (btnCartao) {
      btnCartao.disabled = false;
      btnCartao.innerHTML = `<i class="fas fa-credit-card me-2"></i>Pagar com Cartão`;
    }
    
    const btnPix = document.getElementById('btn-pagar-pix');
    if (btnPix) {
      btnPix.disabled = false;
    }
  });
}

/**
 * Função para carregar um script
 */
function carregarScript(url) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = url;
    script.onload = resolve;
    script.onerror = reject;
    document.head.appendChild(script);
    
    // Timeout após 5 segundos
    setTimeout(() => reject(new Error(`Timeout ao carregar script: ${url}`)), 5000);
  });
}

// Exportar funções para uso global
window.paymentFix = {
  verificarScriptsCarregados,
  verificarRotasPagamento,
  configurarBotoesErro,
  carregarScript
}; 
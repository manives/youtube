/**
 * Exemplos de uso do Debug Manager - Compositor Top
 * 
 * Este arquivo demonstra como usar o sistema de debug inteligente
 * que só funciona em ambiente local.
 */

// ✅ COMO USAR O SISTEMA DE DEBUG

// 1. Log normal (só aparece em local)
debug.log('Sistema iniciado com sucesso');
debug.log('Dados do usuário:', { nome: 'João', idade: 30 });

// 2. Informações importantes (só aparece em local)
debug.info('Configuração carregada');
debug.info('API conectada com sucesso');

// 3. Avisos (só aparece em local)
debug.warn('Cache pode estar desatualizado');
debug.warn('Versão do navegador antiga detectada');

// 4. Erros (SEMPRE aparecem - importante!)
debug.error('Falha na conexão com API');
debug.error('Erro de validação:', new Error('Campo obrigatório'));

// 5. Agrupamento de logs (só aparece em local)
debug.group('Processamento de Pagamento');
debug.log('Validando dados do cartão...');
debug.log('Conectando com PagBank...');
debug.log('Processando transação...');
debug.groupEnd();

// 6. Medição de tempo (só aparece em local)
debug.time('Carregamento da página');
// ... código que queremos medir ...
setTimeout(() => {
    if (window.debug) {
        debug.timeEnd('Carregamento da página');
    }
}, 1000);

// 7. Verificar status do sistema
debug.status(); // Mostra tabela com informações

// ✅ EXEMPLOS PRÁTICOS DE SUBSTITUIÇÃO

// ❌ ANTES (sempre aparece):
// if (window.debug && window.debug.log) { window.debug.log('[DEBUG] Payment Config recebido:', config);
    }
// if (window.debug && window.debug.log) { window.debug.log('[DEBUG] PIX enabled:', pixEnabled);

// ✅ DEPOIS (só aparece em local):
debug.log('Payment Config recebido:', config);
debug.log('PIX enabled:', pixEnabled);

// ❌ ANTES (sempre aparece):
// if (window.debug && window.debug.log) { window.debug.log('[DEBUG] Valores para cálculo:', valores);

// ✅ DEPOIS (só aparece em local):
debug.group('Cálculo de Valores');
debug.log('Valor dos produtos:', valores.valorProdutos);
debug.log('Valor do desconto:', valores.valorDesconto);
debug.log('Total calculado:', valores.total);
debug.groupEnd();

// ✅ EXEMPLO DE FUNÇÃO COM DEBUG INTELIGENTE

function processarPagamento(dados) {
    if (window.debug) {
        debug.log('Iniciando processamento de pagamento');
    }
    if (window.debug) {
        debug.log('Dados recebidos:', dados);
    }
    
    try {
        // Lógica do pagamento...
        if (window.debug) {
            debug.info('Pagamento processado com sucesso');
        }
        return { success: true };
    } catch (error) {
        if (window.debug) {
            debug.error('Erro ao processar pagamento:', error);
        }
        return { success: false, error: error.message };
    }
}

// ✅ EXEMPLO DE MONITORAMENTO DE EVENTOS

function setupEventListeners() {
    if (window.debug) {
        debug.log('Configurando event listeners...');
    }
    
    document.addEventListener('click', function(e) {
        if (window.debug) {
            debug.log('Click detectado em:', e.target);
        }
    });
    
    window.addEventListener('load', function() {
        if (window.debug) {
            debug.info('Página totalmente carregada');
        }
    });
    
    if (window.debug) {
        debug.info('Event listeners configurados com sucesso');
    }
}

// ✅ FORÇAR DEBUG EM PRODUÇÃO (para testes)
// Descomente a linha abaixo para habilitar debug temporariamente
// debug.enableDebug();

// Para desabilitar novamente:
// debug.disableDebug();

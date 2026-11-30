// Função para testar pagamento
async function testPayment() {
    try {
        // Dados de teste do cartão
        const testData = {
            card_number: '4111111111111111',
            card_expiry: '12/2030',
            card_cvv: '123',
            card_holder: 'CLIENTE TESTE',
            customer_name: 'Cliente de Teste',
            customer_email: 'teste@teste.com',
            customer_cpf: '12345678909',
            customer_phone: '71999999999',
            amount: '10.00'
        };

        if (window.debug) {
        if (window.debug) {
            debug.log('Iniciando teste de pagamento...');
        }
        // Aguardar a configuração da chave pública
        let attempts = 0;
        while (!window.pagBankEncryption && attempts < 10) {
            if (window.debug) {
        if (window.debug) {
            debug.log('Aguardando configuração do PagBank...');
        }
            await new Promise(resolve => setTimeout(resolve, 1000));
            attempts++;
        }

        if (!window.pagBankEncryption) {
            throw new Error('PagBank não foi inicializado corretamente');
        }

        if (window.debug) {
        if (window.debug) {
            debug.log('PagBank configurado, iniciando processamento...');
        }
        }

        // Processar pagamento usando a função do payment-helper.js
        const result = await window.processCardPayment(testData);
        
        if (window.debug) {
        if (window.debug) {
            debug.log('Resultado do pagamento:', result);
        }
        }
        
        if (result.success) {
            if (window.debug) {
        if (window.debug) {
            debug.log('Pagamento processado com sucesso!');
        if (window.debug) {
            debug.log('Order ID:', result.order_id);
        }
                if (window.debug) {
            debug.log('Status:', result.status);
        }
            }
        } else {
            if (window.debug) {
        if (window.debug) {
            debug.error('Erro no processamento:', result.message);
        }
            }
        }
        
        return result;
    } catch (error) {
        if (window.debug) {
        if (window.debug) {
            debug.error('Erro no teste:', error);
        }
        }
        throw error;
    }
}

// Adicionar função ao objeto window para acesso global
window.testPayment = testPayment;

// Executar teste automaticamente após 2 segundos
setTimeout(() => {
    if (window.debug) {
        if (window.debug) {
            debug.log('Iniciando teste automático...');
        }
    }
    testPayment().catch(console.error);
, 2000); 
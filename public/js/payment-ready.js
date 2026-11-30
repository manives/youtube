/**
 * Payment Ready Script
 * - Configuração de chave pública
 * - Máscaras de campos
 * - Validação de formulário
 * - Funções utilitárias
 */

// Verificar se debug está disponível
if (typeof window.debug === 'undefined') {
    console.warn('[PAYMENT READY] Sistema de debug não disponível');
} else {
    if (window.debug) {
debug.log('Carregando Payment Ready...');
    }
}

// =======================
// Configuração da chave pública
// =======================
let publicKeyConfigured = false;
let maxAttempts = 20;
let currentAttempt = 0;

const checkPublicKey = async () => {
    while (!publicKeyConfigured && currentAttempt < maxAttempts) {
        currentAttempt++;

        if (window.debug) {
            if (window.debug) {
        debug.log(`Tentativa ${currentAttempt}/${maxAttempts} de verificar configuração da chave pública...`);
            }
        }

        try {
            // Se chave já estiver configurada
            if (window.pagBankEncryption && window.pagBankEncryption.publicKey) {
                if (window.debug) {
                    if (window.debug) {
                debug.log('Chave pública já configurada:', window.pagBankEncryption.publicKey.substring(0, 10) + '...');
                    }
                }
                publicKeyConfigured = true;
                break;
            }

            // Buscar chave pública do servidor
            const response = await fetch('/pagbank/public-key');
            if (response.ok) {
                const data = await response.json();
                if (data.success && data.public_key && window.pagBankEncryption) {
                    window.pagBankEncryption.setPublicKey(data.public_key);
                    if (window.debug) {
                        if (window.debug) {
                    debug.log('Chave pública configurada do servidor:', data.public_key.substring(0, 10) + '...');
                        }
                    }
                    publicKeyConfigured = true;
                    break;
                }
            }
        } catch (error) {
            if (window.debug) {
                if (window.debug) {
            debug.error('Erro ao verificar chave pública:', error);
                }
            }
        }

        // Aguardar 1s antes de nova tentativa
        await new Promise(resolve => setTimeout(resolve, 1000));
    }

    if (!publicKeyConfigured && window.debug) {
        if (window.debug) {
        debug.error('Não foi possível confirmar a configuração da chave pública após várias tentativas');
        }
    }
};

// Iniciar verificação da chave pública
checkPublicKey();

// =======================
// SOLUÇÃO DEFINITIVA: Inputmask (substituindo jQuery Mask completamente)
// =======================
function aplicarMascaraDefinitiva(selector, mask, options = {}) {
    const campo = $(selector);
    if (campo.length === 0) return;
    
    // Verificar se Inputmask está disponível
    if (typeof Inputmask === 'undefined') {
        console.error('Inputmask não disponível! Adicione o script antes de usar este arquivo.');
        return;
    }
    
    // Configurações otimizadas do Inputmask
    const configInputmask = {
        mask: mask,
        placeholder: options.placeholder || '',
        clearMaskOnLostFocus: false,
        clearIncomplete: false,
        showMaskOnHover: false,
        showMaskOnFocus: false,
        autoUnmask: false,
        removeMaskOnSubmit: false,
        // Callbacks para controle preciso
        onBeforePaste: function(pastedValue, opts) {
            // Limpar apenas caracteres não numéricos
            return pastedValue.replace(/\D/g, '');
        },
        onBeforeMask: function(value, opts) {
            // Limpar valor antes de aplicar máscara
            return value.replace(/\D/g, '');
        },
        onKeyDown: function(event, buffer, caretPos, opts) {
            // Permitir todas as teclas de navegação
            return true;
        },
        onKeyPress: function(event, buffer, caretPos, opts) {
            // Validar entrada apenas para campos numéricos
            if (mask.includes('9')) {
                const char = String.fromCharCode(event.which);
                if (!/\d/.test(char)) {
                    event.preventDefault();
                    return false;
                }
            }
            return true;
        },
        onComplete: function(value, opts) {
            // Callback quando máscara está completa
            if (window.debug && window.debug.log) {
                window.debug.log(`Máscara completa para ${selector}: ${value}`);
            }
        },
        onIncomplete: function(value, opts) {
            // Callback quando máscara está incompleta
            if (window.debug && window.debug.log) {
                window.debug.log(`Máscara incompleta para ${selector}: ${value}`);
            }
        }
    };
    
    // Mesclar configurações personalizadas
    const configFinal = { ...configInputmask, ...options };
    
    // Aplicar Inputmask
    const inputmask = Inputmask(configFinal);
    inputmask.mask(campo[0]);
    
    // Armazenar instância para referência futura
    campo.data('inputmask', inputmask);
    
    if (window.debug && window.debug.log) {
        window.debug.log(`Inputmask aplicado em ${selector} com máscara ${mask}`);
    }
}

// =======================
// Aplicar máscaras nos campos (SOLUÇÃO DEFINITIVA)
// =======================
$(document).ready(function() {
    // Aguardar Inputmask e DOM estarem prontos
    function aguardarInputmaskEDOM() {
        if (typeof Inputmask !== 'undefined' && document.getElementById('cartao-numero')) {
            // Limpar qualquer máscara existente primeiro
            ['cartao-numero', 'cartao-validade', 'cartao-cvv', 'telefone'].forEach(id => {
                const elemento = document.getElementById(id);
                if (elemento && elemento.inputmask) {
                    elemento.inputmask.remove();
                }
            });
            
            if (window.debug && window.debug.log) {
                window.debug.log('Máscaras anteriores removidas, aplicando novas...');
            }
            
            // O CPF já é tratado de forma superior no pagamento-B.js com jQuery Mask
            // Aplicar máscaras apenas para telefone aqui

            
            aplicarMascaraDefinitiva('#telefone', '(99) 99999-9999', {
                placeholder: '(00) 00000-0000'
            });
            
            if (window.debug && window.debug.log) {
                window.debug.log('Todas as máscaras aplicadas com Inputmask (conflitos resolvidos)');
            }
        } else {
            // Tentar novamente em 100ms
            setTimeout(aguardarInputmaskEDOM, 100);
        }
    }
    
    // Aguardar um pouco para garantir que outros scripts terminaram
    setTimeout(aguardarInputmaskEDOM, 200);
});

// =======================
// Validação do formulário
// =======================
function validarFormulario() {
    const campos = {
        'cartao-numero': 'Número do cartão',
        'cartao-validade': 'Data de validade',
        'cartao-cvv': 'Código de segurança',
        'cartao-nome': 'Nome no cartão',
        'nome_completo': 'Nome completo'
    };

    const camposFaltantes = [];

    for (const [id, label] of Object.entries(campos)) {
        const valor = $(`#${id}`).val();
        if (!valor || valor.trim() === '') {
            camposFaltantes.push(label);
        }
    }

    if (camposFaltantes.length > 0) {
        throw new Error(`Campos obrigatórios não preenchidos: ${camposFaltantes.join(', ')}`);
    }

    return true;
}

// =======================
// Submissão do formulário (DESABILITADA para evitar duplicidade)
// =======================
/*
let isProcessing = false;

$('#pagamento-cartao-form').on('submit', async function(e) {
    e.preventDefault();
    if (window.debug) debug.log('Formulário submetido');

    if (isProcessing) {
        if (window.debug) debug.log('Processamento já em andamento, ignorando este submit');
        return false;
    }

    isProcessing = true;
    if (window.debug) debug.log('Iniciando processamento único');

    try {
        // Coleta de dados
        const formData = {
            cardNumber: $('#cartao-numero').val(),
            cardExpiry: $('#cartao-validade').val(),
            cardCvv: $('#cartao-cvv').val(),
            cardHolder: $('#cartao-nome').val(),
            customerName: $('#nome_completo').val() || $('#artista_nome_completo').val(),
            customerEmail: $('#email').val(),
            customerCpf: $('#cpf').val(),
            customerPhone: $('#telefone').val()
            };

        if (window.debug) {
            if (window.debug) {
        debug.log('Dados do formulário:', {
            }
            ...formData,
            cardNumber: formData.cardNumber ? 'XXXX' + formData.cardNumber.slice(-4) : null,
            cardCvv: formData.cardCvv ? '***' : null
            });
        }

        // Preparar dados para processamento
        const cardData = {
            card_number: formData.cardNumber.replace(/\D/g, ''),
            card_expiry: formData.cardExpiry,
            card_cvv: formData.cardCvv,
            card_holder: formData.cardHolder,
            customer_name: formData.customerName || formData.cardHolder || 'Cliente Teste',
            customer_email: formData.customerEmail || 'cliente@teste.com',
            customer_cpf: formData.customerCpf || '12345678909',
            customer_phone: formData.customerPhone || '71999999999',
            amount: '10.00'
        };

        // Processamento do pagamento
            const result = await window.processCardPayment(cardData);

            if (result.success) {
            if (window.debug) debug.log('Pagamento processado com sucesso:', result);
            // Atualizar interface...
            } else {
                throw new Error(result.message || 'Erro ao processar pagamento');
        }
        } catch (error) {
        if (window.debug) debug.error('Erro no processamento:', error);
            Swal.fire({
                icon: 'error',
                title: 'Erro no pagamento',
            text: error.message || 'Ocorreu um erro ao processar o pagamento'
            });
    } finally {
        isProcessing = false;
        if (window.debug) debug.log('Processamento finalizado, liberando flag');
    }
});
*/

// =======================
// Função utilitária: preencher dados de teste
// =======================
window.preencherDadosTeste = function() {
    $('#cartao-numero').val('4111 1111 1111 1111').trigger('input');
    $('#cartao-validade').val('12/30').trigger('input');
    $('#cartao-cvv').val('123').trigger('input');
        $('#cartao-nome').val('CLIENTE TESTE').trigger('input');
    $('#nome_completo').val('Cliente de Teste').trigger('input');
    $('#email').val('teste@teste.com').trigger('input');
    $('#cpf').val('991.798.330-98').trigger('input');
    $('#telefone').val('(71) 99999-9999').trigger('input');

    if (window.debug) debug.log('Dados do cartão de teste preenchidos');
};

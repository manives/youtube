/**
 * Compositor Top Payment Helper
 * Utilitário para teste e depuração de pagamentos
 */

(function () {
    if (window.debug) {
        if (window.debug) {
            debug.log('Compositor Top Payment Helper carregado');
        }
    }

    // Função para verificar configurações
    window.checkPagBankConfig = function () {
        if (window.debug) {
            if (window.debug) {
                debug.log('Verificando configurações do PagBank:');
            }
            if (window.debug) {
                debug.log('- Modo Sandbox:', typeof pagBankSandbox === 'boolean' ? pagBankSandbox : (pagBankSandbox === 'true'));
            }
            if (window.debug) {
                debug.log('- URL API:', pagBankUrl);
            }
            if (window.debug) {
                debug.log('- Token configurado:', pagBankToken ? 'Sim' : 'Não');
            }
        }

        // Verificar variáveis de ambiente
        if (typeof env !== 'undefined' && env) {
            if (window.debug) {
                if (window.debug) {
                    debug.log('- ENV Values:', env);
                }
            }
        }

        return {
            sandbox: typeof pagBankSandbox === 'boolean' ? pagBankSandbox : (pagBankSandbox === 'true'),
            url: pagBankUrl,
            token: pagBankToken ? 'Configurado' : 'Não configurado'
        };
    };

    // Função para processar pagamento com cartão
    window.processCardPayment = async function (cardData) {
        try {
            if (window.debug) {
                if (window.debug) {
                    debug.log('Iniciando processamento do pagamento...');
                }
            }

            // Validar dados obrigatórios
            const requiredFields = [
                'card_number',
                'card_expiry',
                'card_cvv',
                'card_holder',
                'customer_name',
                'customer_email',
                'customer_cpf',
                'customer_phone'
            ];

            const missingFields = requiredFields.filter(field => !cardData[field]);
            if (missingFields.length > 0) {
                throw new Error(`Campos obrigatórios faltando: ${missingFields.join(', ')}`);
            }

            // Limpar e formatar dados
            const cleanData = {
                card_number: cardData.card_number.replace(/\D/g, ''),
                card_expiry: cardData.card_expiry.trim(),
                card_cvv: cardData.card_cvv.replace(/\D/g, ''),
                card_holder: cardData.card_holder.trim().toUpperCase(),
                customer_name: cardData.customer_name.trim(),
                customer_email: cardData.customer_email.trim().toLowerCase(),
                customer_cpf: cardData.customer_cpf.replace(/\D/g, ''),
                customer_phone: cardData.customer_phone.replace(/\D/g, '')
            };

            // Validações específicas
            if (cleanData.card_number.length < 13 || cleanData.card_number.length > 19) {
                throw new Error('Número do cartão inválido');
            }

            if (cleanData.card_cvv.length < 3 || cleanData.card_cvv.length > 4) {
                throw new Error('CVV inválido');
            }

            if (cleanData.customer_cpf.length !== 11) {
                throw new Error('CPF inválido');
            }

            if (cleanData.customer_phone.length < 10) {
                throw new Error('Telefone inválido');
            }

            if (!cleanData.customer_email.includes('@')) {
                throw new Error('E-mail inválido');
            }

            // Validar data de expiração
            const [month, year] = cleanData.card_expiry.split('/').map(part => part.trim());
            const currentDate = new Date();
            const currentYear = currentDate.getFullYear();
            const currentMonth = currentDate.getMonth() + 1;
            const expYear = year.length === 2 ? 2000 + parseInt(year) : parseInt(year);
            const expMonth = parseInt(month);

            if (expYear < currentYear || (expYear === currentYear && expMonth < currentMonth)) {
                throw new Error('Cartão vencido');
            }

            if (window.debug) {
                if (window.debug) {
                    debug.log('Dados validados, iniciando criptografia...');
                }
            }

            // Criptografar dados do cartão
            const encryptedCard = await window.pagBankEncryption.encryptCard({
                number: cleanData.card_number,
                expiry: cleanData.card_expiry,
                cvv: cleanData.card_cvv,
                holder: cleanData.card_holder
            });

            if (window.debug) {
                if (window.debug) {
                    debug.log('Cartão criptografado, enviando para processamento...');
                }
            }

            // Preparar dados para a requisição
            const paymentData = {
                pagamento: {
                    payment_type: 'credit_card',
                    encrypted_card: encryptedCard,
                    customer_name: cleanData.customer_name,
                    customer_email: cleanData.customer_email,
                    customer_cpf: cleanData.customer_cpf,
                    customer_phone: cleanData.customer_phone,
                    card_holder: cleanData.card_holder,
                    amount: window.valorOriginalTaxa || cardData.amount || 0,
                    cupom_id: window.cupomAplicadoInfo ? window.cupomAplicadoInfo.id : null,
                    seller: {
                        soft_descriptor: "compositor.top"
                    },
                    soft_descriptor: "compositor.top"
                }
            };

            if (window.debug) {
                debug.log('Dados do pagamento:', {
                    ...paymentData,
                    pagamento: {
                        ...paymentData.pagamento,
                        encrypted_card: '***ENCRYPTED***'
                    }
                });
            }

            // Enviar requisição para o backend
            const response = await fetch('/processar-pagamento-cartao', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').content
                },
                body: JSON.stringify(paymentData)
            });

            if (!response.ok) {
                const errorData = await response.json();
                if (window.debug) {
                    if (window.debug) {
                        debug.error('Erro na resposta do servidor:', errorData);
                    }
                }

                if (errorData.errors) {
                    const errorMessages = Object.values(errorData.errors).flat();
                    throw new Error(errorMessages.join('\n'));
                }

                throw new Error(errorData.message || 'Erro no processamento do pagamento');
            }

            const result = await response.json();
            if (window.debug) {
                if (window.debug) {
                    debug.log('Pagamento processado com sucesso:', result);
                }
            }

            if (result.order_id) {
                window.currentOrderId = result.order_id;
                if (window.debug) {
                    if (window.debug) {
                        debug.log('Order ID armazenado globalmente:', window.currentOrderId);
                    }
                }
            }

            return result;
        } catch (error) {
            if (window.debug) {
                if (window.debug) {
                    debug.error('Erro no processamento do cartão:', error);
                }
            }
            throw error;
        }
    };

    // Função para testar requisição cartão de crédito
    window.testCardRequest = async function () {
        try {
            if (window.debug) {
                if (window.debug) {
                    debug.log('Testando comunicação com PagBank (Cartão de Crédito)...');
                }
            }

            const testData = {
                card_number: '4539620659922097',
                card_expiry: '12/30',
                card_cvv: '123',
                card_holder: 'CLIENTE TESTE',
                customer_name: 'Cliente Teste',
                customer_email: 'teste@compositortop.com.br',
                customer_cpf: '12345678909',
                customer_phone: '71999999999'
            };

            const response = await window.processCardPayment(testData);
            alert('Teste de cartão realizado com sucesso! Verifique o console para detalhes.');
            return response;
        } catch (error) {
            if (window.debug) {
                if (window.debug) {
                    debug.error('Erro no teste de cartão:', error);
                }
            }
            alert('Erro no teste de cartão! Verifique o console para detalhes.');
            throw error;
        }
    };

    // Função para testar requisição PIX
    window.testPixRequest = function () {
        if (window.debug) {
            if (window.debug) {
                debug.log('Testando comunicação com PagBank (PIX)...');
            }
        }

        const csrfToken = $('meta[name="csrf-token"]').attr('content');
        if (!csrfToken) {
            if (window.debug) {
                if (window.debug) {
                    debug.error('CSRF Token não encontrado. Adicione a meta tag csrf-token.');
                }
            }
            return false;
        }

        const testData = {
            _token: csrfToken,
            pagamento: {
                reference_id: 'TEST-PIX-' + Math.floor(Math.random() * 1000000),
                customer_name: 'Cliente Teste',
                customer_email: 'teste@compositortop.com.br',
                customer_cpf: '12345678909',
                customer_phone: '71999999999'
            }
        };

        $.ajax({
            url: '/processar-pagamento-pix',
            type: 'POST',
            data: testData,
            success: function (response) {
                if (window.debug) {
                    if (window.debug) {
                        debug.log('Resposta de teste (PIX):', response);
                    }
                }
                alert('Teste de PIX realizado com sucesso! Verifique o console para detalhes.');
                if (response.qr_code_image) {
                    const img = document.createElement('img');
                    img.src = response.qr_code_image;
                    img.style.maxWidth = '200px';
                    document.body.appendChild(img);
                }
                return response;
            },
            error: function (xhr, status, error) {
                if (window.debug) {
                    if (window.debug) {
                        debug.error('Erro no teste de PIX:', error);
                    }
                    if (window.debug) {
                        debug.error('Resposta:', xhr.responseText);
                    }
                }
                alert('Erro no teste de PIX! Verifique o console para detalhes.');
                return false;
            }
        });
    };

    // Exibir funções disponíveis para teste
    if (window.debug) {
        if (window.debug) {
            debug.log('Funções disponíveis para teste:');
        }
        if (window.debug) {
            debug.log('- checkPagBankConfig() - Verificar configurações do PagBank');
        }
        if (window.debug) {
            debug.log('- processCardPayment() - Processar pagamento com cartão');
        }
        if (window.debug) {
            debug.log('- testCardRequest() - Testar comunicação com cartão');
        }
        if (window.debug) {
            debug.log('- testPixRequest() - Testar comunicação com PIX');
        }
    }
})();

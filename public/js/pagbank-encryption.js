// PagBank Encryption Helper
class PagBankEncryption {
    constructor() {
        this.sdkLoaded = false;
        this.publicKey = null;
    }

    async initSDK() {
        try {
            if (window.debug) {
                if (window.debug) {
                    debug.log('Iniciando carregamento do SDK PagBank...');
                }
            }

            // Aguardar o SDK estar disponível
            let attempts = 0;
            const maxAttempts = 20;
            
            while ((!window.PagSeguro || typeof window.PagSeguro.encryptCard !== 'function') && attempts < maxAttempts) {
                await new Promise(resolve => setTimeout(resolve, 500));
                attempts++;
                if (window.debug) {
                    if (window.debug) {
                        debug.log(`Aguardando SDK PagBank (tentativa ${attempts}/${maxAttempts})...`);
                    }
                }
            }

            if (!window.PagSeguro || typeof window.PagSeguro.encryptCard !== 'function') {
                throw new Error('SDK do PagBank não encontrado após várias tentativas.');
            }

            this.sdkLoaded = true;
            if (window.debug) {
                if (window.debug) {
                    debug.log('SDK PagBank carregado com sucesso');
                }
            }
            
            return true;
        } catch (error) {
            if (window.debug) {
                if (window.debug) {
                    debug.error('Erro ao inicializar SDK:', error);
                }
            }
            throw error;
        }
    }

    setPublicKey(key) {
        if (!key) {
            throw new Error('Chave pública não fornecida');
        }

        try {
            this.publicKey = key;
            if (window.debug) {
                if (window.debug) {
                    debug.log('Chave pública armazenada com sucesso');
                }
            }
            return true;
        } catch (error) {
            if (window.debug) {
                if (window.debug) {
                    debug.error('Erro ao armazenar chave pública:', error);
                }
            }
            throw error;
        }
    }

    async encrypt(cardData) {
        try {
            if (!this.sdkLoaded) {
                if (window.debug) {
                    if (window.debug) {
                        debug.log('SDK não inicializado, tentando inicializar...');
                    }
                }
                await this.initSDK();
                if (window.debug) {
                    if (window.debug) {
                        debug.log('SDK inicializado com sucesso');
                    }
                }
            }

            if (!this.publicKey) {
                if (window.debug) {
                    if (window.debug) {
                        debug.error('Chave pública não configurada');
                    }
                }
                throw new Error('Chave pública não configurada');
            }

            // Extrair os dados do cartão
            const { number, expMonth, expYear, securityCode, holder } = cardData;
            
            // Validar dados
            if (!number || !expMonth || !expYear || !securityCode || !holder) {
                if (window.debug) {
                    debug.error('Dados do cartão incompletos', {
                        numberOk: !!number, 
                        expMonthOk: !!expMonth, 
                        expYearOk: !!expYear, 
                        securityCodeOk: !!securityCode, 
                        holderOk: !!holder 
                    });
                }
                throw new Error('Dados do cartão incompletos');
            }

            if (window.debug) {
                debug.log('Tentando criptografar cartão com dados:', {
                    publicKey: this.publicKey ? 'Configurada' : 'Não configurada',
                    holder: holder,
                    number: number.slice(-4).padStart(number.length, '*'),
                    expMonth: expMonth,
                    expYear: expYear,
                    securityCode: '*'.repeat(securityCode.length)
                });
            }

            // Usar o SDK do PagBank para criptografar
            const encryptedData = window.PagSeguro.encryptCard({
                publicKey: this.publicKey,
                holder: holder,
                number: number,
                expMonth: expMonth,
                expYear: expYear,
                securityCode: securityCode
            });
            
            if (window.debug) {
                debug.log('Resultado da criptografia:', {
                    success: !encryptedData.hasErrors,
                    hasErrors: encryptedData.hasErrors,
                    errors: encryptedData.hasErrors ? encryptedData.errors : null,
                    encryptedCardLength: encryptedData.encryptedCard ? encryptedData.encryptedCard.length : 0
                });
            }

            if (encryptedData.hasErrors) {
                const errors = encryptedData.errors.map(e => e.code).join(', ');
                throw new Error(`Erro na criptografia: ${errors}`);
            }

            return encryptedData.encryptedCard;
        } catch (error) {
            if (window.debug) {
                if (window.debug) {
                    debug.error('Erro ao criptografar cartão:', error);
                }
            }
            throw error;
        }
    }
}

// Criar e expor a instância globalmente
window.pagBankEncryption = new PagBankEncryption();

// Inicializar o SDK assim que possível
document.addEventListener('DOMContentLoaded', () => {
    window.pagBankEncryption.initSDK().catch(error => {
        if (window.debug) {
            if (window.debug) {
                debug.error('Erro ao inicializar PagBank Encryption:', error);
            }
        }
    });
});
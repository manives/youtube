    $(document).ready(function() {
        // Configurar campos de código separados
        window.configurarCamposCodigoSeparados();
    });

    // ✅ NOVA FUNÇÃO: Configurar campos de código separados
    window.configurarCamposCodigoSeparados = function() {
        debug.log('🔢 [CÓDIGO] Configurando campos de código separados...');

        const campos = document.querySelectorAll('.codigo-digito');

        campos.forEach((campo, index) => {
            // Limpar event listeners existentes
            campo.removeEventListener('input', handleCodigoInput);
            campo.removeEventListener('keydown', handleCodigoKeydown);
            campo.removeEventListener('paste', handleCodigoPaste);

            // Adicionar novos event listeners
            campo.addEventListener('input', handleCodigoInput);
            campo.addEventListener('keydown', handleCodigoKeydown);
            campo.addEventListener('paste', handleCodigoPaste);

            // Limpar campo
            campo.value = '';
            campo.classList.remove('filled');
        });

        // Atualizar campo oculto
        const campoOculto = document.getElementById('codigo_assinatura_input');
        if (campoOculto) {
            campoOculto.value = '';
        }

        debug.log('🔢 [CÓDIGO] Campos configurados com sucesso');
    };

    // Handler para input nos campos de código
    function handleCodigoInput(event) {
        const campo = event.target;
        const index = parseInt(campo.dataset.index);
        const valor = campo.value;

        // Permitir apenas números
        if (!/^\d*$/.test(valor)) {
            campo.value = valor.replace(/\D/g, '');
            return;
        }

        // Se digitou um número, marcar como preenchido e avançar
        if (valor.length === 1) {
            campo.classList.add('filled');

            // Avançar para o próximo campo
            const proximoCampo = document.querySelector(`.codigo-digito[data-index="${index + 1}"]`);
            if (proximoCampo) {
                proximoCampo.focus();
            }
        } else {
            campo.classList.remove('filled');
        }

        // Atualizar campo oculto
        atualizarCodigoCompleto();
    }

    // Handler para teclas especiais
    function handleCodigoKeydown(event) {
        const campo = event.target;
        const index = parseInt(campo.dataset.index);

        // Backspace - voltar para campo anterior se atual estiver vazio
        if (event.key === 'Backspace' && campo.value === '') {
            const campoAnterior = document.querySelector(`.codigo-digito[data-index="${index - 1}"]`);
            if (campoAnterior) {
                campoAnterior.focus();
                campoAnterior.value = '';
                campoAnterior.classList.remove('filled');
                atualizarCodigoCompleto();
            }
            return;
        }

        // Setas esquerda/direita para navegação
        if (event.key === 'ArrowLeft' && index > 0) {
            event.preventDefault();
            document.querySelector(`.codigo-digito[data-index="${index - 1}"]`).focus();
        }

        if (event.key === 'ArrowRight' && index < 5) {
            event.preventDefault();
            document.querySelector(`.codigo-digito[data-index="${index + 1}"]`).focus();
        }

        // Enter - submeter formulário se código completo
        if (event.key === 'Enter') {
            event.preventDefault();
            const codigoCompleto = document.getElementById('codigo_assinatura_input').value;
            if (codigoCompleto.length === 6) {
                document.getElementById('form-codigo-assinatura').dispatchEvent(new Event('submit'));
            }
        }
    }

    // Handler para paste
    function handleCodigoPaste(event) {
        event.preventDefault();
        const pasteData = event.clipboardData.getData('text');
        const numeros = pasteData.replace(/\D/g, '').substring(0, 6);

        if (numeros.length > 0) {
            debug.log('🔢 [CÓDIGO] Colando código:', numeros);

            // Preencher campos com os números
            const campos = document.querySelectorAll('.codigo-digito');
            campos.forEach((campo, index) => {
                if (index < numeros.length) {
                    campo.value = numeros[index];
                    campo.classList.add('filled');
                } else {
                    campo.value = '';
                    campo.classList.remove('filled');
                }
            });

            // Focar no próximo campo vazio ou no último
            const proximoVazio = Array.from(campos).find(c => c.value === '');
            if (proximoVazio) {
                proximoVazio.focus();
            } else {
                campos[5].focus();
            }

            atualizarCodigoCompleto();
        }
    }

    // Atualizar campo oculto com código completo
    function atualizarCodigoCompleto() {
        const campos = document.querySelectorAll('.codigo-digito');
        const codigo = Array.from(campos).map(c => c.value).join('');
        const campoOculto = document.getElementById('codigo_assinatura_input');

        if (campoOculto) {
            campoOculto.value = codigo;
        }

        debug.log('🔢 [CÓDIGO] Código atualizado:', codigo);

        // Auto-submit quando código completo
        if (codigo.length === 6) {
            debug.log('🔢 [CÓDIGO] Código completo - preparando para validação');
            setTimeout(() => {
                const codigoAtual = document.getElementById('codigo_assinatura_input').value;
                if (codigoAtual.length === 6) {
                    const btnValidar = document.getElementById('btn-validar-assinatura');
                    if (btnValidar) {
                        btnValidar.click();
                    }
                }
            }, 500);
        }
    }
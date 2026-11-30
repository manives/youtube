// Fix para problemas de validação JavaScript
debug.log('🔧 Carregando correção de validação...');

// Marcar como carregado
window.validacaoFixCarregada = true;

(function() {
    'use strict';

    // Função de validação principal
    function validateStep(step, silent = false) {
        if (window.debug) {
            debug.log(`🔍 [VALIDAÇÃO] Validando etapa ${step}`);
        }

        switch(step) {
            case 1:
                return validateStep1(silent);
            case 2:
                return validateStep2(silent);
            case 3:
                return validateStep3(silent);
            case 4:
                return validateStep4(silent);
            case 5:
                return validateStep5(silent);
            case 6:
                return validateStep6(silent);
            case 7:
                return validateStep7(silent);
            case 8:
                return validateStep8(silent);
            default:
                return true;
        }
    }

    // Validação da Etapa 1 com lógica condicional
    function validateStep1(silent = false) {
        const checkbox = document.getElementById('desativar_obrigatoriedade');
        const isCheckboxChecked = checkbox && checkbox.checked;
        
        // Campos obrigatórios básicos
        const camposBasicos = ['nome_completo', 'nacionalidade'];
        let todosValidos = true;

        // Validar campos básicos
        for (const campo of camposBasicos) {
            const elemento = document.getElementById(campo);
            if (!elemento || !elemento.value.trim()) {
                if (elemento) if (!silent) elemento.classList.add('is-invalid');
                todosValidos = false;
            } else {
                if (elemento) elemento.classList.remove('is-invalid');
            }
        }

        // Validação condicional: RG+Órgão OU CPF+Data (se checkbox não marcado)
        if (!isCheckboxChecked) {
            const rg = document.getElementById('rg');
            const orgao = document.getElementById('org_expeditor');
            const cpf = document.getElementById('cpf');
            const dataNasc = document.getElementById('data_nascimento');
            
            const temRgCompleto = rg && rg.value.trim() && orgao && orgao.value.trim();
            const temCpfCompleto = cpf && cpf.value.trim() && dataNasc && dataNasc.value.trim();
            
            if (!temRgCompleto && !temCpfCompleto) {
                if (rg) rg.classList.add('is-invalid');
                if (orgao) orgao.classList.add('is-invalid');
                if (cpf) cpf.classList.add('is-invalid');
                if (dataNasc) dataNasc.classList.add('is-invalid');
                todosValidos = false;
            } else {
                if (temRgCompleto) {
                    if (rg) rg.classList.remove('is-invalid');
                    if (orgao) orgao.classList.remove('is-invalid');
                }
                if (temCpfCompleto) {
                    if (cpf) cpf.classList.remove('is-invalid');
                    if (dataNasc) dataNasc.classList.remove('is-invalid');
                }
            }
        }

        return todosValidos;
    }

    // Validações simplificadas para outras etapas
    function validateStep2(silent = false) {
        return validarCampos(['cep', 'logradouro', 'bairro', 'cidade', 'estado'], silent);
    }

    function validateStep3(silent = false) {
        return validarCampos(['email', 'telefone'], silent);
    }

    function validateStep4(silent = false) {
        return validarCampos(['tipo_liberacao', 'vigencia_liberacao', 'formato_disponibilidade'], silent);
    }

    function validateStep5(silent = false) {
        return validarCampos(['artista_nome_completo', 'artista_nome_artistico'], silent);
    }

    function validateStep6(silent = false) {
        return validarCampos(['titulo_musica'], silent);
    }

    function validateStep7(silent = false) {
        const compositor = document.getElementById('compositor_principal_nome');
        return compositor && compositor.textContent.trim();
    }

    function validateStep8(silent = false) {
        const clausula = document.getElementById('clausula_1');
        if (!clausula || !clausula.value.trim()) {
            if (clausula && !silent) clausula.classList.add('is-invalid');
            return false;
        }
        if (clausula) clausula.classList.remove('is-invalid');
        return true;
    }

    // Função auxiliar
    function validarCampos(campos, silent = false) {
        let validos = true;
        for (const campo of campos) {
            const elemento = document.getElementById(campo);
            if (!elemento || !elemento.value.trim()) {
                if (elemento) if (!silent) elemento.classList.add('is-invalid');
                validos = false;
            } else {
                if (elemento) elemento.classList.remove('is-invalid');
            }
        }
        return validos;
    }

    // Tornar função disponível globalmente
    window.validateStep = validateStep;

    // Função auxiliar para botões após pagamento
    if (!window.atualizarBotoesAposPagemento) {
        window.atualizarBotoesAposPagemento = function(tipoPagamento) {
            if (window.debug) {
                debug.log('🔧 [FIX] Executando atualizarBotoesAposPagemento:', tipoPagamento);
            }
            
            // Implementação básica de fallback
            $('.payment-buttons').hide();
            $('#btn-back-step9').hide();
            
            const btnContrato = $('#btn-gerar-contrato');
            if (btnContrato.length) {
                btnContrato
                    .removeClass('btn-success')
                    .addClass('btn-warning')
                    .html('<i class="fas fa-file-download"></i> Baixar Contrato')
                    .prop('disabled', false);
            }
            
            window.pagamentoRealizado = true;
            sessionStorage.setItem('pagamentoRealizado', 'true');
            sessionStorage.setItem('tipoPagamento', tipoPagamento);
        };
    }

    if (window.debug) {
        debug.log('✅ [FIX] Sistema de validação carregado com sucesso');
    }

})(); 
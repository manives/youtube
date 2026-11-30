// CORREÇÃO: Validação condicional RG+OrgExp OU CPF+Data
// Com correção para recursão infinita e suporte ao "Desativar obrigatoriedade"

debug.log('🔧 Carregando correção de validação condicional...');

// Marcar como carregado
window.validacaoCondicionalCarregada = true;

(function() {
    'use strict';

    let tentativas = 0;
    const maxTentativas = 5;

    function verificarValidateStep() {
        tentativas++;
        
        if (typeof window.validateStep === 'function') {
            if (window.debug) {
                debug.log('✅ validateStep já existe, não sobrescrevendo');
            }
            return;
        }
        
        if (tentativas >= maxTentativas) {
            if (window.debug) {
                debug.log('⚠️ Número máximo de tentativas atingido, parando verificação');
            }
            return;
        }
        
        if (window.debug) {
            debug.log(`❌ validateStep não encontrada, tentando novamente... (${tentativas}/${maxTentativas})`);
        }
        setTimeout(verificarValidateStep, 1000);
    }

    // Aguardar o DOM estar pronto
    function initValidacao() {
        if (window.debug) {
            debug.log('🚀 Inicializando validação condicional...');
        }

        // Função de validação de etapa com fallback
        function validateStep(step, silent = false) {
            if (window.debug) {
                debug.log(`🔍 [VALIDAÇÃO] Validando etapa ${step}`);
            }

            // Validações específicas por etapa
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
                    if (window.debug) {
                        debug.log(`⚠️ [VALIDAÇÃO] Etapa ${step} não tem validação específica`);
                    }
                    return true;
            }
        }

        // Validação da Etapa 1 - Dados Pessoais
        function validateStep1(silent = false) {
            if (window.debug) {
                debug.log('🔍 [VALIDAÇÃO FASE 1] Iniciando validação de dados pessoais...');
            }
            
            const checkbox = document.getElementById('desativar_obrigatoriedade');
            const isCheckboxChecked = checkbox && checkbox.checked;
            
            if (window.debug) {
                debug.log(`📋 [VALIDAÇÃO FASE 1] Checkbox "desativar obrigatoriedade" está ${isCheckboxChecked ? 'MARCADO' : 'DESMARCADO'}`);
            }

            // Campos obrigatórios básicos
            const camposObrigatorios = ['nome_completo', 'nacionalidade'];
            let todosValidos = true;

            // Validar campos básicos
            for (const campo of camposObrigatorios) {
                const elemento = document.getElementById(campo);
                if (!elemento || !elemento.value.trim()) {
                    if (window.debug) {
                        debug.log(`❌ [VALIDAÇÃO FASE 1] Campo obrigatório '${campo}' está vazio`);
                    }
                    if (elemento) {
                        if (!silent) elemento.classList.add('is-invalid');
                    }
                    todosValidos = false;
                } else {
                    if (elemento) {
                        elemento.classList.remove('is-invalid');
                    }
                }
            }

            // NOVA REGRA: Validação condicional RG+Órgão OU CPF+Data
            if (!isCheckboxChecked) {
                if (window.debug) {
                    debug.log('🔍 [VALIDAÇÃO FASE 1] Aplicando validação condicional: RG+Órgão OU CPF+Data');
                }
                
                // Verificar se tem RG e Órgão Expedidor
                const rg = document.getElementById('rg');
                const orgao = document.getElementById('org_expeditor');
                const temRgCompleto = rg && rg.value.trim() && orgao && orgao.value.trim();
                
                // Verificar se tem CPF e Data de Nascimento
                const cpf = document.getElementById('cpf');
                const dataNasc = document.getElementById('data_nascimento');
                const temCpfCompleto = cpf && cpf.value.trim() && dataNasc && dataNasc.value.trim();
                
                if (window.debug) {
                    debug.log(`📋 [VALIDAÇÃO FASE 1] RG+Órgão completo: ${temRgCompleto ? 'SIM' : 'NÃO'}`);
                }
                if (window.debug) {
                    debug.log(`📋 [VALIDAÇÃO FASE 1] CPF+Data completo: ${temCpfCompleto ? 'SIM' : 'NÃO'}`);
                }
                
                if (!temRgCompleto && !temCpfCompleto) {
                    if (window.debug) {
                        debug.log('❌ [VALIDAÇÃO FASE 1] Necessário preencher RG+Órgão OU CPF+Data de Nascimento');
                    }
                    
                    // Marcar campos como inválidos
                    if (rg) if (!silent) rg.classList.add('is-invalid');
                    if (orgao) if (!silent) orgao.classList.add('is-invalid');
                    if (cpf) if (!silent) cpf.classList.add('is-invalid');
                    if (dataNasc) if (!silent) dataNasc.classList.add('is-invalid');
                    
                    todosValidos = false;
                } else {
                    // Limpar marcações de erro nos campos válidos
                    if (temRgCompleto) {
                        if (rg) rg.classList.remove('is-invalid');
                        if (orgao) orgao.classList.remove('is-invalid');
                    }
                    if (temCpfCompleto) {
                        if (cpf) cpf.classList.remove('is-invalid');
                        if (dataNasc) dataNasc.classList.remove('is-invalid');
                    }
                }
            } else {
                if (window.debug) {
                    debug.log('✅ [VALIDAÇÃO FASE 1] Checkbox marcado - validação de RG/CPF desabilitada');
                }
                
                // Remover marcações de erro quando checkbox estiver marcado
                const campos = ['rg', 'org_expeditor', 'cpf', 'data_nascimento'];
                campos.forEach(campo => {
                    const elemento = document.getElementById(campo);
                    if (elemento) {
                        elemento.classList.remove('is-invalid');
                    }
                });
            }

            if (window.debug) {
                debug.log(`${todosValidos ? '✅' : '❌'} [VALIDAÇÃO FASE 1] Resultado final: ${todosValidos ? 'VÁLIDA' : 'INVÁLIDA'}`);
            }
            return todosValidos;
        }

        // Validação das outras etapas (simplificadas)
        function validateStep2(silent = false) {
            if (window.debug) {
                debug.log('🔍 [VALIDAÇÃO FASE 2] Validando endereço...');
            }
            const camposObrigatorios = ['cep', 'logradouro', 'bairro', 'cidade', 'estado'];
            return validarCamposObrigatorios(camposObrigatorios, 2, silent);
        }

        function validateStep3(silent = false) {
            if (window.debug) {
                debug.log('🔍 [VALIDAÇÃO FASE 3] Validando contato...');
            }
            const camposObrigatorios = ['email', 'telefone'];
            return validarCamposObrigatorios(camposObrigatorios, 3, silent);
        }

        function validateStep4(silent = false) {
            if (window.debug) {
                debug.log('🔍 [VALIDAÇÃO FASE 4] Validando liberação...');
            }
            const camposObrigatorios = ['tipo_liberacao', 'vigencia_liberacao', 'formato_disponibilidade'];
            return validarCamposObrigatorios(camposObrigatorios, 4, silent);
        }

        function validateStep5(silent = false) {
            if (window.debug) {
                debug.log('🔍 [VALIDAÇÃO FASE 5] Validando dados do artista...');
            }
            const camposObrigatorios = ['artista_nome_completo', 'artista_nome_artistico'];
            return validarCamposObrigatorios(camposObrigatorios, 5, silent);
        }

        function validateStep6(silent = false) {
            if (window.debug) {
                debug.log('🔍 [VALIDAÇÃO FASE 6] Validando música...');
            }
            const camposObrigatorios = ['titulo_musica'];
            return validarCamposObrigatorios(camposObrigatorios, 6, silent);
        }

        function validateStep7(silent = false) {
            if (window.debug) {
                debug.log('🔍 [VALIDAÇÃO FASE 7] Validando compositores...');
            }
            // Validação específica para compositores
            const compositorPrincipal = document.getElementById('compositor_principal_nome');
            if (!compositorPrincipal || !compositorPrincipal.textContent.trim()) {
                if (window.debug) {
                    debug.log('❌ [VALIDAÇÃO FASE 7] Compositor principal não definido');
                }
                return false;
            }
            return true;
        }

        function validateStep8(silent = false) {
            if (window.debug) {
                debug.log('🔍 [VALIDAÇÃO FASE 8] Validando cláusulas...');
            }
            // Verificar se existe pelo menos uma cláusula
            const clausula1 = document.getElementById('clausula_1');
            if (!clausula1 || !clausula1.value.trim()) {
                if (window.debug) {
                    debug.log('❌ [VALIDAÇÃO FASE 8] Pelo menos uma cláusula é obrigatória');
                }
                if (clausula1 && !silent) clausula1.classList.add('is-invalid');
                return false;
            }
            if (clausula1) clausula1.classList.remove('is-invalid');
            return true;
        }

        // Função auxiliar para validar campos obrigatórios
        function validarCamposObrigatorios(campos, fase, silent = false) {
            let todosValidos = true;
            
            for (const campo of campos) {
                const elemento = document.getElementById(campo);
                if (!elemento || !elemento.value.trim()) {
                    if (window.debug) {
                        debug.log(`❌ [VALIDAÇÃO FASE ${fase}] Campo '${campo}' está vazio`);
                    }
                    if (elemento) {
                        if (!silent) elemento.classList.add('is-invalid');
                    }
                    todosValidos = false;
                } else {
                    if (elemento) {
                        elemento.classList.remove('is-invalid');
                    }
                }
            }
            
            if (window.debug) {
                debug.log(`${todosValidos ? '✅' : '❌'} [VALIDAÇÃO FASE ${fase}] Resultado: ${todosValidos ? 'VÁLIDA' : 'INVÁLIDA'}`);
            }
            return todosValidos;
        }

        // Tornar a função validateStep disponível globalmente APENAS se não existir
        if (typeof window.validateStep !== 'function') {
            window.validateStep = validateStep;
            if (window.debug) {
                debug.log('✅ [VALIDAÇÃO] Função validateStep criada e disponível globalmente');
            }
        } else {
            if (window.debug) {
                debug.log('⚠️ [VALIDAÇÃO] Função validateStep já existe, não sobrescrevendo');
            }
        }

        // Adicionar listeners para o checkbox
        const checkbox = document.getElementById('desativar_obrigatoriedade');
        if (checkbox) {
            checkbox.addEventListener('change', function() {
                if (window.debug) {
                    debug.log(`🔄 [VALIDAÇÃO] Checkbox alterado: ${this.checked ? 'MARCADO' : 'DESMARCADO'}`);
                }
                
                // Revalidar etapa 1 quando checkbox mudar
                if (typeof window.currentStep !== 'undefined' && window.currentStep === 1) {
                    validateStep(1);
                }
            });
        }
    }

    // Aguardar um pouco antes de verificar, para dar tempo aos outros scripts carregarem
    setTimeout(() => {
        verificarValidateStep();
        
        // Inicializar quando DOM estiver pronto
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', initValidacao);
        } else {
            initValidacao();
        }
    }, 500);

})();

debug.log('✅ Correção de validação condicional carregada:');
debug.log('   - Fase 1: Validação RG+Órgão OU CPF+Data (sem checkbox)');
debug.log('   - Fase 2: Suporte ao checkbox "Desativar obrigatoriedade"'); 
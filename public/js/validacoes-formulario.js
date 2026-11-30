/**
 * Sistema de Validações do Formulário
 * compositor.top - Validações condicionais e melhorias
 */

document.addEventListener('DOMContentLoaded', function() {
    initFormValidations();
});

function initFormValidations() {
    // Inicializar validações da Fase 1
    initFase1Validations();
    
    // Inicializar checkbox da Fase 2
    initFase2Checkbox();
    
    // Inicializar obrigatoriedade da Fase 5
    initFase5RequiredFields();
    
    // Inicializar eventos de blur para CEP
    initCepBlurEvents();
    
    // Inicializar máscara para campos RG
    initMascaras();
}

/**
 * ========================================
 * FASE 1 - VALIDAÇÕES CONDICIONAIS
 * ========================================
 */
function initFase1Validations() {
    const campos = {
        rg: document.getElementById('rg'),
        orgExp: document.getElementById('org_expeditor'),
        cpf: document.getElementById('cpf'),
        dataNascimento: document.getElementById('data_nascimento'),
        cpfRequired: document.getElementById('cpf_required'),
        dataNascimentoRequired: document.getElementById('data_nascimento_required')
    };

    if (!campos.rg || !campos.orgExp || !campos.cpf || !campos.dataNascimento) {
        if (window.debug) {
            debug.warn('Alguns campos da Fase 1 não foram encontrados');
        }
        return;
    }

    // Eventos para verificar campos RG e Org. Exp
    campos.rg.addEventListener('input', verificarObrigatoriedadeFase1);
    campos.orgExp.addEventListener('input', verificarObrigatoriedadeFase1);
    campos.cpf.addEventListener('input', verificarObrigatoriedadeFase1);
    campos.dataNascimento.addEventListener('input', verificarObrigatoriedadeFase1);

    function verificarObrigatoriedadeFase1() {
        const rgPreenchido = campos.rg.value.trim() !== '';
        const orgExpPreenchido = campos.orgExp.value.trim() !== '';
        
        // Se RG e Org. Exp estão preenchidos, remover obrigatoriedade de CPF e Data de Nascimento
        if (rgPreenchido && orgExpPreenchido) {
            // Remover obrigatoriedade
            campos.cpf.removeAttribute('required');
            campos.dataNascimento.removeAttribute('required');
            
            // Atualizar visual
            if (campos.cpfRequired) campos.cpfRequired.style.display = 'none';
            if (campos.dataNascimentoRequired) campos.dataNascimentoRequired.style.display = 'none';
            
            if (window.debug) {
                debug.log('RG e Org. Exp preenchidos - CPF e Data de Nascimento não são mais obrigatórios');
            }
        } else {
            // Restaurar obrigatoriedade
            campos.cpf.setAttribute('required', 'required');
            campos.dataNascimento.setAttribute('required', 'required');
            
            // Atualizar visual
            if (campos.cpfRequired) campos.cpfRequired.style.display = 'inline';
            if (campos.dataNascimentoRequired) campos.dataNascimentoRequired.style.display = 'inline';
            
            if (window.debug) {
                debug.log('Obrigatoriedade restaurada para CPF e Data de Nascimento');
            }
        }
    }

    // Verificar estado inicial
    verificarObrigatoriedadeFase1();
}

/**
 * ========================================
 * FASE 2 - CHECKBOX DESATIVAR OBRIGATORIEDADE
 * ========================================
 */
function initFase2Checkbox() {
    // Criar checkbox se não existir
    const step2 = document.getElementById('step2');
    if (!step2) return;

    const sectionTitle = step2.querySelector('.section-title');
    if (!sectionTitle) return;

    // Verificar se checkbox já existe
    let checkboxContainer = document.getElementById('checkbox-desativar-endereco');
    if (!checkboxContainer) {
        // Criar o HTML do checkbox
        const checkboxHTML = `
            <div id="checkbox-desativar-endereco" class="mb-4">
                <div class="form-check">
                    <input class="form-check-input" type="checkbox" id="desativar_obrigatoriedade_endereco" name="desativar_obrigatoriedade_endereco">
                    <label class="form-check-label" for="desativar_obrigatoriedade_endereco">
                        Desativar obrigatoriedade
                    </label>
                </div>
                <div id="aviso_desativar_endereco" class="alert alert-warning mt-2" style="display: none; font-size: 0.9rem;">
                    <i class="fas fa-exclamation-triangle me-2"></i>
                    Desativar a obrigatoriedade dos campos com intuito de querer omitir sua residência pode tornar fraco juridicamente o contrato.
                </div>
            </div>
        `;

        // Inserir após o título da seção
        sectionTitle.insertAdjacentHTML('afterend', checkboxHTML);
    }

    // Configurar evento do checkbox
    const checkbox = document.getElementById('desativar_obrigatoriedade_endereco');
    const aviso = document.getElementById('aviso_desativar_endereco');

    if (checkbox && aviso) {
        checkbox.addEventListener('change', function() {
            if (this.checked) {
                // Mostrar aviso
                aviso.style.display = 'block';
                
                // Remover obrigatoriedade dos campos de endereço
                const camposEndereco = ['cep', 'bairro', 'cidade', 'logradouro', 'estado'];
                camposEndereco.forEach(campo => {
                    const elemento = document.getElementById(campo);
                    if (elemento) {
                        elemento.removeAttribute('required');
                        // Ocultar asterisco vermelho
                        const required = elemento.parentElement.querySelector('.required');
                        if (required) required.style.display = 'none';
                    }
                });
                
                if (window.debug) {
                    debug.log('Obrigatoriedade de endereço desativada');
                }
            } else {
                // Ocultar aviso
                aviso.style.display = 'none';
                
                // Restaurar obrigatoriedade dos campos de endereço
                const camposEndereco = ['cep', 'bairro', 'cidade', 'logradouro', 'estado'];
                camposEndereco.forEach(campo => {
                    const elemento = document.getElementById(campo);
                    if (elemento) {
                        elemento.setAttribute('required', 'required');
                        // Mostrar asterisco vermelho
                        const required = elemento.parentElement.querySelector('.required');
                        if (required) required.style.display = 'inline';
                    }
                });
                
                if (window.debug) {
                    debug.log('Obrigatoriedade de endereço restaurada');
                }
            }
        });
    }
}

/**
 * ========================================
 * FASE 5 - CAMPOS OBRIGATÓRIOS
 * ========================================
 */
function initFase5RequiredFields() {
    // Campos que devem ser obrigatórios na Fase 5
    const camposObrigatorios = [
        'artista_cep',
        'artista_logradouro', 
        'artista_bairro',
        'artista_cidade',
        'artista_estado',
        'artista_telefone'
    ];

    camposObrigatorios.forEach(campoId => {
        const campo = document.getElementById(campoId);
        if (campo) {
            // Tornar obrigatório
            campo.setAttribute('required', 'required');
            
            // Adicionar asterisco vermelho no label
            const label = campo.parentElement.querySelector('div');
            if (label && !label.querySelector('.required')) {
                label.innerHTML += ' <span class="required">*</span>';
            }
            
            if (window.debug) {
                debug.log(`Campo ${campoId} marcado como obrigatório`);
            }
        }
    });
}

/**
 * ========================================
 * EVENTOS BLUR PARA CEP
 * ========================================
 */
function initCepBlurEvents() {
    const cepFields = ['cep', 'artista_cep'];
    
    cepFields.forEach(fieldId => {
        const campo = document.getElementById(fieldId);
        if (campo) {
            campo.addEventListener('blur', function() {
                if (window.debug) {
                    debug.log(`Evento blur disparado para ${fieldId}`);
                }
                
                // Disparar evento blur existente se houver
                const event = new Event('blur', { bubbles: true });
                this.dispatchEvent(event);
                
                // Chamar função de consulta CEP se existir
                if (typeof consultarCEP === 'function') {
                    consultarCEP(this.value, fieldId === 'artista_cep' ? 'artista_' : '');
                }
            });
        }
    });
}

/**
 * ========================================
 * MÁSCARAS PARA CAMPOS
 * ========================================
 */
function initMascaras() {
    // Verificar se jQuery e máscaras estão disponíveis
    if (typeof $ !== 'undefined' && $.fn.mask) {
        // Máscara para RG
        // RG - removido máscara para permitir alfanumérico
        // $('#rg').mask('00.000.000-0', {
        //     placeholder: '__.___.___-_',
        //     clearIfNotMatch: true
        // });
        
        // Máscara para Órgão Expeditor (apenas letras e barra)
        $('#org_expeditor').on('input', function() {
            let value = this.value.toUpperCase().replace(/[^A-Z\/]/g, '');
            this.value = value;
        });
        
        if (window.debug) {
            debug.log('Máscaras aplicadas aos novos campos');
        }
    }
}

/**
 * ========================================
 * FUNCIONALIDADES DE IMPORTAÇÃO
 * ========================================
 */

// Extensão das funções de importação existentes para incluir novos campos
function estenderImportacaoTexto() {
    // Adicionar campos RG e Org. Exp ao sistema de importação
    const camposAdicionais = {
        'rg': 'rg',
        'org_expeditor': 'org_expeditor',
        'orgao_expeditor': 'org_expeditor',
        'expeditor': 'org_expeditor'
    };

    // Esta função será chamada pelas funções de importação existentes
    if (typeof extrairDadosAvancado === 'function') {
        const originalExtrairDados = extrairDadosAvancado;
        window.extrairDadosAvancado = function(texto) {
            const dados = originalExtrairDados(texto);
            
            // Processar RG
            const rgMatch = texto.match(/\b(?:RG:?\s*)?(\d{1,2}\.?\d{3}\.?\d{3}[-.]?\d{1})\b/i);
            if (rgMatch) {
                dados.rg = rgMatch[1].replace(/[^\d]/g, '').replace(/(\d{2})(\d{3})(\d{3})(\d{1})/, '$1.$2.$3-$4');
            }
            
            // Processar Órgão Expeditor
            const orgExpMatch = texto.match(/(?:órgão\s*expeditor|org\.?\s*exp\.?|expeditor)[:\s]*([A-Z]{2,4}\/[A-Z]{2})/i);
            if (orgExpMatch) {
                dados.org_expeditor = orgExpMatch[1].toUpperCase();
            }
            
            return dados;
        };
    }
}

/**
 * ========================================
 * DISPARO DE BLUR PARA CEP NAS IMPORTAÇÕES
 * ========================================
 */
function dispariarBlurCepImportacao(campo, valor) {
    if (campo === 'cep' || campo === 'artista_cep') {
        const element = document.getElementById(campo);
        if (element) {
            // Definir valor
            element.value = valor;
            
            // Disparar evento blur após um pequeno delay
            setTimeout(() => {
                element.focus();
                element.blur();
                if (window.debug) {
                    debug.log(`Blur disparado para ${campo} com valor: ${valor}`);
                }
            }, 100);
        }
    }
}

/**
 * ========================================
 * EXTENSÃO DAS FUNÇÕES DE IMPORTAÇÃO
 * ========================================
 */

// Aguardar as funções originais de importação carregarem
document.addEventListener('DOMContentLoaded', function() {
    setTimeout(() => {
        estenderImportacaoTexto();
        estenderImportacaoCessionario();
    }, 1000);
});

function estenderImportacaoCessionario() {
    // Adicionar suporte aos novos campos na importação do cessionário
    if (typeof preencherCamposComDadosCessionario === 'function') {
        const originalPreencherCessionario = preencherCamposComDadosCessionario;
        
        window.preencherCamposComDadosCessionario = function(dados) {
            const result = originalPreencherCessionario(dados);
            
            // Disparar blur para CEP se preenchido
            if (dados.artista_cep) {
                dispariarBlurCepImportacao('artista_cep', dados.artista_cep);
            }
            
            return result;
        };
    }
}

/**
 * ========================================
 * VALIDAÇÃO DE FORMULÁRIO CUSTOMIZADA
 * ========================================
 */

// Sobrescrever validação da Fase 1
function validarFase1Custom() {
    const nomeCompleto = document.getElementById('nome_completo').value.trim();
    const nomeArtistico = document.getElementById('nome_artistico').value.trim();
    const nacionalidade = document.getElementById('nacionalidade').value.trim();
    
    const rg = document.getElementById('rg').value.trim();
    const orgExp = document.getElementById('org_expeditor').value.trim();
    const cpf = document.getElementById('cpf').value.trim();
    const dataNascimento = document.getElementById('data_nascimento').value.trim();

    // Validações básicas
    if (!nomeCompleto || !nomeArtistico || !nacionalidade) {
        Swal.fire({
            icon: 'error',
            title: 'Campos obrigatórios',
            text: 'Por favor, preencha todos os campos obrigatórios.'
        });
        return false;
    }

    // Validação condicional: RG + Org.Exp OU CPF + Data Nascimento
    const temRgCompleto = rg && orgExp;
    const temCpfCompleto = cpf && dataNascimento;

    if (!temRgCompleto && !temCpfCompleto) {
        Swal.fire({
            icon: 'error',
            title: 'Documentação incompleta',
            text: 'Preencha RG + Órgão Expeditor OU CPF + Data de Nascimento.'
        });
        return false;
    }

    return true;
}

// Aplicar validação customizada ao botão de continuar da Fase 1
document.addEventListener('DOMContentLoaded', function() {
    const btnContinue = document.getElementById('btn-continue-step1');
    if (btnContinue) {
        btnContinue.addEventListener('click', function(e) {
            if (!validarFase1Custom()) {
                e.preventDefault();
                e.stopPropagation();
                return false;
            }
        });
    }
});

debug.log('✅ Sistema de validações do formulário carregado'); 
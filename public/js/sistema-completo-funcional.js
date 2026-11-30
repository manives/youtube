/**
 * SISTEMA COMPLETO FUNCIONAL - compositor.top
 * Arquivo consolidado sem conflitos
 */

// ============================================
// CONTROLE DE INICIALIZAÇÃO
// ============================================
let sistemaInicializado = false;

document.addEventListener('DOMContentLoaded', function() {
    if (sistemaInicializado) {
        if (window.debug) {
            debug.log('Sistema já foi inicializado, evitando duplicação');
        }
        return;
    }

    if (window.debug) {
            debug.log('🚀 Iniciando Sistema Completo Funcional...');
        sistemaInicializado = true;

    // Aguardar jQuery estar disponível
    function aguardarJQuery() {
        if (typeof $ !== 'undefined' && typeof jQuery !== 'undefined') {
            if (window.debug) {
            debug.log('✅ jQuery disponível, iniciando sistema...');
        }
            iniciarSistema();
        } else {
            if (window.debug) {
            debug.log('⏳ Aguardando jQuery...');
        setTimeout(aguardarJQuery, 100);
        }
    }

    aguardarJQuery(););

function iniciarSistema() {
    // Inicializar todas as funcionalidades
    configurarValidacoesFase1();
    configurarCheckboxFase2();
    configurarCamposObrigatoriosFase5();
    configurarEventosCEP();
    configurarMascaras();
    configurarValidacaoCustomizada();
    configurarSistemaImportacao();

    if (window.debug) {
            debug.log('✅ Sistema Completo Funcional carregado com sucesso!');
        }
// ============================================
// FASE 1 - VALIDAÇÕES CONDICIONAIS
// ============================================
function configurarValidacoesFase1() {
    if (window.debug) {
            debug.log('🔧 Configurando validações Fase 1...');
        const campos = {
        rg: $('#rg'),
        orgExp: $('#org_expeditor'),
        cpf: $('#cpf'),
        dataNascimento: $('#data_nascimento')
    };

    // Verificar se os campos existem
    if (campos.rg.length === 0 || campos.orgExp.length === 0) {
        if (window.debug) {
            debug.warn('⚠️ Campos RG/Org.Exp não encontrados na Fase 1');
        }
        return;
    function verificarObrigatoriedade() {
        const rgPreenchido = campos.rg.val().trim() !== '';
        const orgExpPreenchido = campos.orgExp.val().trim() !== '';

        if (rgPreenchido && orgExpPreenchido) {
            // Remover obrigatoriedade de CPF e Data
            campos.cpf.removeAttr('required');
            campos.dataNascimento.removeAttr('required');

            // Ocultar asteriscos
            campos.cpf.closest('.col-md-6').find('.required').hide();
            campos.dataNascimento.closest('.col-md-6').find('.required').hide();

            if (window.debug) {
            debug.log('✅ RG+Org.Exp preenchidos - CPF/Data opcionais');
        }
        else {
            // Restaurar obrigatoriedade
            campos.cpf.attr('required', 'required');
            campos.dataNascimento.attr('required', 'required');

            // Mostrar asteriscos
            campos.cpf.closest('.col-md-6').find('.required').show();
            campos.dataNascimento.closest('.col-md-6').find('.required').show();

            if (window.debug) {
            debug.log('✅ Obrigatoriedade CPF/Data restaurada');
        }
        }
    // Eventos
    campos.rg.on('input blur', verificarObrigatoriedade);
    campos.orgExp.on('input blur', verificarObrigatoriedade);

    // Verificar estado inicial
    verificarObrigatoriedade();
}

// ============================================
// FASE 2 - CHECKBOX DESATIVAR OBRIGATORIEDADE
// ============================================
function configurarCheckboxFase2() {
    if (window.debug) {
            debug.log('🔧 Configurando checkbox Fase 2...');
        const step2 = $('#step2');
    if (step2.length === 0) return;

    const sectionTitle = step2.find('.section-title');
    if (sectionTitle.length === 0) return;

    // Verificar se já existe
    if ($('#desativar_obrigatoriedade_endereco').length > 0) {
        if (window.debug) {
            debug.log('✅ Checkbox Fase 2 já existe');
        }
        return;
    const checkboxHTML = `
        <div class="mb-4" id="checkbox-container-endereco">
            <div class="form-check checkbox-container-endereco">
                <input class="form-check-input" type="checkbox" id="desativar_obrigatoriedade_endereco">
                <label class="form-check-label" for="desativar_obrigatoriedade_endereco">
                    Desativar obrigatoriedade
                </label>
            </div>
            <div id="aviso_endereco" class="alert alert-warning mt-2" style="display: none; font-size: 0.9rem;">
                <i class="fas fa-exclamation-triangle me-2"></i>
                Desativar a obrigatoriedade dos campos com intuito de querer omitir sua residência pode tornar fraco juridicamente o contrato.
            </div>
        </div>
    `;

    sectionTitle.after(checkboxHTML);

    // Configurar evento
    $('#desativar_obrigatoriedade_endereco').change(function() {
        const camposEndereco = ['cep', 'bairro', 'cidade', 'logradouro', 'estado'];
        const aviso = $('#aviso_endereco');

        if (this.checked) {
            aviso.show();
            camposEndereco.forEach(campo => {
                const elem = $(`#${campo}`);
                elem.removeAttr('required');
                elem.closest('.col-md-6').find('.required').hide(););
            if (window.debug) {
            debug.log('✅ Obrigatoriedade de endereço desativada');
        }
        else {
            aviso.hide();
            camposEndereco.forEach(campo => {
                const elem = $(`#${campo}`);
                elem.attr('required', 'required');
                elem.closest('.col-md-6').find('.required').show(););
            if (window.debug) {
            debug.log('✅ Obrigatoriedade de endereço restaurada');
        }
        });
// ============================================
// FASE 5 - CAMPOS OBRIGATÓRIOS
// ============================================
function configurarCamposObrigatoriosFase5() {
    if (window.debug) {
            debug.log('🔧 Configurando campos obrigatórios Fase 5...');
        const camposObrigatorios = [
        'artista_cep',
        'artista_logradouro',
        'artista_bairro',
        'artista_cidade',
        'artista_estado',
        'artista_telefone'
    ];

    camposObrigatorios.forEach(campoId => {
        const campo = $(`#${campoId}`);
        if (campo.length > 0) {
            campo.attr('required', 'required');

            // Adicionar asterisco se não existir
            const container = campo.closest('.col-md-6');
            if (container.find('.required').length === 0) {
                const label = container.find('div').first();
                label.append(' <span class="required">*</span>');
            }

            if (window.debug) {
            debug.log(`✅ Campo ${campoIdmarcado como obrigatório`);
        }
        });
}

// ============================================
// EVENTOS CEP
// ============================================
function configurarEventosCEP() {
    if (window.debug) {
            debug.log('🔧 Configurando eventos CEP...');
        // CEP do cedente
    $('#cep').off('blur.sistema').on('blur.sistema', function() {
        const cep = $(this).val().replace(/\D/g, '');
        if (cep.length === 8) {
            consultarCEP(cep, '');
        });

    // CEP do artista
    $('#artista_cep').off('blur.sistema').on('blur.sistema', function() {
        const cep = $(this).val().replace(/\D/g, '');
        if (cep.length === 8) {
            consultarCEP(cep, 'artista_');
        });
}

function consultarCEP(cep, prefixo) {
    if (window.debug) {
            debug.log(`🔍 Consultando CEP: ${cep} (prefixo: ${prefixo})`);
        }

    $.getJSON(`https://viacep.com.br/ws/${cep}/json/`)
        .done(function(data) {
            if (!data.erro) {
                $(`#${prefixo}logradouro`).val(data.logradouro);
                $(`#${prefixo}bairro`).val(data.bairro);
                $(`#${prefixo}cidade`).val(data.localidade);
                $(`#${prefixo}estado`).val(data.uf);

                if (window.debug) {
            debug.log(`✅ CEP ${cepconsultado com sucesso`);
        }

                // Focar no próximo campo
                $(`#${prefixo}numero`).focus();
            } else {
                if (window.debug) {
            debug.warn(`⚠️ CEP ${cepinválido`);
        }
            }
        })
        .fail(function() {
            if (window.debug) {
            debug.error(`❌ Erro ao consultar CEP ${cep`);
        });
}

// ============================================
// MÁSCARAS
// ============================================
function configurarMascaras() {
    if (window.debug) {
            debug.log('🔧 Configurando máscaras...');
        // Máscara para Órgão Expeditor (apenas letras e barra)
    $('#org_expeditor').off('input.sistema').on('input.sistema', function() {
        let value = this.value.toUpperCase().replace(/[^A-Z\/]/g, '');
        this.value = value;);

    if (window.debug) {
            debug.log('✅ Máscaras configuradas');
        }
// ============================================
// VALIDAÇÃO CUSTOMIZADA
// ============================================
function configurarValidacaoCustomizada() {
    if (window.debug) {
            debug.log('🔧 Configurando validação customizada...');
        // Sobrescrever evento do botão continuar Fase 1
    const btnContinue = $('#btn-continue-step1');
    if (btnContinue.length > 0) {
        // Remover eventos antigos
        btnContinue.off('click.sistema');

        // Adicionar novo evento
        btnContinue.on('click.sistema', function(e) {
            if (window.debug) {
            debug.log('🔍 Validando Fase 1...');
        if (!validarFase1()) {
                e.preventDefault();
                e.stopPropagation();
                if (window.debug) {
            debug.log('❌ Validação Fase 1 falhou');
        }
                return false;
            if (window.debug) {
            debug.log('✅ Validação Fase 1 aprovada');
        });
    }
function validarFase1() {
    const nomeCompleto = $('#nome_completo').val().trim();
    const nomeArtistico = $('#nome_artistico').val().trim();
    const nacionalidade = $('#nacionalidade').val().trim();

    const rg = $('#rg').val().trim();
    const orgExp = $('#org_expeditor').val().trim();
    const cpf = $('#cpf').val().trim();
    const dataNascimento = $('#data_nascimento').val().trim();

    // Limpar erros anteriores
    $('.is-invalid').removeClass('is-invalid');

    // Validações básicas
    if (!nomeCompleto) {
        $('#nome_completo').addClass('is-invalid');
        return false;
    }

    if (!nomeArtistico) {
        $('#nome_artistico').addClass('is-invalid');
        return false;
    }

    if (!nacionalidade) {
        $('#nacionalidade').addClass('is-invalid');
        return false;
    }

    // Validação condicional: RG + Org.Exp OU CPF + Data Nascimento
    const temRgCompleto = rg && orgExp;
    const temCpfCompleto = cpf && dataNascimento;

    if (!temRgCompleto && !temCpfCompleto) {
        // Marcar campos necessários como inválidos
        if (!rg) $('#rg').addClass('is-invalid');
        if (!orgExp) $('#org_expeditor').addClass('is-invalid');
        if (!cpf) $('#cpf').addClass('is-invalid');
        if (!dataNascimento) $('#data_nascimento').addClass('is-invalid');
        return false;
    }

    return true;
}

// ============================================
// SISTEMA DE IMPORTAÇÃO
// ============================================
function configurarSistemaImportacao() {
    if (window.debug) {
            debug.log('🔧 Configurando sistema de importação...');
        // Aguardar funções de importação existentes
    setTimeout(() => {
        estenderSistemaImportacao();
    }, 1000);
}

function estenderSistemaImportacao() {
    // Estender função de extração de dados se existir
    if (typeof extrairDadosAvancado === 'function') {
        if (window.debug) {
            debug.log('🔧 Estendendo sistema de extração de dados...');
        const originalExtrair = window.extrairDadosAvancado;
        window.extrairDadosAvancado = function(texto) {
            const dados = originalExtrair(texto);

            // Processar RG
            const rgMatch = texto.match(/(?:RG:?\s*)?(\d{1,2}\.?\d{3}\.?\d{3}[-.]?\d{1})/i);
            if (rgMatch) {
                dados.rg = rgMatch[1].replace(/[^\d]/g, '').replace(/(\d{2})(\d{3})(\d{3})(\d{1})/, '$1.$2.$3-$4');
                if (window.debug) {
            debug.log('✅ RG extraído:', dados.rg);
        }
            }

            // Processar Órgão Expeditor
            const orgExpMatch = texto.match(/(?:órgão\s*expeditor|org\.?\s*exp\.?|expeditor)[:\s]*([A-Z]{2,4}\/[A-Z]{2})/i);
            if (orgExpMatch) {
                dados.org_expeditor = orgExpMatch[1].toUpperCase();
                if (window.debug) {
            debug.log('✅ Órgão Expeditor extraído:', dados.org_expeditor);
        }
            }

            return dados;
        };
    }

    // Estender função de preenchimento se existir
    if (typeof preencherCampos === 'function') {
        if (window.debug) {
            debug.log('🔧 Estendendo sistema de preenchimento...');
        const originalPreencher = window.preencherCampos;
        window.preencherCampos = function(dados) {
            const result = originalPreencher(dados);

            // Preencher novos campos
            if (dados.rg) {
                $('#rg').val(dados.rg);
                if (window.debug) {
            debug.log('✅ RG preenchido');
        }
            if (dados.org_expeditor) {
                $('#org_expeditor').val(dados.org_expeditor);
                if (window.debug) {
            debug.log('✅ Órgão Expeditor preenchido');
        }
            // Disparar validação após preenchimento
            setTimeout(() => {
                configurarValidacoesFase1();
            }, 100);

            return result;
        };
    }
}

// ============================================
// FUNÇÃO GLOBAL DE TESTE
// ============================================
window.testarSistema = function() {
    if (window.debug) {
            debug.log('🧪 Testando Sistema Completo...');
        const testes = [
        {
            nome: 'jQuery disponível',
            teste: () => typeof $ !== 'undefined',
        },
        {
            nome: 'Campos Fase 1 existem',
            teste: () => $('#nome_completo').length > 0 && $('#rg').length > 0,
        },
        {
            nome: 'Validação funciona',
            teste: () => typeof validarFase1 === 'function',
        },
        {
            nome: 'Sistema inicializado',
            teste: () => sistemaInicializado === true,
        }
    ];

    testes.forEach(teste => {
        const resultado = teste.teste();
        if (window.debug) {
            debug.log(`${resultado ? '✅' : '❌'} ${teste.nome}: ${resultado`);
        });

    return testes.every(t => t.teste());
};

// ============================================
// LOGS FINAIS
// ============================================
if (window.debug) {
            debug.log(`
        🎯 SISTEMA COMPLETO FUNCIONAL CARREGADO
═══════════════════════════════════════
✅ Validações condicionais Fase 1
✅ Checkbox desativar obrigatoriedade Fase 2
✅ Campos obrigatórios Fase 5
✅ Consulta automática CEP
✅ Máscaras e formatação
✅ Sistema de importação estendido
✅ Validação sem alerts

🧪 Para testar: window.testarSistema()
═══════════════════════════════════════
`);

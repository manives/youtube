// ✅ DEFINIÇÃO GLOBAL DE DEBUG (Garante compatibilidade e evita crashes em scripts legados)
window.debug = window.debug || {
    log: function() { if (this.enabled) console.log(...arguments); },
    error: function() { console.error(...arguments); },
    warn: function() { console.warn(...arguments); },
    enabled: true // Pode ser controlado via console
};
const debug = window.debug;

// Variáveis globais de créditos (oriundas do bridge window.liberacaoAssets)
window.userCredits = window.userCredits ?? (window.liberacaoAssets?.userCredits || 0);
window.baseAmount = window.liberacaoAssets?.baseAmount || 4;
window.signatureAmount = window.liberacaoAssets?.signatureAmount || 1;

// Função global para formatar em créditos (inteiros)
window.formatarMoeda = function (valor) {
    return `${Math.max(0, Math.round(valor))} crédito(s)`;
};

window.atualizarValores = function () {
    try {
        // Obter referências aos elementos
        const assinaturaDigitalCheckbox = document.getElementById('assinatura-digital');
        const valorAssinaturaDigital = window.signatureAmount;

        // Obter valores base com validação
        let valorBase = window.valorOriginalTaxa;
        if (isNaN(valorBase)) {
            if (window.debug) debug.error('Valor base inválido:', window.valorOriginalTaxa);
            valorBase = window.liberacaoAssets?.paymentFallback || 15.00;
        }

        // Recuperar informações do cupom do sessionStorage
        const cupomInfo = JSON.parse(sessionStorage.getItem('cupomInfo') || '{}');
        if (window.debug) debug.log('Informações do cupom:', cupomInfo);

        // Calcular valor total dos produtos antes do desconto
        const temAssinaturaDigital = (assinaturaDigitalCheckbox && assinaturaDigitalCheckbox.checked);
        const valorProdutos = valorBase + (temAssinaturaDigital ? valorAssinaturaDigital : 0);
        if (window.debug) debug.log('Valor total dos produtos:', valorProdutos);

        // Calcular valor do desconto baseado nas informações do cupom
        let valorDesconto = 0;
        let textoDesconto = '- 0 crédito(s)'; // Inicializa com 0 créditos
        if (cupomInfo && cupomInfo.id) {
            if (cupomInfo.percentual_desconto > 0) {
                valorDesconto = (valorProdutos * cupomInfo.percentual_desconto) / 100;
                textoDesconto = '- ' + cupomInfo.percentual_desconto + '%';
            } else if (cupomInfo.valor_desconto > 0) {
                valorDesconto = Math.min(cupomInfo.valor_desconto, valorProdutos); // Não permitir desconto maior que o valor total
                textoDesconto = '- ' + valorDesconto + ' crédito(s)';
            }
        }

        // Log dos valores antes do cálculo
        if (window.debug) debug.log('Valores para cálculo:', {
            valorProdutos,
            valorDesconto,
            cupomInfo,
            textoDesconto,
            valorOriginalTaxa: window.valorOriginalTaxa,
            valorAssinaturaDigital
        });

        // Calcular total com validação
        const total = Math.max(0, valorProdutos - valorDesconto);

        if (isNaN(total)) {
            if (window.debug) debug.error('Total calculado é NaN:', {
                valorBase,
                valorAssinaturaDigital: assinaturaDigitalCheckbox.checked ? valorAssinaturaDigital : 0,
                valorDesconto,
                total
            });
            throw new Error('Total calculado é NaN');
        }

        // Log do total calculado
        if (window.debug) debug.log('Total calculado:', {
            total,
            valorBase,
            valorAssinaturaDigital: (assinaturaDigitalCheckbox && assinaturaDigitalCheckbox.checked) ? valorAssinaturaDigital : 0,
            valorDesconto
        });

        // Sincronizar container dinamico
        const valorAssinaturaDigitalParaResumo = (assinaturaDigitalCheckbox && assinaturaDigitalCheckbox.checked) ? valorAssinaturaDigital : 0;
        const prefixoResumo = (assinaturaDigitalCheckbox && assinaturaDigitalCheckbox.checked) ? '+' : '';

        const $assinaturaTag = $('#valor-assinatura-digital');
        const $descontoTag = $('#valor-desconto-cupom');

        // Aplicar classes base
        $assinaturaTag.addClass('lf-resume-tag');
        $descontoTag.addClass('lf-resume-tag lf-tag-red-dashed');

        // Atualizar hidden input para que o pagamento-B.js leia o valor correto
        if ($('#valor_desconto_final').length) {
            $('#valor_desconto_final').val(valorDesconto);
        }

        if (typeof atualizarResumoLiberacao === 'function') {
            atualizarResumoLiberacao();
        } else {
            $('#valor-subtotal').text(window.formatarMoeda(valorBase));

            // Alternar classes baseado no estado da assinatura
            if (assinaturaDigitalCheckbox && assinaturaDigitalCheckbox.checked) {
                $assinaturaTag.removeClass('lf-tag-red-dashed').addClass('lf-tag-gold-glow');
            } else {
                $assinaturaTag.removeClass('lf-tag-gold-glow').addClass('lf-tag-red-dashed');
            }
            
            $assinaturaTag.text(prefixoResumo + window.formatarMoeda(valorAssinaturaDigitalParaResumo));
        }

        $descontoTag.text(textoDesconto);

        $('#valor-total').text(window.formatarMoeda(total));

        // Salvar valores no sessionStorage
        const valoresParaSalvar = {
            valorFinalPagamento: total,
            valorOriginalTaxa: valorBase,
            valorAssinaturaDigital: (assinaturaDigitalCheckbox && assinaturaDigitalCheckbox.checked) ? valorAssinaturaDigital : 0,
            valorDesconto: valorDesconto,
            valorProdutos: valorProdutos
        };

        Object.entries(valoresParaSalvar).forEach(([chave, valor]) => {
            if (!isNaN(valor)) {
                sessionStorage.setItem(chave, valor.toString());
            }
        });

        if (window.debug) debug.log('Valores atualizados com sucesso:', valoresParaSalvar);

        return total;
    } catch (erro) {
        if (window.debug) debug.error('Erro ao atualizar valores:', erro);
        Swal.fire({ icon: 'error', title: 'Erro', text: 'Ocorreu um erro ao calcular os valores. Por favor, recarregue a página.', confirmButtonText: 'OK' });
        return 0;
    }
};

// Função para controlar assinatura digital
document.addEventListener('DOMContentLoaded', function () {
    const assinaturaDigitalCheckbox = document.getElementById('assinatura-digital');
    const valorAssinaturaDigital = window.signatureAmount;

    if (window.debug) debug.log('Valores iniciais UI:', {
        valorAssinaturaDigital,
        valorOriginalTaxa: window.valorOriginalTaxa
    });

    if (assinaturaDigitalCheckbox) {
        assinaturaDigitalCheckbox.addEventListener('change', function (event) {
            if (window.debug) debug.log('Checkbox de assinatura digital alterado:', { checked: event.target.checked });
            const label = document.querySelector('label[for="assinatura-digital"]');
            if (label) {
                if (event.target.checked) {
                    label.classList.add('fw-bold', 'text-warning'); // Usando classes em vez de style inline
                } else {
                    label.classList.remove('fw-bold', 'text-warning');
                }
            }
            window.atualizarValores();
            if (typeof atualizarResumoLiberacao === 'function') atualizarResumoLiberacao();
            
            // Gravar em sessionStorage para manter o estado em caso de recarregamento da página
            sessionStorage.setItem('assinaturaDigitalSelecionada', event.target.checked ? 'true' : 'false');
        });
    }

    // Controle para Música Instrumental
    const isInstrumentalCheckbox = document.getElementById('is_instrumental');
    if (isInstrumentalCheckbox) {
        isInstrumentalCheckbox.addEventListener('change', function(e) {
            const isChecked = e.target.checked;
            const letraMusica = document.getElementById('letra_musica');
            const letraAsterisk = document.getElementById('letra_asterisk');
            const letraOptionalText = document.getElementById('letra_optional_text');

            if (isChecked) {
                letraMusica.removeAttribute('required');
                if (letraAsterisk) letraAsterisk.style.display = 'none';
                if (letraOptionalText) letraOptionalText.style.display = 'inline';
            } else {
                letraMusica.setAttribute('required', 'required');
                if (letraAsterisk) letraAsterisk.style.display = 'inline';
                if (letraOptionalText) letraOptionalText.style.display = 'none';
            }
        });
    }

    window.atualizarValores();
});

// Adicionar evento de clique unificado em todos os botões de Novo Contrato
document.addEventListener('DOMContentLoaded', function () {
    // Se a URL indicar um "Novo Contrato" (reset), limpar todos os inputs para evitar auto-fill do navegador
    if (window.location.search.includes('v=reset_') || window.location.search.includes('reset=') || window.location.search.includes('cb=')) {
        if (window.debug) debug.log('🧹 [NOVO CONTRATO] Limpando campos do formulário para evitar auto-fill do navegador');
        
        setTimeout(() => {
            window.isClearingForm = true; // Impede validações em background durante a limpeza
            // Limpa inputs de texto, selects e textareas (exceto hidden)
            $('input:not([type="hidden"]), select, textarea').val('');
            // Limpa checkboxes e radios
            $('input[type="checkbox"], input[type="radio"]').prop('checked', false);
            
            // Restaurar defaults obrigatórios da Fase 4
            $('#tipo_liberacao').val('Simples sem ônus');
            $('#vigencia_liberacao').val('12');
            $('#formato_disponibilidade').val('Todos (físicos e digitais)');
            
            // Remove classes de erro diretamente
            $('.is-invalid, .is-valid').removeClass('is-invalid is-valid');
            $('.invalid-feedback, .error-message').hide();
            
            // Se existir a função limparCamposFormulario do limpar-cache-storage.js, chama
            if (typeof window.limparCamposFormulario === 'function') {
                window.limparCamposFormulario();
            }
            if (typeof window.limparMensagens === 'function') {
                window.limparMensagens();
            }
            
            setTimeout(() => { window.isClearingForm = false; }, 2000); // Restaura após 2 segundos
        }, 150);
    }

    $(document).on('click', '.btn-novo-contrato', function (e) {
        if (window.debug) debug.log('Botão Novo Contrato detectado, disparando reset absoluto...');
        if (typeof window.doLfNewContract === 'function') {
            window.doLfNewContract();
        } else {
            sessionStorage.clear();
            localStorage.clear();
            window.location.reload();
        }
    });
});

function gerarContratoInline(forceDemo = false) {
    if (window.debug) debug.log('Função gerarContratoInline chamada' + (forceDemo ? ' (modo demo forçado)' : ''));

    // Preservar valores importantes do storage
    const pagamentoRealizadoValue = sessionStorage.getItem('pagamentoRealizado') || localStorage.getItem('pagamentoRealizado');
    const currentOrderIdValue = sessionStorage.getItem('currentOrderId') || localStorage.getItem('currentOrderId');

    // Desabilitar botões de geração e alterar texto para "Gerando..."
    const $btnContrato = $('#btn-gerar-contrato-demo, #btn-gerar-contrato');
    const originalHtml = $btnContrato.html() || '<i class="fas fa-file-contract"></i> Gerar Contrato';
    $btnContrato.prop('disabled', true).html('<i class="fas fa-spinner fa-spin me-2"></i> Gerando...');

    // Salvar estado original para restauração
    window.btnContratoOriginalHtml = originalHtml;

    if (pagamentoRealizadoValue === 'true') {
        sessionStorage.setItem('pagamentoRealizado', 'true');
        localStorage.setItem('pagamentoRealizado', 'true');
        window.pagamentoRealizado = true;
    }
    if (currentOrderIdValue) {
        sessionStorage.setItem('currentOrderId', currentOrderIdValue);
        localStorage.setItem('currentOrderId', currentOrderIdValue);
        window.currentOrderId = currentOrderIdValue;
    }

    window.cupomAplicadoInfo = null;
    window.valorFinalComDesconto = null;
    window.contratoGerado = false;
    window.contratoDownload = false;

    if (typeof window.pagamentoRealizado === 'undefined') window.pagamentoRealizado = false;
    if (typeof window.currentOrderId === 'undefined') window.currentOrderId = '';

    const overlayHtml = `
        <div class="lf-overlay-content">
            <div class="spinner-border text-light mb-4 lf-spinner-3rem" role="status">
                <span class="visually-hidden">Carregando...</span>
            </div>
            <h4 class="mb-2 fw-700 text-white" style="font-family: 'Outfit', sans-serif; font-size: 24px; letter-spacing: -0.5px;">
                Estamos preparando sua prévia
            </h4>
            <p class="mb-0 opacity-75 fw-400" style="font-family: 'Outfit', sans-serif; font-size: 16px;">
                Por favor, aguarde alguns segundos enquanto organizamos tudo para você...
            </p>
        </div>
    `;

    if ($('#pageOverlay').length) {
        $('#pageOverlay').show().html(overlayHtml);
    } else {
        $('body').append(`<div id="pageOverlay" class="lf-overlay-full-fixed">${overlayHtml}</div>`);
    }

    try {
        const percentualPrincipal = $('#compositores_existentes .composer-item:first-child .percentage-badge').text();
        $('#percentual_cedido').val(percentualPrincipal.replace('%', ''));
    } catch (e) { if (window.debug) debug.error('Erro ao atualizar percentual cedido:', e); }

    const isGeracaoCompleta = !forceDemo && (sessionStorage.getItem('pagamentoRealizado') === 'true' || localStorage.getItem('pagamentoRealizado') === 'true' || window.pagamentoRealizado === true);
    const contratoUrl = isGeracaoCompleta ? '/gerar-contrato-completo' : '/gerar-contrato-demo';

    if (isGeracaoCompleta && (!window.currentOrderId || window.currentOrderId === '')) {
        $('#pageOverlay').hide();
        if (typeof window.restaurarEstadoBotaoGeracao === 'function') window.restaurarEstadoBotaoGeracao();
        Swal.fire({ icon: 'error', title: 'Erro', text: 'Código de transação não identificado. Recarregue a página.' });
        return;
    }

    // Coletar compositores
    function getCompositoresLocal() {
        const compositores = [];
        let principal = null;
        try { principal = JSON.parse(sessionStorage.getItem('compositorPrincipal')); } catch (e) {}
        if (!principal) {
            const dom = $('#compositores_existentes .composer-item').first();
            if (dom.length) principal = { nome: dom.find('#compositor_principal_nome').text().trim() || $('#nome_artistico').val(), percentual: dom.find('.percentage-badge').text().replace('%', '').trim() };
        }
        if (principal) compositores.push({ nome_artistico: principal.nome, percentual: principal.percentual });
        $('#compositores_existentes .composer-item').each(function (i) {
            if (i > 0) {
                const nome = $(this).find('.composer-name').text().trim();
                const percentual = $(this).find('.percentage-badge').text().replace('%', '').trim();
                compositores.push({ nome_artistico: nome, percentual: percentual });
            }
        });
        return compositores;
    }

    function getClausulasLocal() {
        const clausulas = [];
        $('#clausulas_existentes .composer-item').each(function () {
            const t = $(this).find('p').first().text().trim() || $(this).text().trim();
            if (t) clausulas.push(t);
        });
        return clausulas;
    }

    if (typeof window.limparCamposEnderecoSeDesabilitado === 'function') window.limparCamposEnderecoSeDesabilitado();

    function obterCronogramaLocal() {
        if (typeof window.obterCronogramaAtual === 'function') return window.obterCronogramaAtual();
        return [];
    }

    const dadosEnvio = {
        _token: $('meta[name="csrf-token"]').attr('content'),
        nome: $('#nome_completo').val(),
        artistico: $('#nome_artistico').val(),
        cpf: $('#cpf').val() || null,
        rg: $('#rg').val() || null,
        org_expeditor: $('#org_expeditor').val() || null,
        data_nascimento: $('#data_nascimento').val() || null,
        email: $('#email').val(),
        telefone: $('#telefone').val(),
        whatsapp: $('#whatsapp').val(),
        redes_sociais: $('#redes_sociais').val(),
        favorecido_nome: $('#favorecido_nome').val() || '',
        favorecido_chave_pix: $('#favorecido_chave_pix').val() || '',
        favorecido_num_parcelas: $('#favorecido_num_parcelas').val() || '',
        favorecido_data_primeira: $('#favorecido_data_primeira').val() || '',
        valor_onus: $('#valor_onus').val() || '',
        favorecido_cronograma: JSON.stringify(obterCronogramaLocal()),
        logradouro: $('#logradouro').val(),
        numero: $('#numero').val(),
        bairro: $('#bairro').val(),
        cidade: $('#cidade').val(),
        uf: $('#estado').val(),
        cep: $('#cep').val(),
        artistaCompleto: $('#artista_nome_completo').val(),
        artistaNome: $('#artista_nome_artistico').val(),
        artistaCpf: $('#artista_cpf').val(),
        artistaNascimento: $('#artista_data_nascimento').val(),
        artistaEndereco: $('#artista_logradouro').val(),
        artistaNumero: $('#artista_numero').val(),
        artistaBairro: $('#artista_bairro').val(),
        artistaComplemento: $('#artista_complemento').val(),
        artistaCidade: $('#artista_cidade').val(),
        artistaUf: $('#artista_estado').val(),
        artistaCep: $('#artista_cep').val(),
        artistaEmail: $('#artista_email').val(),
        artistaTelefone: $('#artista_telefone').val(),
        responsavelNomeCompleto: $('#responsavel_nome_completo').val(),
        responsavelCpf: $('#responsavel_cpf').val(),
        responsavelDataNascimento: $('#responsavel_data_nascimento').val(),
        responsavelEndereco: $('#responsavel_logradouro').val(),
        responsavelNumero: $('#responsavel_numero').val(),
        responsavelBairro: $('#responsavel_bairro').val(),
        responsavelComplemento: $('#responsavel_complemento').val(),
        responsavelCidade: $('#responsavel_cidade').val(),
        responsavelUf: $('#responsavel_estado').val(),
        responsavelCep: $('#responsavel_cep').val(),
        responsavelEmail: $('#responsavel_email').val(),
        responsavelTelefone: $('#responsavel_telefone').val(),
        artistaEResponsavel: window.artistaEResponsavel ? '1' : '0',
        tituloMusica: $('#titulo_musica').val(),
        tipoLiberacao: $('#tipo_liberacao').val(),
        formatoDisponibilidade: $('#formato_disponibilidade').val(),
        vigenciaLiberacao: $('#vigencia_liberacao').val(),
        percentualCedido: $('#percentual_cedido').val(),
        valorOnus: $('#valor_onus').val(),
        letraMusica: $('#letra_musica').val(),
        is_instrumental: $('#is_instrumental').is(':checked') ? 1 : 0,
        external_releases_count: $('#external_releases_count').val() || 0,
        compositores: JSON.stringify(getCompositoresLocal()),
        clausulas: JSON.stringify(getClausulasLocal()),
        order_id: window.currentOrderId || ''
    };

    $.ajax({
        url: contratoUrl,
        type: 'POST',
        data: dadosEnvio,
        headers: { 'X-CSRF-TOKEN': $('meta[name="csrf-token"]').attr('content') },
        success: function (resp) {
            // Restaurar botão
            $('#btn-gerar-contrato-demo, #btn-gerar-contrato').prop('disabled', false).html(window.btnContratoOriginalHtml || '<i class="fas fa-file-contract"></i> Gerar Contrato');
            
            if (typeof window.restaurarEstadoBotaoGeracao === 'function') window.restaurarEstadoBotaoGeracao();
            $('#pageOverlay').hide();
            if (resp.contracts_count !== undefined) $('.contracts-count').text(resp.contracts_count);
            if (resp.success) {
                const pdfUrl = resp.file_url;
                const isMobile = window.innerWidth <= 768;
                $('#contratoPreview').html(isMobile ? `
                    <div class="lf-pdf-container">
                        <i class="fas fa-file-pdf mb-4" class="lf-pdf-icon"></i>
                        <h4 class="mb-3">Contrato Gerado!</h4>
                        <a href="${pdfUrl}" target="_blank" class="btn btn-primary btn-lg mb-3" class="lf-w-100-max-300">Visualizar PDF</a>
                        <a href="${pdfUrl}" download class="btn btn-success btn-lg" class="lf-w-100-max-300">Baixar PDF</a>
                    </div>
                ` : `<embed width="100%" height="100%" src="${pdfUrl}" type="application/pdf" class="border-0">`);

                $('#downloadContrato').attr('href', pdfUrl).attr('download', resp.file_name);
                if (isGeracaoCompleta) { $('#enviarEmailContrato').show(); $('#contratoModalLabel').text('Contrato de Liberação'); }
                else { if (isMobile) $('#enviarEmailContrato').show(); else $('#enviarEmailContrato').hide(); $('#contratoModalLabel').text('Contrato de Liberação - Versão Demo'); }

                $('.modal-backdrop').remove();
                const m = new bootstrap.Modal(document.getElementById('contratoModal'));
                m.show();
            } else {
                Swal.fire({ icon: 'error', title: 'Erro', text: resp.message || 'Erro ao processar.' });
            }
        },
        error: function (xhr) {
            // Restaurar botão
            $('#btn-gerar-contrato-demo, #btn-gerar-contrato').prop('disabled', false).html(window.btnContratoOriginalHtml || '<i class="fas fa-file-contract"></i> Gerar Contrato');
            
            if (typeof window.restaurarEstadoBotaoGeracao === 'function') window.restaurarEstadoBotaoGeracao();
            $('#pageOverlay').hide();
            Swal.fire({ icon: 'error', title: 'Erro', text: xhr.responseJSON?.message || 'Erro de comunicação.' });
        }
    });
}

// Override: usar Inputmask
applyMask = function(inputEl, iso){
    if (typeof phoneMasks === 'undefined') return;
    const raw = phoneMasks[iso] || phoneMasks['default'] || '';
    inputEl.setAttribute('placeholder', raw);
    if (typeof toInputmaskFormat !== 'function') return;
    const imMask = toInputmaskFormat(raw);
    if (!imMask) return;
    try {
        if (window.Inputmask) {
            try { window.Inputmask.remove(inputEl); } catch(_){}
            new window.Inputmask(imMask, { showMaskOnHover:false, showMaskOnFocus:true, jitMasking:true }).mask(inputEl);
        } else if (window.jQuery && jQuery.fn.inputmask) {
            jQuery(inputEl).inputmask(imMask, { showMaskOnHover:false, showMaskOnFocus:true, jitMasking:true });
        }
    } catch (e) {}
}

window.doLfLogout = function() {
    const keys = ['pagamentoRealizado', 'currentOrderId', 'cupomInfo', 'cupomAplicado', 'assinaturaDigitalValidada', 'lfSkipSplash', 'compositorPrincipal', 'valorFinalPagamento', 'ultimoPassoAtivo'];
    keys.forEach(k => { sessionStorage.removeItem(k); localStorage.removeItem(k); });
    const f = document.getElementById('lf-logout-form');
    if (f) f.submit();
    else {
        const lf = document.createElement('form'); lf.method = 'POST'; lf.action = '/hitmaker/auth/logout';
        const t = document.createElement('input'); t.type = 'hidden'; t.name = '_token'; t.value = $('meta[name="csrf-token"]').attr('content');
        lf.appendChild(t); document.body.appendChild(lf); lf.submit();
    }
};

window.lfSafeNavigate = function(forceReset = false) {
    let isDirty = false;
    const checkKeys = ['nome_completo', 'titulo_musica', 'letra_musica'];
    for (const k of checkKeys) if (sessionStorage.getItem(k)) { isDirty = true; break; }
    if (!isDirty && document.getElementById('nome_completo')?.value.trim()) isDirty = true;

    if (isDirty) {
        Swal.fire({ title: 'Atenção', text: 'Descartar dados atuais?', icon: 'warning', showCancelButton: true, confirmButtonText: 'Sim', cancelButtonText: 'Não' }).then(r => { if (r.isConfirmed) executeResetFlow(); });
    } else executeResetFlow();
};

function executeResetFlow() {
    // Exibir preload premium solicitado pelo usuário
    Swal.fire({
        title: 'Preparando tudo...',
        text: 'Aguarde enquanto organizamos seu novo ambiente de contrato.',
        allowOutsideClick: false,
        didOpen: () => {
            Swal.showLoading();
        }
    });

    // Limpeza absoluta de estado (Força Bruta)
    sessionStorage.clear();
    localStorage.clear();
    
    // Pequeno delay proposital para o usuário perceber a "preparação"
    setTimeout(() => {
        const baseUrl = window.location.origin;
        // Adicionar flag de reset na URL para maior segurança contra cache
        window.location.href = baseUrl + '/?v=reset_' + Math.floor(Math.random() * 999999);
    }, 1200);
}

window.doLfNewContract = () => window.lfSafeNavigate(true);
window.gerarContratoInline = gerarContratoInline;

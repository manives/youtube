<script>
// Usar delegação de eventos para garantir que funcione mesmo com elementos carregados dinamicamente
$(document).ready(function() {
    debug.log('🚀 [FASE 11] Inicializando event listeners dos botões...');

    // Usar event delegation para garantir que os eventos funcionem
    $(document).off('click', '#btn-compartilhar-pos-pagamento');
    $(document).off('click', '#btn-salvar-dados-pos-pagamento');
    $(document).off('click', '#btn-novo-contrato-central');

    // Botão Compartilhar Informações
    $(document).on('click', '#btn-compartilhar-pos-pagamento', function(e) {
        e.preventDefault();
        e.stopPropagation();
        debug.log('🔗 [FASE 11] Compartilhar informações clicado');

        // Primeiro modal: Confirmação de salvamento
        Swal.fire({
            html: `
                <div class="lf-modal-success-container">
                    <div class="lf-modal-success-icon-wrap">
                        <div class="lf-modal-success-icon-inner">
                            <i class="fas fa-check" class="lf-modal-success-icon"></i>
                        </div>
                    </div>

                    <h3 class="lf-modal-success-title">
                        <i class="fas fa-check-circle" class="lf-modal-success-icon-inline"></i>
                        Dados do Parceiro Salvos
                    </h3>

                    <p class="lf-modal-success-subtitle">
                        <i class="fas fa-check-circle" class="me-2"></i>
                        Dados de parceiro salvos com sucesso!
                    </p>

                    <p class="lf-modal-success-text">
                        As informações do parceiro foram salvas e estão disponíveis para compartilhamento.
                    </p>

                    <div class="lf-alert-blue-box">
                        <div class="fw-bold text-primary mb-1">
                            <i class="fas fa-info-circle" class="me-2"></i>
                            Incluído: Dados das Fases 4-9 (Licenciamento, Artista, Responsável, Letra, Cláusulas e Composição)
                        </div>
                    </div>

                    <div class="lf-alert-green-box">
                        <div class="fw-bold text-success">
                            <i class="fas fa-share-alt" class="me-2"></i>
                            Dica: Compartilhe este JSON com o parceiro para que ele possa importar os dados
                        </div>
                    </div>
                </div>
            `,
            showConfirmButton: true,
            confirmButtonText: 'Entendi',
            confirmButtonColor: '#6c5ce7',
            allowOutsideClick: false,
            customClass: {
                popup: 'swal-wide-popup',
                confirmButton: 'swal-confirm-button'
            }
        }).then((result) => {
            if (result.isConfirmed) {
                // Segundo modal: Exportar dados
                mostrarModalExportarDados();
            }
        });
    });

    // Botão Salvar Meus Dados
    $(document).on('click', '#btn-salvar-dados-pos-pagamento', function(e) {
        e.preventDefault();
        e.stopPropagation();
        debug.log('💾 [FASE 11] Salvar dados pessoais clicado');

        // Primeiro modal: Confirmação de salvamento de dados pessoais
        Swal.fire({
            html: `
                <div class="lf-modal-success-container">
                    <div class="lf-modal-success-icon-wrap">
                        <div class="lf-modal-success-icon-inner">
                            <i class="fas fa-check" class="lf-modal-success-icon"></i>
                        </div>
                    </div>

                    <h3 class="lf-modal-success-title">
                        <i class="fas fa-check-circle" class="lf-modal-success-icon-inline"></i>
                        Dados Pessoais Salvos
                    </h3>

                    <p class="lf-modal-success-subtitle">
                        <i class="fas fa-check-circle" class="me-2"></i>
                        Dados salvos com sucesso!
                    </p>

                    <p class="lf-modal-success-text">
                        Suas informações pessoais foram salvas no navegador e estão disponíveis para reutilização.
                    </p>

                    <div class="lf-alert-blue-box">
                        <div class="fw-bold text-primary mb-1">
                            <i class="fas fa-info-circle" class="me-2"></i>
                            Incluído: Dados Pessoais, Endereço e Contato das Fases 1-3
                        </div>
                    </div>

                    <div class="lf-alert-green-box">
                        <div class="fw-bold text-success">
                            <i class="fas fa-lightbulb" class="me-2"></i>
                            Dica: Use o botão "Meus Dados" na Fase 1 para importar estes dados em um novo contrato
                        </div>
                    </div>
                </div>
            `,
            showConfirmButton: true,
            confirmButtonText: 'Entendi',
            confirmButtonColor: '#6c5ce7',
            allowOutsideClick: false,
            customClass: {
                popup: 'swal-wide-popup',
                confirmButton: 'swal-confirm-button'
            }
        }).then((result) => {
            if (result.isConfirmed) {
                // Segundo modal: Exportar dados pessoais
                mostrarModalExportarDadosPessoais();
            }
        });
    });

    // Botão Novo Contrato - FUNCIONALIDADE ORIGINAL DA MAIN
    $(document).on('click', '#btn-novo-contrato-central', function(e) {
        e.preventDefault();
        e.stopPropagation();
        debug.log('🆕 [FASE 11] Novo contrato clicado');

        // Limpar dados de sessão que podem causar problemas
        sessionStorage.clear();
        localStorage.removeItem('dadosUsuarioLiberacao');
        localStorage.removeItem('cupomAplicado');

        // ✅ Limpar flag de pular CEP após importação
        window.pularConsultaCepPosImportacao = false;
        localStorage.removeItem('pularConsultaCepPosImportacao');

        // Limpar qualquer modal backdrop que possa existir
        $('.modal-backdrop').remove();
        $('body').removeClass('modal-open');
        $('body').css('overflow', '');
        $('body').css('padding-right', '');

        // Garantir que o layout seja resetado antes do reload
        $('body').attr('style', '');
        $('html').css('overflow', '');

        // Mostrar feedback visual
        $(this).html('<i class="fas fa-spinner fa-spin me-2"></i>Iniciando novo contrato...');
        $(this).prop('disabled', true);

        // Gerar valor randômico para forçar atualização do cache
        const randomValue = Math.floor(Math.random() * 999999) + 1;
        const baseUrl = '/';
        const newUrl = `${baseUrl}?${randomValue.toString().padStart(6, '0')}`;

        debug.log(`🔄 Redirecionando para: ${newUrl}`);

        // Recarregar com URL randômica para forçar cache refresh
        setTimeout(() => {
            window.location.href = newUrl;
        }, 1000);
    });

    // Verificar botões após delay
    setTimeout(function() {
        const botoes = ['#btn-compartilhar-pos-pagamento', '#btn-salvar-dados-pos-pagamento', '#btn-novo-contrato-central', '#btn-gerar-contrato-pos-pagamento'];
        botoes.forEach(seletor => {
            const botao = $(seletor);
            if (botao.length > 0) {
                debug.log(`✅ [FASE 11] Botão ${seletor} encontrado`);
            } else {
                debug.warn(`❌ [FASE 11] Botão ${seletor} NÃO encontrado`);
            }
        });
        debug.log('✅ [FASE 11] Event listeners configurados com sucesso!');
    }, 1000);
});

// Função global para gerar contrato com preloader (para onclick inline)
window.gerarContratoComPreloader = function() {
    debug.log('🔄 [PRELOADER] Acionando preloader para btn-gerar-contrato-pos-pagamento');

    const btnGerar = document.getElementById('btn-gerar-contrato-pos-pagamento');
    if (!btnGerar) {
        debug.error('❌ [PRELOADER] Botão gerar contrato não encontrado');
        return;
    }

    const btnText = btnGerar.querySelector('.btn-text');
    const btnSpinner = btnGerar.querySelector('.btn-spinner');

    // ✅ FEEDBACK IMEDIATO NO BOTÃO (sempre funciona)
    debug.log('🎯 [PRELOADER] Aplicando feedback imediato no botão...');
    if (btnText && btnSpinner) {
        btnText.style.display = 'none';
        btnSpinner.style.display = 'inline-block';
        btnGerar.disabled = true;
        btnGerar.style.opacity = '0.7';
        btnGerar.style.cursor = 'not-allowed';
        debug.log('✅ [PRELOADER] Botão atualizado - feedback visual ativo');
    }

    // ✅ CRIAR OVERLAY FORÇADO (método mais robusto)
    debug.log('🎯 [PRELOADER] Criando overlay forçado...');

    // Remover overlay existente para evitar conflitos
    const existingOverlay = document.getElementById('pageOverlay');
    if (existingOverlay) {
        existingOverlay.remove();
        debug.log('🗑️ [PRELOADER] Overlay anterior removido');
    }

    // Criar novo overlay com força bruta
    const forceOverlay = document.createElement('div');
    forceOverlay.id = 'pageOverlay';
    forceOverlay.className = 'lf-overlay-full-fixed';

    forceOverlay.innerHTML = `
        <div class="lf-modal-generating-container">
            <div class="lf-modal-generating-spinner"></div>
            <h3 class="fs-24 fw-600 mb-2">🎯 Gerando Contrato</h3>
            <p class="fs-16 op-09 mb-1">Por favor, aguarde enquanto preparamos seu contrato...</p>
            <small class="fs-14 op-07">Este processo pode levar alguns segundos</small>
        </div>
        <style>
            @keyframes spin {
                0% { transform: rotate(0deg); }
                100% { transform: rotate(360deg); }
            }
        </style>
    `;

    // Adicionar ao body com força máxima
    document.body.appendChild(forceOverlay);

    // Force refresh para garantir renderização
    setTimeout(() => {
        forceOverlay.style.display = 'flex';
        debug.log('✅ [PRELOADER] Overlay forçado criado e exibido');
    }, 10);

    // Chamar a função original de geração
    if (typeof gerarContratoInline === 'function') {
        gerarContratoInline();
    } else {
        debug.error('❌ [PRELOADER] Função gerarContratoInline não encontrada');
        // Restaurar estado do botão
        if (btnText && btnSpinner) {
            btnText.style.display = 'inline-block';
            btnSpinner.style.display = 'none';
            btnGerar.disabled = false;
        }
        // Esconder overlay se houve erro
        $('#pageOverlay').hide();
    }
}

// Função auxiliar para restaurar estado do botão de geração
window.restaurarEstadoBotaoGeracao = function() {
    debug.log('🔄 [RESTAURAR] Restaurando estado do botão de geração...');

    const btnGerar = document.getElementById('btn-gerar-contrato-pos-pagamento');
    if (btnGerar) {
        const btnText = btnGerar.querySelector('.btn-text');
        const btnSpinner = btnGerar.querySelector('.btn-spinner');

        if (btnText && btnSpinner) {
            btnText.style.display = 'inline-block';
            btnSpinner.style.display = 'none';
            btnGerar.disabled = false;
            btnGerar.style.opacity = '1';
            btnGerar.style.cursor = 'pointer';
            debug.log('✅ [RESTAURAR] Estado do botão restaurado');
        }
    }

    // ✅ REMOVER OVERLAY FORÇADO
    const overlay = document.getElementById('pageOverlay');
    if (overlay) {
        overlay.remove();
        debug.log('✅ [RESTAURAR] Overlay removido');
    }

    // ✅ FALLBACK: Esconder via jQuery também
    if (typeof $ !== 'undefined' && $('#pageOverlay').length) {
        $('#pageOverlay').hide();
        debug.log('✅ [RESTAURAR] Overlay escondido via jQuery (fallback)');
    }
}

// Função para mostrar modal de exportação de dados pessoais (Fases 1-3)
function mostrarModalExportarDadosPessoais() {
    debug.log('📤 [EXPORTAR] Gerando dados pessoais para exportação...');

    // Coletar dados das fases 1-3 apenas com campos reais dos formulários
    const dadosPessoais = {
        fase1: {
            // Dados Pessoais
            nome_completo: $('#nome_completo').val() || '',
            nome_artistico: $('#nome_artistico').val() || '',
            cpf: $('#cpf').val() || '',
            rg: $('#rg').val() || '',
            org_expeditor: $('#org_expeditor').val() || '',
            data_nascimento: $('#data_nascimento').val() || '',
            nacionalidade: $('#nacionalidade').val() || ''
        },
        fase2: {
            // Endereço
            cep: $('#cep').val() || '',
            logradouro: $('#logradouro').val() || '',
            numero: $('#numero').val() || '',
            complemento: $('#complemento').val() || '',
            bairro: $('#bairro').val() || '',
            cidade: $('#cidade').val() || '',
            estado: $('#estado').val() || ''
        },
        fase3: {
            // Contato
            telefone: $('#telefone').val() || '',
            email: $('#email').val() || '',
            whatsapp: $('#whatsapp').val() || '',
            redes_sociais: $('#redes_sociais').val() || ''
        }
    };

    const jsonFormatado = JSON.stringify(dadosPessoais, null, 2);

    // Gerar nome do arquivo baseado no nome
    const nomeUsuario = $('#nome_completo').val() || $('#nome_artistico').val() || 'usuario';
    const nomeArquivo = `${nomeUsuario.toLowerCase().replace(/\s+/g, '_')}-dados_pessoais.json`;

    // Modal de exportação idêntico à segunda imagem
    Swal.fire({
        title: 'Exportar Dados Salvos',
        html: `
            <div class="lf-copy-container-alt">
                <p class="lf-copy-label">
                    Dados JSON para exportação:
                </p>

                <div class="mb-3">
                    <textarea id="dadosJsonPessoais"
                              class="lf-copy-textarea"
                              readonly>${jsonFormatado}</textarea>
                </div>

                <div class="lf-copy-footer-alt">
                    <button id="btn-copiar-json-pessoal"
                            class="lf-btn-copy-pill">
                        <i class="fas fa-copy" class="me-2"></i>
                        Copiar para Área de Transferência
                    </button>
                    <button id="btn-baixar-json-pessoal"
                            class="lf-btn-download-pill">
                        <i class="fas fa-download" class="me-2"></i>
                        Baixar Dados
                    </button>
                </div>
            </div>
        `,
        showConfirmButton: false,
        showCloseButton: true,
        allowOutsideClick: true,
        width: '520px',
        customClass: {
            popup: 'swal-exportar-popup'
        },
        didOpen: () => {
            // Event listeners para os botões do modal de exportação

            // Botão copiar
            document.getElementById('btn-copiar-json-pessoal').addEventListener('click', function() {
                const textarea = document.getElementById('dadosJsonPessoais');
                textarea.select();
                textarea.setSelectionRange(0, 99999);

                try {
                    // Tentar usando o método moderno primeiro
                    navigator.clipboard.writeText(jsonFormatado).then(() => {
                        // Feedback visual
                        this.innerHTML = '<i class="fas fa-check"></i> Copiado!';
                        this.style.background = '#4caf50';

                        setTimeout(() => {
                            this.innerHTML = '<i class="fas fa-copy"></i> Copiar para Área de Transferência';
                            this.style.background = '#5470f7';
                        }, 2000);

                        debug.log('✅ [EXPORTAR] Dados pessoais copiados para área de transferência');
                    }).catch(() => {
                        // Fallback para método antigo
                        document.execCommand('copy');
                        this.innerHTML = '<i class="fas fa-check"></i> Copiado!';
                        this.style.background = '#4caf50';

                        setTimeout(() => {
                            this.innerHTML = '<i class="fas fa-copy"></i> Copiar para Área de Transferência';
                            this.style.background = '#5470f7';
                        }, 2000);
                    });
                } catch (err) {
                    debug.error('❌ [EXPORTAR] Erro ao copiar dados pessoais:', err);
                    Swal.fire({
                        icon: 'error',
                        title: 'Erro ao copiar',
                        text: 'Erro ao copiar. Tente selecionar o texto manualmente.',
                        confirmButtonText: 'OK'
                    });
                }
            });

            // Botão baixar
            document.getElementById('btn-baixar-json-pessoal').addEventListener('click', function() {
                const blob = new Blob([jsonFormatado], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = url;
                link.download = nomeArquivo;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                URL.revokeObjectURL(url);

                // Feedback visual
                this.innerHTML = '<i class="fas fa-check"></i> Baixado!';
                this.style.background = '#4caf50';

                setTimeout(() => {
                    this.innerHTML = '<i class="fas fa-download"></i> Baixar Dados';
                    this.style.background = '#4caf50';
                }, 2000);

                debug.log('✅ [EXPORTAR] Arquivo JSON de dados pessoais baixado:', nomeArquivo);
            });

            // Também salvar no localStorage para reutilização
            try {
                localStorage.setItem('dadosUsuarioLiberacao', JSON.stringify(dadosPessoais));
                debug.log('✅ [SALVAR] Dados pessoais salvos no localStorage');
            } catch (err) {
                debug.warn('⚠️ [SALVAR] Erro ao salvar no localStorage:', err);
            }
        }
    });
}

// Função para mostrar modal de exportação de dados do parceiro (Fases 4-9)
function mostrarModalExportarDados() {
    debug.log('📤 [EXPORTAR] Gerando dados para exportação...');

    // Coletar dados das fases 4-9 apenas com campos reais dos formulários
    const dadosExportacao = {
        fase4: {
            // 4 - Informações do Licenciamento
            tipo_liberacao: $('#tipo_liberacao').val() || '',
            valor_onus: $('#valor_onus').val() || '',
            vigencia_liberacao: $('#vigencia_liberacao').val() || '',
            formato_disponibilidade: $('#formato_disponibilidade').val() || '',
            data_liberacao: $('#data_liberacao').val() || '',
            // ✅ Dados do Favorecido
            favorecido_nome: $('#favorecido_nome').val() || '',
            favorecido_chave_pix: $('#favorecido_chave_pix').val() || '',
            favorecido_num_parcelas: $('#favorecido_num_parcelas').val() || '',
            favorecido_data_primeira: $('#favorecido_data_primeira').val() || '',
            // ✅ Cronograma de Parcelas (para importação completa)
            favorecido_cronograma: obterCronogramaAtual() || []
        },
        fase5: {
            // 5 - Dados do Artista
            artista_nome_artistico: $('#artista_nome_artistico').val() || '',
            artista_nome_completo: $('#artista_nome_completo').val() || '',
            artista_cpf: $('#artista_cpf').val() || '',
            artista_data_nascimento: $('#artista_data_nascimento').val() || '',
            artista_cep: $('#artista_cep').val() || '',
            artista_logradouro: $('#artista_logradouro').val() || '',
            artista_numero: $('#artista_numero').val() || '',
            artista_complemento: $('#artista_complemento').val() || '',
            artista_bairro: $('#artista_bairro').val() || '',
            artista_cidade: $('#artista_cidade').val() || '',
            artista_estado: $('#artista_estado').val() || '',
            artista_telefone: $('#artista_telefone').val() || '',
            artista_email: $('#artista_email').val() || ''
        },
        fase6: {
            // 6 - Responsável pelo Licenciamento da Obra
            responsavel_nome_completo: $('#responsavel_nome_completo').val() || '',
            responsavel_cpf: $('#responsavel_cpf').val() || '',
            responsavel_data_nascimento: $('#responsavel_data_nascimento').val() || '',
            responsavel_cep: $('#responsavel_cep').val() || '',
            responsavel_logradouro: $('#responsavel_logradouro').val() || '',
            responsavel_numero: $('#responsavel_numero').val() || '',
            responsavel_complemento: $('#responsavel_complemento').val() || '',
            responsavel_bairro: $('#responsavel_bairro').val() || '',
            responsavel_cidade: $('#responsavel_cidade').val() || '',
            responsavel_estado: $('#responsavel_estado').val() || '',
            responsavel_telefone: $('#responsavel_telefone').val() || '',
            responsavel_email: $('#responsavel_email').val() || ''
        },
        fase7: {
            // 7 - Dados da Letra
            titulo_musica: $('#titulo_musica').val() || '',
            letra_musica: $('#letra_musica').val() || ''
        },
        fase8: {
            // 8 - Cláusulas Personalizadas
            clausulas: coletarClausulasExportacao()
        },
        fase9: {
            // 9 - Composição
            compositores: coletarCompositoresExportacao(),
            percentuais_iguais: $('input[name="percentuais_iguais"]:checked').val() === 'sim' ? 'sim' : 'nao'
        }
    };

    const jsonFormatado = JSON.stringify(dadosExportacao, null, 2);

    // Gerar nome do arquivo baseado no nome do artista
    const nomeArtista = $('#artista_nome_artistico').val() || $('#artista_nome_completo').val() || 'tony_neto';
    const nomeArquivo = `${nomeArtista.toLowerCase().replace(/\s+/g, '_')}-meus_dados.json`;

    // Modal de exportação idêntico ao da direita da imagem
    Swal.fire({
        title: 'Exportar Dados do Parceiro',
        html: `
            <div class="lf-copy-container-alt">
                <p class="lf-copy-label">
                    Dados JSON para compartilhamento:
                </p>

                <div class="mb-3">
                    <textarea id="dadosJsonExportacao"
                              class="lf-copy-textarea"
                              readonly>${jsonFormatado}</textarea>
                </div>

                <div class="lf-copy-footer-alt">
                    <button id="btn-copiar-json"
                            class="lf-btn-copy-pill">
                        <i class="fas fa-copy" class="me-2"></i>
                        Copiar para Área de Transferência
                    </button>
                    <button id="btn-baixar-json"
                            class="lf-btn-download-pill">
                        <i class="fas fa-download" class="me-2"></i> Baixar Dados
                    </button>
                </div>
            </div>
        `,
        showConfirmButton: false,
        showCloseButton: true,
        allowOutsideClick: true,
        width: '520px',
        customClass: {
            popup: 'swal-exportar-popup'
        },
        didOpen: () => {
            // Event listeners para os botões do modal de exportação

            // Botão copiar
            document.getElementById('btn-copiar-json').addEventListener('click', function() {
                const textarea = document.getElementById('dadosJsonExportacao');
                textarea.select();
                textarea.setSelectionRange(0, 99999);

                try {
                    // Tentar usando o método moderno primeiro
                    navigator.clipboard.writeText(jsonFormatado).then(() => {
                        // Feedback visual
                        this.innerHTML = '<i class="fas fa-check"></i> Copiado!';
                        this.style.background = '#4caf50';

                        setTimeout(() => {
                            this.innerHTML = '<i class="fas fa-copy"></i> Copiar para Área de Transferência';
                            this.style.background = '#5b73f7';
                        }, 2000);

                        debug.log('✅ [EXPORTAR] Dados copiados para área de transferência');
                    }).catch(() => {
                        // Fallback para método antigo
                        document.execCommand('copy');
                        this.innerHTML = '<i class="fas fa-check"></i> Copiado!';
                        this.style.background = '#4caf50';

                        setTimeout(() => {
                            this.innerHTML = '<i class="fas fa-copy"></i> Copiar para Área de Transferência';
                            this.style.background = '#5b73f7';
                        }, 2000);
                    });
                } catch (err) {
                    debug.error('❌ [EXPORTAR] Erro ao copiar:', err);
                    Swal.fire({
                        icon: 'error',
                        title: 'Erro ao copiar',
                        text: 'Erro ao copiar. Tente selecionar o texto manualmente.',
                        confirmButtonText: 'OK'
                    });
                }
            });

            // Botão baixar
            document.getElementById('btn-baixar-json').addEventListener('click', function() {
                const blob = new Blob([jsonFormatado], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = url;
                link.download = nomeArquivo;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                URL.revokeObjectURL(url);

                // Feedback visual
                this.innerHTML = '<i class="fas fa-check"></i> Baixado!';
                this.style.background = '#4caf50';

                setTimeout(() => {
                    this.innerHTML = '<i class="fas fa-download"></i> Baixar Dados';
                    this.style.background = '#4caf50';
                }, 2000);

                debug.log('✅ [EXPORTAR] Arquivo JSON baixado:', nomeArquivo);
            });
        }
    });
}

// Funções auxiliares para coleta de dados
function coletarCompositoresExportacao() {
    const compositores = [];

    // Primeiro, adicionar o compositor principal se existir
    const compositorPrincipal = $('#compositor_principal_nome').text().trim();
    const percentualPrincipal = $('#compositor-principal .percentage-badge').text().replace('%', '').trim();

    if (compositorPrincipal) {
        compositores.push({
            nome: compositorPrincipal,
            percentual: percentualPrincipal || '0.00'
        });
    }

    // Depois, adicionar os compositores adicionais
    $('#compositores_existentes .composer-item:not(#compositor-principal)').each(function() {
        const textoCompleto = $(this).find('p').text().trim();
        let nome = '';
        let percentual = '';

        // Tentar extrair nome e percentual do texto
        if (textoCompleto.includes(' - ')) {
            const partes = textoCompleto.split(' - ');
            nome = partes[0].trim();

            // Extrair percentual da segunda parte
            const percentualMatch = partes[1].match(/(\d+\.?\d*)%/);
            if (percentualMatch) {
                percentual = percentualMatch[1];
            }
        } else {
            // Fallback: tentar pegar do span
            nome = $(this).find('.composer-name').text().trim();
            const percentualBadge = $(this).find('.percentage-badge').text().trim();
            percentual = percentualBadge.replace('%', '');
        }

        if (nome && percentual) {
            compositores.push({
                nome: nome,
                percentual: percentual
            });
        }
    });

    return compositores;
}

function coletarClausulasExportacao() {
    const clausulas = [];
    $('#clausulas_existentes .composer-item').each(function() {
        let texto = '';

        // Tentar pegar o texto da cláusula
        const paragrafo = $(this).find('p');
        if (paragrafo.length > 0) {
            texto = paragrafo.text().trim();
        } else {
            // Fallback: pegar todo o texto do item
            texto = $(this).text().trim();
        }

        if (texto) {
            clausulas.push(texto);
        }
    });
    return clausulas;
}

// ✅ FUNÇÃO PARA GERAR CRONOGRAMA DE PARCELAS
function gerarCronogramaParcelas() {
    const numParcelas = parseInt($('#favorecido_num_parcelas').val());
    const dataPrimeira = $('#favorecido_data_primeira').val();
    const valorTotal = parseFloat($('#valor_onus').val().replace(/[^\d,]/g, '').replace(',', '.'));

    debug.log('🏦 [PARCELAS] Gerando cronograma MELHORADO:', {
        numParcelas,
        dataPrimeira,
        valorTotal
    });

    // Validações básicas
    if (!numParcelas || !dataPrimeira || !valorTotal || valorTotal <= 0) {
        $('#grid-parcelas').hide();
        $('#tbody-parcelas').empty();
        return;
    }

    // Calcular valor por parcela
    const valorPorParcela = valorTotal / numParcelas;

    // Limpar grid existente
    $('#tbody-parcelas').empty();

    // Parser robusto para datas do input (aceita DD/MM/YYYY e YYYY-MM-DD)
    const parseDataFlex = (str) => {
        if (!str || typeof str !== 'string') return null;
        let dia, mes, ano;
        let m = str.match(/^(\d{2})\/(\d{2})\/(\d{4})$/); // DD/MM/YYYY
        if (m) {
            dia = parseInt(m[1], 10);
            mes = parseInt(m[2], 10) - 1;
            ano = parseInt(m[3], 10);
        } else {
            m = str.match(/^(\d{4})\-(\d{2})\-(\d{2})$/); // YYYY-MM-DD
            if (m) {
                ano = parseInt(m[1], 10);
                mes = parseInt(m[2], 10) - 1;
                dia = parseInt(m[3], 10);
            } else {
                return null;
            }
        }
        return new Date(ano, mes, dia, 12, 0, 0);
    };

    const dataBase = parseDataFlex(dataPrimeira);
    if (!dataBase) {
        debug.warn('❌ [PARCELAS] Data da primeira parcela inválida:', dataPrimeira);
        $('#grid-parcelas').hide();
        $('#tbody-parcelas').empty();
        return;
    }
    const diaPreferido = dataBase.getDate();
    for (let i = 1; i <= numParcelas; i++) {
        // Calcular data de vencimento preservando o dia da primeira parcela,
        // e antecipando para o último dia do mês quando não existir (30/31, fevereiro, etc.)
        const alvoMesIndex = dataBase.getMonth() + (i - 1);
        const alvoAno = dataBase.getFullYear() + Math.floor(alvoMesIndex / 12);
        const alvoMes = ((alvoMesIndex % 12) + 12) % 12;
        const ultimoDiaMes = new Date(alvoAno, alvoMes + 1, 0).getDate();
        const diaVenc = Math.min(diaPreferido, ultimoDiaMes);
        const dataVencimento = new Date(alvoAno, alvoMes, diaVenc);

        // Formatar data para exibição (DD/MM/YYYY)
        const dataFormatada = dataVencimento.toLocaleDateString('pt-BR');

        // ✅ PRIMEIRA PARCELA É EDITÁVEL
        let valorCelula;
        if (i === 1) {
            // Primeira parcela - campo editável
            valorCelula = `
                <div class="d-flex align-items-center justify-content-center">
                    <i class="fas fa-edit text-warning me-2" title="Editável"></i>
                    <input type="number"
                           class="form-control form-control-sm text-center valor-parcela-editavel"
                           data-parcela="1"
                           value="${valorPorParcela.toFixed(2)}"
                           step="0.01"
                           min="0.01"
                           max="${valorTotal}"
                           class="lf-w-120px"
                           title="Clique para editar o valor da entrada">
                </div>
            `;
        } else {
            // Demais parcelas - somente leitura
            const valorFormatado = valorPorParcela.toLocaleString('pt-BR', {
                style: 'currency',
                currency: 'BRL'
            });

            valorCelula = `
                <div class="d-flex align-items-center justify-content-center">
                    <i class="fas fa-dollar-sign text-success me-2"></i>
                    <strong class="valor-parcela-fixo" data-parcela="${i}" data-valor="${valorPorParcela.toFixed(2)}">${valorFormatado}</strong>
                </div>
            `;
        }

        // Criar linha da tabela
        const linha = `
            <tr data-parcela="${i}">
                <td class="text-center">
                    <span class="badge bg-primary">${i}ª</span>
                </td>
                <td>
                    <i class="fas fa-calendar-alt text-primary me-2"></i>
                    ${dataFormatada}
                </td>
                <td class="text-center">
                    ${valorCelula}
                </td>
            </tr>
        `;

        $('#tbody-parcelas').append(linha);
    }

    // Mostrar grid com animação
    $('#grid-parcelas').slideDown(300);

    // ✅ CONFIGURAR EVENTOS DE EDIÇÃO
    configurarEdicaoPrimeiraParcela();

    debug.log(`✅ [PARCELAS] Cronograma MELHORADO gerado: ${numParcelas} parcelas de ${valorPorParcela.toLocaleString('pt-BR', {style: 'currency', currency: 'BRL'})}`);
}

// ✅ FUNÇÃO PARA CONFIGURAR EDIÇÃO DA PRIMEIRA PARCELA
function configurarEdicaoPrimeiraParcela() {
    // Remover eventos anteriores para evitar duplicação
    $(document).off('input change blur', '.valor-parcela-editavel');

    // ✅ EVENTO PARA RECALCULAR DEMAIS PARCELAS
    $(document).on('input change blur', '.valor-parcela-editavel', function() {
        const valorPrimeiraParcela = parseFloat($(this).val()) || 0;
        const numParcelas = parseInt($('#favorecido_num_parcelas').val()) || 1;
        const valorTotal = parseFloat($('#valor_onus').val().replace(/[^\d,]/g, '').replace(',', '.')) || 0;

        debug.log('✏️ [EDIÇÃO] Valor primeira parcela alterado:', {
            valorPrimeiraParcela,
            numParcelas,
            valorTotal
        });

        // Validar valor da primeira parcela
        if (valorPrimeiraParcela > valorTotal) {
            $(this).val(valorTotal.toFixed(2));
            Swal.fire({
                icon: 'warning',
                title: 'Valor inválido',
                text: 'O valor da primeira parcela não pode ser maior que o valor total!',
                timer: 3000
            });
            return;
        }

        if (valorPrimeiraParcela > 0 && numParcelas > 1) {
            // Calcular valor restante para as demais parcelas
            const valorRestante = valorTotal - valorPrimeiraParcela;
            const valorDemaisParcelas = valorRestante / (numParcelas - 1);

            debug.log('💰 [EDIÇÃO] Recalculando parcelas:', {
                valorRestante,
                valorDemaisParcelas,
                parcelasRestantes: numParcelas - 1
            });

            // Atualizar valores das demais parcelas
            for (let i = 2; i <= numParcelas; i++) {
                const valorFormatado = valorDemaisParcelas.toLocaleString('pt-BR', {
                    style: 'currency',
                    currency: 'BRL'
                });

                const elemento = $(`.valor-parcela-fixo[data-parcela="${i}"]`);
                elemento.text(valorFormatado);
                elemento.attr('data-valor', valorDemaisParcelas.toFixed(2));
            }

            // ✅ FEEDBACK VISUAL PARA O USUÁRIO
            $('.valor-parcela-fixo').addClass('animate__animated animate__pulse');
            setTimeout(() => {
                $('.valor-parcela-fixo').removeClass('animate__animated animate__pulse');
            }, 1000);

            debug.log('✅ [EDIÇÃO] Parcelas recalculadas com sucesso');
        } else if (numParcelas === 1) {
            // Se é só uma parcela, verificar se valor está correto
            if (valorPrimeiraParcela !== valorTotal) {
                $(this).val(valorTotal.toFixed(2));
                debug.log('🔄 [EDIÇÃO] Ajustado valor único para valor total');
            }
        }
    });

    // ✅ FEEDBACK VISUAL AO FOCAR NO CAMPO EDITÁVEL
    $(document).on('focus', '.valor-parcela-editavel', function() {
        $(this).addClass('border-warning shadow-sm');
        $(this).attr('title', 'Digite o valor desejado para a primeira parcela');
    });

    $(document).on('blur', '.valor-parcela-editavel', function() {
        $(this).removeClass('border-warning shadow-sm');
    });
}
</script>

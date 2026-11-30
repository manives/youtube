    // Variável global para controlar tentativas
    window.tentativasCodigoAssinatura = 0;
    window.maxTentativasSemSMS = 5; // Mudança: Mostrar WhatsApp após 5 tentativas

    // ✅ INICIALIZAÇÃO: Garantir que artistaEResponsavel seja um booleano
    if (typeof window.artistaEResponsavel === 'undefined') {
        // ✅ TENTAR RECUPERAR DO LOCALSTORAGE
        const storageValue = localStorage.getItem('artistaEResponsavel');
        if (storageValue === 'true') {
            window.artistaEResponsavel = true;
            debug.log('🔧 [INIT] window.artistaEResponsavel recuperado como true do localStorage');
        } else if (storageValue === 'false') {
            window.artistaEResponsavel = false;
            debug.log('🔧 [INIT] window.artistaEResponsavel recuperado como false do localStorage');
        } else {
            window.artistaEResponsavel = false;
            localStorage.setItem('artistaEResponsavel', 'false');
            debug.log('🔧 [INIT] window.artistaEResponsavel inicializado como false (default)');
        }
    }

    // ✅ DEBUG: Monitorar mudanças na variável artistaEResponsavel
    let originalArtista = window.artistaEResponsavel;
    Object.defineProperty(window, 'artistaEResponsavel', {
        get() {
            return originalArtista;
        },
        set(value) {
            debug.log('🔄 [MUDANÇA] window.artistaEResponsavel:', originalArtista, '->', value, 'tipo:', typeof value);
            originalArtista = value;
            // ✅ AUTO-SALVAR NO LOCALSTORAGE
            localStorage.setItem('artistaEResponsavel', String(value));
            debug.log('💾 [AUTO-SAVE] artistaEResponsavel salvo no localStorage:', String(value));
        },
        configurable: true
    });

    $(document).ready(function() {
        // Interceptar submit do formulário de código
        $('#form-codigo-assinatura').on('submit', function(e) {
            e.preventDefault();

            const codigo = $('#codigo_assinatura_input').val();
            if (codigo.length !== 6) {
                mostrarErroValidacao('Código deve ter 6 dígitos');
                return;
            }

            // ✅ CORREÇÃO: A validação real já está no addEventListener do formulário
            // Removendo chamada para função duplicada - o formulário já valida automaticamente
        });

        // Configurar botões de recuperação
        $('#btn-reenvio-email').on('click', function() {
            window.solicitarReenvioEmail();
        });

        $('#btn-reenvio-sms').on('click', function() {
            window.solicitarReenvioSMS();
        });

        $('#btn-suporte-whatsapp').on('click', function() {
            window.abrirSuporteWhatsApp();
        });

        // Verificar se há timer ativo ao carregar página
        verificarTimerSMSAtivo();

        // DEIXAR SEMPRE VISÍVEL as opções de recuperação (reenvio de SMS) a pedido do usuário
        $('#opcoes-recuperacao').removeClass('d-none').show();
    });

    // Função para validar código de assinatura
    function validarCodigoAssinatura(codigo) {
        debug.log('🔐 [VALIDAÇÃO] Validando código:', codigo);

        // Mostrar loading no botão
        const btnValidar = $('#btn-validar-assinatura');
        const spinner = btnValidar.find('.spinner-border');
        const textoOriginal = btnValidar.html();

        spinner.show();
        btnValidar.prop('disabled', true);

        // ✅ CORREÇÃO: Usar validação real do backend
        const orderId = document.getElementById('order_id_assinatura').value;

        // Fazer chamada real ao backend
        fetch('/assinatura/validar-codigo', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRF-TOKEN': $('meta[name="csrf-token"]').attr('content')
            },
            body: JSON.stringify({
                order_id: orderId,
                codigo_validacao: codigo,
                fingerprint_validate: window.fingerprintManager && window.fingerprintManager.isReady() ?
                    JSON.stringify(window.fingerprintManager.getFingerprint()) : null
            })
        })
        .then(response => response.json())
        .then(data => {
            window.tentativasCodigoAssinatura++;

            if (data.success) {
                // Código correto - sucesso
                debug.log('✅ [VALIDAÇÃO] Código válido - Bypass ativado:', window.tentativasCodigoAssinatura >= 5);
                debug.log('🔐 [VALIDAÇÃO] Tentativas realizadas:', window.tentativasCodigoAssinatura);

                Swal.fire({
                    title: '✅ Código Validado!',
                    text: 'Assinatura digital confirmada com sucesso.',
                    icon: 'success',
                    timer: 3000,
                    showConfirmButton: false
                });

                // Resetar tentativas
                window.tentativasCodigoAssinatura = 0;
                $('#opcoes-recuperacao').hide();

                // Salvar estado de assinatura validada
                sessionStorage.setItem('assinaturaDigitalValidada', 'true');
                
                // ✅ REFORÇAR PERSISTÊNCIA DO ORDER_ID
                if (orderId) {
                    window.currentOrderId = orderId;
                    sessionStorage.setItem('currentOrderId', orderId);
                    localStorage.setItem('currentOrderId', orderId);
                    debug.log('🔐 [VALIDAÇÃO] OrderID persistido:', orderId);
                }

                debug.log('💾 [VALIDAÇÃO] Estado de assinatura salvo no sessionStorage');

                // Fechar modal de assinatura digital
                $('#modalAssinaturaDigital').modal('hide');

                // ✅ NAVEGAÇÃO PARA FASE 11: Após validação bem-sucedida
                setTimeout(() => {
                    debug.log('🚀 [VALIDAÇÃO] Navegando para Fase 11 após validação bem-sucedida...');
                    navegarParaFase11();
                }, 500); // Aguardar um pouco para o modal fechar

            } else {
                // Código incorreto
                debug.log(`❌ [VALIDAÇÃO] Código inválido - Tentativa ${window.tentativasCodigoAssinatura}`);

                mostrarErroValidacao(`Código inválido. Tentativa ${window.tentativasCodigoAssinatura}.`);

                // Mostrar opções de recuperação após 5 tentativas
                if (window.tentativasCodigoAssinatura >= window.maxTentativasSemSMS) {
                    debug.log('📱 [RECUPERAÇÃO] Mostrando opções de recuperação após 5 tentativas');

                    $('#opcoes-recuperacao').slideDown(300);

                    // Destacar as opções
                    setTimeout(() => {
                        $('#opcoes-recuperacao').addClass('animate__animated animate__pulse');
                    }, 500);

                    // Mostrar toast informativo
                    Swal.fire({
                        title: '📱 Opções de Recuperação',
                        text: 'Após 5 tentativas, você pode contatar o suporte via WhatsApp.',
                        icon: 'info',
                        timer: 4000,
                        showConfirmButton: false,
                        toast: true,
                        position: 'top-end'
                    });
                }

                // Limpar campos
                $('.codigo-digito').val('').removeClass('filled');
                $('#codigo_assinatura_input').val('');
                $('.codigo-digito[data-index="0"]').focus();
            }

            // Restaurar botão
            spinner.hide();
            btnValidar.prop('disabled', false);
        })
        .catch(error => {
            debug.error('❌ [VALIDAÇÃO] Erro ao validar código:', error);

            mostrarErroValidacao('Erro ao validar código. Tente novamente.');

            // Restaurar botão
            spinner.hide();
            btnValidar.prop('disabled', false);
        });
    }

    // Função para mostrar erro de validação
    function mostrarErroValidacao(mensagem) {
        debug.log('❌ [ERRO VALIDAÇÃO] Mostrando erro:', mensagem);

        // ✅ APENAS FEEDBACK EMBAIXO DOS CAMPOS
        const feedback = document.getElementById('codigo-assinatura-feedback');
        debug.log('🔍 [ERRO VALIDAÇÃO] Elemento feedback encontrado:', !!feedback);

        if (feedback) {
            feedback.textContent = mensagem;
            feedback.style.setProperty('display', 'block', 'important');
            feedback.classList.add('lf-feedback-error-box');
            
            
            
            
            
            feedback.classList.add('d-block');
            feedback.classList.remove('d-none');
            debug.log('✅ [ERRO VALIDAÇÃO] Feedback embaixo dos campos exibido');
        } else {
            debug.log('⚠️ [ERRO VALIDAÇÃO] Elemento feedback não encontrado, usando SweetAlert como fallback');
            // Fallback apenas se o elemento não existir
            Swal.fire({
                icon: 'error',
                title: 'Código Inválido',
                text: mensagem,
                confirmButtonText: 'Tentar Novamente',
                timer: 4000
            });
        }

        // Adicionar classe de erro aos campos de código
        const digitFields = document.querySelectorAll('.codigo-digito');
        digitFields.forEach(field => {
            field.classList.add('is-invalid');
        });

        // Remover erro após 5 segundos
        setTimeout(() => {
            const feedback = document.getElementById('codigo-assinatura-feedback');
            if (feedback) {
                feedback.style.display = 'none';
                feedback.classList.remove('d-block');
            }
            const digitFields = document.querySelectorAll('.codigo-digito');
            digitFields.forEach(field => {
                field.classList.remove('is-invalid');
            });
            debug.log('🧹 [ERRO VALIDAÇÃO] Classes de erro removidas');
        }, 5000);
    }

    // ✅ NOVA FUNÇÃO: Solicitar reenvio de código via SMS
    window.solicitarReenvioSMS = function() {
        debug.log('📱 [SMS] Solicitando reenvio de código via SMS...');

        // Verificar se já foi usado recentemente
        const ultimoEnvioSMS = localStorage.getItem('ultimoEnvioSMS');
        const agora = new Date().getTime();
        const tempoEspera = 2 * 60 * 1000; // 2 minutos

        if (ultimoEnvioSMS && (agora - parseInt(ultimoEnvioSMS)) < tempoEspera) {
            const tempoRestante = Math.ceil((tempoEspera - (agora - parseInt(ultimoEnvioSMS))) / 1000);
            const minutos = Math.floor(tempoRestante / 60);
            const segundos = tempoRestante % 60;
            const tempoFormatado = minutos > 0 ? `${minutos}:${segundos.toString().padStart(2, '0')}` : `${segundos}s`;

            Swal.fire({
                title: '⏱️ Aguarde um momento',
                text: `Por favor, aguarde ${tempoFormatado} antes de solicitar um novo SMS.`,
                icon: 'warning',
                timer: 3000,
                showConfirmButton: false
            });
            return;
        }

        // Confirmar envio
        Swal.fire({
            title: '📱 Reenvio via SMS',
            html: `
                <div class="text-start">
                    <p>Deseja reenviar o código de validação via SMS?</p>
                    <div class="alert alert-info">
                        <i class="fas fa-info-circle me-2"></i>
                        <strong>Importante:</strong> A recuperação do código para identificação via SMS pode levar até 10 minutos, tudo vai depender do fluxo da rede de telecomunicações.
                    </div>
                    <p class="small text-muted">
                        O SMS será enviado para o número de telefone cadastrado no seu pedido.
                    </p>
                </div>
            `,
            icon: 'question',
            showCancelButton: true,
            confirmButtonText: 'Sim, Enviar SMS',
            cancelButtonText: 'Cancelar',
            confirmButtonColor: '#28a745',
            cancelButtonColor: '#6c757d'
        }).then((result) => {
            if (result.isConfirmed) {
                enviarCodigoViaSMS();
            }
        });
    };

    // Função para enviar código via SMS
    function enviarCodigoViaSMS() {
        debug.log('📱 [SMS] Enviando código via SMS...');

        // Obter dados necessários
        const email = $('#email-assinatura').text() || 'teste@exemplo.com';
        const telefone = $('#telefone').val() || '71999999999';
        const orderId = document.getElementById('order_id_assinatura').value;

        // ✅ CORREÇÃO: Usar paymentId se disponível, senão usar orderId
        const paymentId = window.paymentId || orderId;

        debug.log('📱 [SMS] Dados para envio:', {
            telefone,
            email,
            paymentId,
            orderId,
            windowPaymentId: window.paymentId
        });

        // Validar se temos os dados necessários
        if (!paymentId) {
            debug.error('❌ [SMS] Erro: payment_id não encontrado');
            Swal.fire({
                icon: 'error',
                title: 'Erro de Sistema',
                text: 'ID do pagamento não encontrado. Tente novamente.'
            });
            return;
        }

        // Mostrar loading
        Swal.fire({
            title: '📱 Enviando SMS...',
            text: 'Por favor, aguarde enquanto enviamos o código via SMS.',
            icon: 'info',
            allowOutsideClick: false,
            showConfirmButton: false,
            didOpen: () => {
                Swal.showLoading();
            }
        });

        // ✅ INTEGRAÇÃO REAL COM TWILIO
        // ✅ CONFIGURAÇÃO: Modo de integração REAL (produção)
        const modoTeste = false; // MODO REAL - usando Twilio em produção
        const endpoint = '/api/twilio/send-validation-sms'; // Sempre usar endpoint real

        debug.log('📱 [SMS] Modo: REAL - Endpoint:', endpoint);

        fetch(endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRF-TOKEN': $('meta[name="csrf-token"]').attr('content')
            },
            body: JSON.stringify({
                phone_number: telefone,
                email: email,
                payment_id: window.paymentId || null,
                order_id: orderId || null
            })
        })
        .then(response => {
            debug.log('📱 [SMS] Resposta HTTP:', response.status, response.statusText);
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            return response.json();
        })
        .then(data => {
            debug.log('📱 [SMS] Dados da resposta:', data);
            if (data.success) {
                debug.log('✅ [SMS] SMS enviado com sucesso:', data);

                // Salvar código para validação posterior
                localStorage.setItem('ultimoCodigoAssinatura_' + email, codigoValidacao);

                // Marcar último envio
                localStorage.setItem('ultimoEnvioSMS', new Date().getTime().toString());

                const isTestMode = data.test_mode || false;

                Swal.fire({
                    title: '✅ SMS Enviado!',
                    html: `
                        <div class="text-start">
                            <p>O código de validação foi enviado para seu telefone.</p>
                            ${isTestMode ? '<div class="alert alert-warning"><strong>Modo Teste:</strong> Integração funcionando corretamente!</div>' : ''}
                            <div class="alert alert-info">
                                <strong>Código:</strong> ${codigoValidacao}
                            </div>
                            <p class="small text-muted">Verifique suas mensagens.</p>
                        </div>
                    `,
                    icon: 'success',
                    timer: 6000,
                    showConfirmButton: false
                });

                // Iniciar timer no botão
                iniciarTimerBotaoSMS();

                // Focar no primeiro campo de código
                setTimeout(() => {
                    $('.codigo-digito[data-index="0"]').focus();
                }, 500);
            } else {
                debug.error('❌ [SMS] Erro ao enviar SMS:', data);

                Swal.fire({
                    title: '❌ Erro ao Enviar SMS',
                    text: data.message || 'Erro desconhecido ao enviar SMS',
                    icon: 'error',
                    confirmButtonText: 'Tentar Novamente'
                });
            }
        })
        .catch(error => {
            debug.error('❌ [SMS] Erro na requisição:', error);

            Swal.fire({
                title: '❌ Erro de Conexão',
                html: `
                    <div class="text-start">
                        <p>Não foi possível conectar com o serviço de SMS.</p>
                        <div class="alert alert-danger">
                            <strong>Erro:</strong> ${error.message}
                        </div>
                        <p class="small text-muted">
                            Verifique sua conexão e tente novamente. Se o problema persistir,
                            use a opção de suporte via WhatsApp.
                        </p>
                    </div>
                `,
                icon: 'error',
                confirmButtonText: 'Tentar Novamente',
                showCancelButton: true,
                cancelButtonText: 'Suporte WhatsApp',
                cancelButtonColor: '#25D366'
            }).then((result) => {
                if (result.dismiss === Swal.DismissReason.cancel) {
                    window.abrirSuporteWhatsApp();
                }
            });
        });
    }

    // ✅ NOVA FUNÇÃO: Gerar código de validação
    function gerarCodigoValidacao() {
        return Math.floor(100000 + Math.random() * 900000).toString();
    }

    // ✅ NOVA FUNÇÃO: Timer no botão de SMS
    function iniciarTimerBotaoSMS() {
        const botaoSMS = document.getElementById('btn-reenvio-sms');
        const textoBotao = document.getElementById('texto-btn-sms');

        if (!botaoSMS || !textoBotao) return;

        let tempoRestante = 120; // 2 minutos em segundos
        botaoSMS.disabled = true;
        botaoSMS.classList.add('btn-secondary');
        botaoSMS.classList.remove('btn-link');

        const timer = setInterval(() => {
            const minutos = Math.floor(tempoRestante / 60);
            const segundos = tempoRestante % 60;
            const tempoFormatado = minutos > 0 ? `${minutos}:${segundos.toString().padStart(2, '0')}` : `${segundos}s`;

            textoBotao.textContent = `Reenviar código via SMS (${tempoFormatado})`;

            tempoRestante--;

            if (tempoRestante < 0) {
                clearInterval(timer);
                botaoSMS.disabled = false;
                botaoSMS.classList.remove('btn-secondary');
                botaoSMS.classList.add('btn-link');
                textoBotao.textContent = 'Reenviar código via SMS';

                debug.log('✅ [TIMER] Timer do botão SMS finalizado');
            }
        }, 1000);

        debug.log('⏱️ [TIMER] Timer do botão SMS iniciado - 2 minutos');
    }

    // ✅ NOVA FUNÇÃO: Verificar timer ativo ao carregar página
    function verificarTimerSMSAtivo() {
        const ultimoEnvioSMS = localStorage.getItem('ultimoEnvioSMS');
        if (!ultimoEnvioSMS) return;

        const agora = new Date().getTime();
        const tempoEspera = 2 * 60 * 1000; // 2 minutos
        const tempoDecorrido = agora - parseInt(ultimoEnvioSMS);

        if (tempoDecorrido < tempoEspera) {
            const tempoRestanteMs = tempoEspera - tempoDecorrido;
            const tempoRestanteSeg = Math.ceil(tempoRestanteMs / 1000);

            // Iniciar timer com tempo restante
            iniciarTimerBotaoSMSComTempo(tempoRestanteSeg);

            debug.log('⏱️ [TIMER] Timer SMS reativado - tempo restante:', tempoRestanteSeg, 'segundos');
        }
    }

    // ✅ NOVA FUNÇÃO: Timer com tempo customizado
    function iniciarTimerBotaoSMSComTempo(tempoInicialSegundos) {
        const botaoSMS = document.getElementById('btn-reenvio-sms');
        const textoBotao = document.getElementById('texto-btn-sms');

        if (!botaoSMS || !textoBotao) return;

        let tempoRestante = tempoInicialSegundos;
        botaoSMS.disabled = true;
        botaoSMS.classList.add('btn-secondary');
        botaoSMS.classList.remove('btn-link');

        const timer = setInterval(() => {
            const minutos = Math.floor(tempoRestante / 60);
            const segundos = tempoRestante % 60;
            const tempoFormatado = minutos > 0 ? `${minutos}:${segundos.toString().padStart(2, '0')}` : `${segundos}s`;

            textoBotao.textContent = `Reenviar código via SMS (${tempoFormatado})`;

            tempoRestante--;

            if (tempoRestante < 0) {
                clearInterval(timer);
                botaoSMS.disabled = false;
                botaoSMS.classList.remove('btn-secondary');
                botaoSMS.classList.add('btn-link');
                textoBotao.textContent = 'Reenviar código via SMS';

                debug.log('✅ [TIMER] Timer do botão SMS finalizado');
            }
        }, 1000);
    }



    // ✅ NOVA FUNÇÃO: Abrir suporte via WhatsApp
    window.abrirSuporteWhatsApp = function() {
        debug.log('💬 [WHATSAPP] Abrindo suporte via WhatsApp...');

        Swal.fire({
            title: '💬 Suporte via WhatsApp',
            html: `
                <div class="text-start">
                    <p>Precisa de ajuda para obter seu código de validação?</p>
                    <div class="alert alert-success">
                        <i class="fab fa-whatsapp me-2"></i>
                        <strong>Nossa equipe está pronta para ajudar!</strong>
                    </div>
                    <p class="small text-muted">
                        Você será direcionado para o WhatsApp onde nossa equipe poderá:
                    </p>
                    <ul class="small text-muted">
                        <li>Verificar o status do seu pedido</li>
                        <li>Reenviar o código de validação</li>
                        <li>Resolver problemas técnicos</li>
                    </ul>
                </div>
            `,
            icon: 'question',
            showCancelButton: true,
            confirmButtonText: '<i class="fab fa-whatsapp me-1"></i>Abrir WhatsApp',
            cancelButtonText: 'Cancelar',
            confirmButtonColor: '#25D366',
            cancelButtonColor: '#6c757d'
        }).then((result) => {
            if (result.isConfirmed) {
                abrirWhatsApp();
            }
        });
    };

    // Função para abrir WhatsApp
    function abrirWhatsApp() {
        debug.log('💬 [WHATSAPP] Abrindo WhatsApp...');

        // ✅ NÚMERO ESPECÍFICO: WhatsApp para suporte
        const numeroWhatsApp = '5571988855400'; // Formato: código do país + DDD + número

        // Mensagem pré-definida
        const emailUsuario = $('#email-assinatura').text() || 'não informado';
        const mensagem = encodeURIComponent(`
Olá! Preciso de ajuda com o código de validação da assinatura digital.

Informações do pedido:
- Email: ${emailUsuario}
- Problema: Não recebi o código de validação por email

Por favor, me ajudem a resolver esta situação.
        `.trim());

        // URL do WhatsApp
        const urlWhatsApp = `https://wa.me/${numeroWhatsApp}?text=${mensagem}`;

        // Abrir WhatsApp
        window.open(urlWhatsApp, '_blank');

        // Mostrar confirmação
        Swal.fire({
            title: '💬 WhatsApp Aberto!',
            text: 'Você foi direcionado para o WhatsApp. Nossa equipe responderá em breve.',
            icon: 'success',
            timer: 3000,
            showConfirmButton: false
        });
    }

    // ===== FUNÇÕES PARA IMPORTAÇÃO TEXTUAL DO RESPONSÁVEL =====

    function setupImportacaoTextualResponsavel() {
        const textoImportacaoResponsavel = document.getElementById('textoImportacaoResponsavel');
        if (textoImportacaoResponsavel) {
            // Preview automático com debounce
            let previewTimeout = null;

            textoImportacaoResponsavel.addEventListener('input', function(e) {
                clearTimeout(previewTimeout);
                previewTimeout = setTimeout(() => {
                    previewDadosIdentificadosResponsavel(e.target.value);
                }, 500); // Debounce de 500ms
            });

            debug.log('✅ [FASE 6] Preview automático configurado com debounce');
        }

        const btnProcessarResponsavel = document.getElementById('btnProcessarTextoResponsavel');
        if (btnProcessarResponsavel) {
            btnProcessarResponsavel.addEventListener('click', processarTextoImportacaoResponsavel);
        }
    }

    async function processarTextoImportacaoResponsavel() {
        debug.log('🚀 [FASE 6] Iniciando processamento de texto do responsável...');

        const texto = document.getElementById('textoImportacaoResponsavel').value.trim();
        debug.log('📝 [FASE 6] Texto recebido:', texto.substring(0, 100) + '...');

        if (!texto) {
            Swal.fire({
                icon: 'warning',
                title: 'Texto vazio',
                text: 'Por favor, cole um texto contendo dados do responsável.',
                confirmButtonColor: '#5CBA7D'
            });
            return;
        }

        Swal.fire({
            title: 'Processando Dados do Responsável...',
            html: `
                <div class="text-center">
                    <div class="spinner-border text-success mb-3" role="status">
                        <span class="visually-hidden">Carregando...</span>
                    </div>
                    <p class="mb-0">Analisando e importando informações do responsável...</p>
                    <small class="text-muted">Aguarde enquanto os dados são processados</small>
                </div>
            `,
            allowOutsideClick: false,
            showConfirmButton: false
        });

        // Processar o texto de forma assíncrona
        setTimeout(async () => {
            try {
                debug.log('🔍 [FASE 6] Chamando extrairDadosResponsavel...');
                const dados = await extrairDadosResponsavel(texto);
                debug.log('📊 [FASE 6] Dados extraídos:', dados);

                debug.log('🔍 [FASE 6] Chamando preencherCamposResponsavel...');
                preencherCamposResponsavel(dados);
                debug.log('✅ [FASE 6] Preenchimento concluído');

                // ✅ EQUIPARAR COM MODAL DO ARTISTA
                mostrarModalSucessoResponsavel(dados);

                // Fechar modal
                const modal = bootstrap.Modal.getInstance(document.getElementById('modalImportarTxtResponsavel'));
                if (modal) modal.hide();

            } catch (error) {
                debug.error('❌ [FASE 6] Erro ao processar dados do responsável:', error);
                Swal.fire({
                    icon: 'error',
                    title: 'Erro na importação',
                    text: 'Ocorreu um erro ao processar os dados. Tente novamente.',
                    confirmButtonColor: '#dc3545'
                });
            }
        }, 1000);
    }

    // ✅ FUNÇÃO PARA MOSTRAR MODAL DE SUCESSO DO RESPONSÁVEL (COMPATÍVEL COM ARTISTA)
    function mostrarModalSucessoResponsavel(dados) {
        debug.log('🎉 [FASE 6] Exibindo modal de sucesso equiparado ao da Fase 5');

        // Contar campos preenchidos
        const camposPreenchidos = Object.keys(dados).filter(key => dados[key] && dados[key].toString().trim()).length;

        // Gerar lista de campos identificados
        let dadosTexto = '';
        Object.keys(dados).forEach(key => {
            if (dados[key] && dados[key].toString().trim()) {
                const label = obterLabelCampoResponsavel(key);
                dadosTexto += `• ${label}: ${dados[key]}\n`;
            }
        });

        Swal.fire({
            icon: 'success',
            title: 'Dados do Responsável Importados!',
            html: `
                <div class="text-start">
                    <p class="mb-3"><strong>${camposPreenchidos} campos</strong> foram preenchidos:</p>
                    <div class="bg-light p-3 rounded">
                        ${dadosTexto.split('\n').filter(linha => linha.trim()).map(linha =>
                            `<div class="mb-1 small">${linha}</div>`
                        ).join('')}
                    </div>
                    <p class="mt-3 text-muted small">Revisar dados na Fase 6 - Dados do Responsável.</p>
                </div>
            `,
            confirmButtonText: 'Perfeito!',
            confirmButtonColor: '#5CBA7D'
        });
    }

    // ✅ FUNÇÃO PARA OBTER LABELS DOS CAMPOS DO RESPONSÁVEL
    function obterLabelCampoResponsavel(campo) {
        const labels = {
            'nome_completo': 'Nome Completo',
            'cpf': 'CPF',
            'email': 'E-mail',
            'telefone': 'Telefone',
            'data_nascimento': 'Data de Nascimento',
            'cep': 'CEP',
            'logradouro': 'Logradouro',
            'numero': 'Número',
            'complemento': 'Complemento',
            'bairro': 'Bairro',
            'cidade': 'Cidade',
            'estado': 'Estado'
        };

        return labels[campo] || campo.charAt(0).toUpperCase() + campo.slice(1);
    }

    async function extrairDadosResponsavel(texto) {
        debug.log('🎨 [FASE 6 ISOLADA] Iniciando extração INDEPENDENTE...');
        debug.log('📝 [FASE 6 ISOLADA] Texto original:', texto.substring(0, 200) + '...');

        // ✅ EQUIPARAÇÃO COM FASE 5: Sistema completamente isolado
        const dados = {};

        try {
            debug.log('🛡️ [FASE 6 ISOLADA] Usando sistema exclusivo (zero dependência outras fases)');

            // Pré-processar texto (mesmo método da Fase 5)
            const textoLimpo = preprocessarTextoResponsavel(texto);
            const linhas = textoLimpo.split(/[\n\r]+/).map(linha => linha.trim()).filter(linha => linha.length > 0);

            debug.log('📋 [FASE 6 ISOLADA] Linhas processadas:', linhas.length);

            // Extração dedicada (mesmo padrão da Fase 5)
            extrairNomesResponsavel(linhas, dados);
            extrairCpfResponsavel(linhas, dados);
            extrairContatosResponsavel(linhas, dados);
            extrairEnderecoResponsavel(linhas, dados);
            extrairDataNascimentoResponsavel(linhas, dados);

            debug.log('📊 [FASE 6 ISOLADA] Dados extraídos:', dados);
            return dados;

        } catch (error) {
            debug.error('❌ [FASE 6 ISOLADA] Erro no sistema exclusivo:', error);
            debug.log('⚠️ [FASE 6 ISOLADA] Usando detecção básica como fallback');

            // Fallback para método anterior
            const dadosBasicos = extrairDadosBasicoResponsavel(texto);
            const dadosMapeados = {};
            if (dadosBasicos.nomeCompleto) dadosMapeados.nome_completo = dadosBasicos.nomeCompleto;
            if (dadosBasicos.email) dadosMapeados.email = dadosBasicos.email;
            if (dadosBasicos.cpf) dadosMapeados.cpf = dadosBasicos.cpf;
            if (dadosBasicos.telefone) dadosMapeados.telefone = dadosBasicos.telefone;
            if (dadosBasicos.dataNascimento) dadosMapeados.data_nascimento = dadosBasicos.dataNascimento;
            if (dadosBasicos.cep) dadosMapeados.cep = dadosBasicos.cep;
            if (dadosBasicos.logradouro) dadosMapeados.logradouro = dadosBasicos.logradouro;
            if (dadosBasicos.numero) dadosMapeados.numero = dadosBasicos.numero;
            if (dadosBasicos.bairro) dadosMapeados.bairro = dadosBasicos.bairro;
            if (dadosBasicos.cidade) dadosMapeados.cidade = dadosBasicos.cidade;
            if (dadosBasicos.estado) dadosMapeados.estado = dadosBasicos.estado;
            if (dadosBasicos.complemento) dadosMapeados.complemento = dadosBasicos.complemento;
            return dadosMapeados;
        }
    }

    // ===== FUNÇÕES ESPECÍFICAS DE EXTRAÇÃO PARA FASE 6 (EQUIPARAÇÃO COM FASE 5) =====

    function preprocessarTextoResponsavel(texto) {
        debug.log('🧹 [FASE 6 ISOLADA] Pré-processando texto...');

        // Normalizar quebras de linha e espaços
        let textoLimpo = texto
            .replace(/\r\n/g, '\n')
            .replace(/\r/g, '\n')
            .replace(/\t/g, ' ')
            .replace(/ {2,}/g, ' ');

        // Separar campos que estão grudados na mesma linha
        textoLimpo = textoLimpo
            .replace(/([a-záéíóúãõç]+)\s*:\s*([^\n]+)/gi, '$1: $2\n')
            .replace(/(\d{3}\.\d{3}\.\d{3}-\d{2})/g, '\nCPF: $1\n')
            .replace(/(\d{5}-\d{3})/g, '\nCEP: $1\n')
            .replace(/(\(\d{2}\)\s*\d{4,5}-\d{4})/g, '\nTelefone: $1\n')
            .replace(/([^\s]+@[^\s]+\.[^\s]+)/g, '\nEmail: $1\n');

        debug.log('✅ [FASE 6 ISOLADA] Texto pré-processado');
        return textoLimpo;
    }

    function extrairNomesResponsavel(linhas, dados) {
        debug.log('🎭 [FASE 6 ISOLADA] Extraindo nomes...');

        for (const linha of linhas) {
            // Nome completo
            const nomeMatch = linha.match(/(?:nome\s*completo|nome)\s*:?\s*(.+)/i);
            if (nomeMatch && !dados.nome_completo) {
                dados.nome_completo = nomeMatch[1].trim().replace(/[.,;:]+$/, '');
                debug.log('✅ [FASE 6 ISOLADA] Nome completo encontrado:', dados.nome_completo);
            }

            // Se for um nome sem rótulo e não temos nome completo
            if (!dados.nome_completo && /^[A-ZÁÉÍÓÚÃÕÇ][a-záéíóúãõç]+(\s+[A-ZÁÉÍÓÚÃÕÇ][a-záéíóúãõç]+)+$/.test(linha.trim())) {
                dados.nome_completo = linha.trim();
                debug.log('✅ [FASE 6 ISOLADA] Nome completo inferido:', dados.nome_completo);
            }
        }
    }

    function extrairCpfResponsavel(linhas, dados) {
        debug.log('🆔 [FASE 6 ISOLADA] Extraindo CPF...');

        for (const linha of linhas) {
            const cpfMatch = linha.match(/(?:cpf\s*:?\s*)?(\d{3}\.?\d{3}\.?\d{3}-?\d{2})/i);
            if (cpfMatch) {
                const cpf = cpfMatch[1].replace(/[^\d]/g, '');
                if (cpf.length === 11 && validarCpfResponsavel(cpf)) {
                    dados.cpf = cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
                    debug.log('✅ [FASE 6 ISOLADA] CPF válido encontrado:', dados.cpf);
                    break;
                }
            }
        }
    }

    function extrairContatosResponsavel(linhas, dados) {
        debug.log('📞 [FASE 6 ISOLADA] Extraindo contatos...');

        for (const linha of linhas) {
            // Email
            const emailMatch = linha.match(/(?:email|e-mail)\s*:?\s*([^\s]+@[^\s]+\.[^\s]+)/i) ||
                              linha.match(/([^\s]+@[^\s]+\.[^\s]+)/);
            if (emailMatch && !dados.email) {
                dados.email = emailMatch[1].trim().toLowerCase();
                debug.log('✅ [FASE 6 ISOLADA] Email encontrado:', dados.email);
            }

            // Telefone
            const telefoneMatch = linha.match(/(?:telefone|tel|fone|celular)\s*:?\s*(\(?\d{2}\)?\s*\d{4,5}-?\d{4})/i) ||
                                 linha.match(/(\(?\d{2}\)?\s*\d{4,5}-?\d{4})/);
            if (telefoneMatch && !dados.telefone) {
                let telefone = telefoneMatch[1].replace(/[^\d]/g, '');
                if (telefone.length >= 10) {
                    if (telefone.length === 11) {
                        telefone = telefone.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
                    } else {
                        telefone = telefone.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3');
                    }
                    dados.telefone = telefone;
                    debug.log('✅ [FASE 6 ISOLADA] Telefone encontrado:', dados.telefone);
                }
            }
        }
    }

    function extrairEnderecoResponsavel(linhas, dados) {
        debug.log('🏠 [FASE 6 ISOLADA] Extraindo endereço...');

        for (const linha of linhas) {
            // CEP
            const cepMatch = linha.match(/(?:cep\s*:?\s*)?\b(\d{5}-?\d{3})\b/i);
            if (cepMatch && !dados.cep) {
                dados.cep = cepMatch[1].replace(/(\d{5})(\d{3})/, '$1-$2');
                debug.log('✅ [FASE 6 ISOLADA] CEP encontrado:', dados.cep);
            }

            // Logradouro
            const logradouroMatch = linha.match(/(?:rua|av|avenida|alameda|travessa|rod|rodovia|estrada)\s+(.+?)(?:\s*,\s*\d+|$)/i);
            if (logradouroMatch && !dados.logradouro) {
                dados.logradouro = logradouroMatch[0].trim().replace(/,.*$/, '');
                debug.log('✅ [FASE 6 ISOLADA] Logradouro encontrado:', dados.logradouro);
            }

            // Número
            const numeroMatch = linha.match(/(?:n[ºª°]?\s*|número\s*:?\s*)(\d+)/i) ||
                               linha.match(/,\s*(\d+)(?:\s*[,-]|$)/);
            if (numeroMatch && !dados.numero) {
                dados.numero = numeroMatch[1];
                debug.log('✅ [FASE 6 ISOLADA] Número encontrado:', dados.numero);
            }

            // Bairro
            const bairroMatch = linha.match(/(?:bairro|distrito)\s*:?\s*([^,\n]+)/i);
            if (bairroMatch && !dados.bairro) {
                dados.bairro = bairroMatch[1].trim();
                debug.log('✅ [FASE 6 ISOLADA] Bairro encontrado:', dados.bairro);
            }

            // Cidade
            const cidadeMatch = linha.match(/(?:cidade|município)\s*:?\s*([^,\n]+)/i);
            if (cidadeMatch && !dados.cidade) {
                dados.cidade = cidadeMatch[1].trim();
                debug.log('✅ [FASE 6 ISOLADA] Cidade encontrada:', dados.cidade);
            }

            // Estado
            const estadoMatch = linha.match(/(?:estado|uf)\s*:?\s*([A-Z]{2})/i) ||
                               linha.match(/\b([A-Z]{2})\b/);
            if (estadoMatch && !dados.estado) {
                dados.estado = estadoMatch[1].toUpperCase();
                debug.log('✅ [FASE 6 ISOLADA] Estado encontrado:', dados.estado);
            }

            // Complemento
            const complementoMatch = linha.match(/(?:complemento|apto|apartamento|bl|bloco|casa)\s*:?\s*([^,\n]+)/i);
            if (complementoMatch && !dados.complemento) {
                dados.complemento = complementoMatch[1].trim();
                debug.log('✅ [FASE 6 ISOLADA] Complemento encontrado:', dados.complemento);
            }
        }
    }

    function extrairDataNascimentoResponsavel(linhas, dados) {
        debug.log('📅 [FASE 6 ISOLADA] Extraindo data de nascimento...');

        for (const linha of linhas) {
            const dataMatch = linha.match(/(?:nascimento|nascido|data\s*nascimento)\s*:?\s*(\d{1,2}\/\d{1,2}\/\d{4})/i) ||
                             linha.match(/(\d{1,2}\/\d{1,2}\/\d{4})/);
            if (dataMatch && !dados.data_nascimento) {
                dados.data_nascimento = dataMatch[1];
                debug.log('✅ [FASE 6 ISOLADA] Data nascimento encontrada:', dados.data_nascimento);
                break;
            }
        }
    }

    function validarCpfResponsavel(cpf) {
        if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;

        let soma = 0;
        for (let i = 0; i < 9; i++) {
            soma += parseInt(cpf.charAt(i)) * (10 - i);
        }
        let resto = 11 - (soma % 11);
        if (resto === 10 || resto === 11) resto = 0;
        if (resto !== parseInt(cpf.charAt(9))) return false;

        soma = 0;
        for (let i = 0; i < 10; i++) {
            soma += parseInt(cpf.charAt(i)) * (11 - i);
        }
        resto = 11 - (soma % 11);
        if (resto === 10 || resto === 11) resto = 0;
        return resto === parseInt(cpf.charAt(10));
    }

    function extrairDadosBasicoResponsavel(texto) {
        debug.log('🔍 [FASE 6] Iniciando extração básica de dados...');
        const dados = {};

        // Padrões melhorados para extração de dados
        const padroes = {
            nomeCompleto: /(?:nome\s+completo|nome|nome completo)[:\s]*([^\n\r]+)/i,
            cpf: /(?:cpf)[:\s]*(\d{3}[.-]?\d{3}[.-]?\d{3}[.-]?\d{2})/i,
            email: /(?:email|e-mail|mail)[:\s]*([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/i,
            telefone: /(?:telefone|tel|phone|celular)[:\s]*([\d\s\(\)\-\+]+)/i,
            dataNascimento: /(?:data\s+de\s+nascimento|data nascimento|nascimento|data)[:\s]*(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})/i,
            cep: /(?:cep)[:\s]*(\d{5}[-\s]?\d{3})/i,
            logradouro: /(?:endereço|logradouro|rua|avenida|av\.|travessa)[:\s]*([^\n\r]+)/i,
            numero: /(?:número|numero|nº|n°)[:\s]*(\d+)/i,
            complemento: /(?:complemento|apto|apartamento|casa)[:\s]*([^\n\r]+)/i,
            bairro: /(?:bairro)[:\s]*([^\n\r]+)/i,
            cidade: /(?:cidade)[:\s]*([^\n\r]+)/i,
            estado: /(?:estado|uf|uf:)[:\s]*([A-Z]{2}|[^\n\r]+)/i
        };

        // Extrair dados usando os padrões
        Object.keys(padroes).forEach(chave => {
            const match = texto.match(padroes[chave]);
            if (match && match[1]) {
                dados[chave] = match[1].trim();
                debug.log(`✅ [FASE 6] Extraído ${chave}: ${dados[chave]}`);
            }
        });

        // Detecção inteligente de nome (primeira linha que parece nome)
        if (!dados.nomeCompleto) {
            const linhas = texto.split('\n');
            for (let linha of linhas) {
                linha = linha.trim();
                // Se a linha tem 2-4 palavras e não contém símbolos especiais, pode ser um nome
                const palavras = linha.split(/\s+/);
                if (palavras.length >= 2 && palavras.length <= 4 &&
                    !linha.match(/[:\d@#$%&*()]/) &&
                    !linha.toLowerCase().includes('cpf') &&
                    !linha.toLowerCase().includes('email') &&
                    !linha.toLowerCase().includes('telefone')) {
                    dados.nomeCompleto = linha;
                    debug.log(`✅ [FASE 6] Nome detectado inteligentemente: ${dados.nomeCompleto}`);
                    break;
                }
            }
        }

        // Processar endereço completo se não encontrou logradouro específico
        if (!dados.logradouro) {
            const linhas = texto.split('\n');
            for (let linha of linhas) {
                linha = linha.trim();
                if (linha.includes(',') && (linha.includes('rua') || linha.includes('av') || linha.includes('travessa'))) {
                    dados.logradouro = linha;
                    debug.log(`✅ [FASE 6] Logradouro detectado: ${dados.logradouro}`);
                    break;
                }
            }
        }

        // Converter data se encontrada
        if (dados.dataNascimento) {
            const data = dados.dataNascimento.replace(/(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})/, '$3-$2-$1');
            if (data.length === 10) {
                dados.dataNascimento = data;
                debug.log(`✅ [FASE 6] Data convertida: ${dados.dataNascimento}`);
            }
        }

        // Converter CEP
        if (dados.cep) {
            dados.cep = dados.cep.replace(/\D/g, '');
            debug.log(`✅ [FASE 6] CEP limpo: ${dados.cep}`);
        }

        // Converter CPF
        if (dados.cpf) {
            dados.cpf = dados.cpf.replace(/\D/g, '');
            debug.log(`✅ [FASE 6] CPF limpo: ${dados.cpf}`);
        }

        // Converter telefone
        if (dados.telefone) {
            dados.telefone = dados.telefone.replace(/\D/g, '');
            debug.log(`✅ [FASE 6] Telefone limpo: ${dados.telefone}`);
        }

        debug.log('📊 [FASE 6] Dados básicos extraídos:', dados);
        return dados;
    }

    function melhorarDeteccaoLogradouroResponsavel(logradouro, textoCompleto) {
        // Implementação igual à fase 5
        if (!logradouro || typeof logradouro !== 'string') {
            return logradouro;
        }

        // Se o logradouro já parece completo, retornar como está
        if (logradouro.includes(',') || logradouro.includes('-') || logradouro.includes('nº')) {
            return logradouro;
        }

        // Procurar por número na mesma linha ou próxima linha
        const linhas = textoCompleto.split('\n');
        for (let i = 0; i < linhas.length; i++) {
            const linha = linhas[i].trim();

            // Se esta linha contém o logradouro
            if (linha.toLowerCase().includes(logradouro.toLowerCase())) {
                // Procurar por número na mesma linha
                const numeroMatch = linha.match(/(\d+)/);
                if (numeroMatch) {
                    return `${logradouro}, ${numeroMatch[1]}`;
                }

                // Procurar na próxima linha
                if (i + 1 < linhas.length) {
                    const proximaLinha = linhas[i + 1].trim();
                    const numeroMatch = proximaLinha.match(/(\d+)/);
                    if (numeroMatch) {
                        return `${logradouro}, ${numeroMatch[1]}`;
                    }
                }
            }
        }

        return logradouro;
    }

    function limparCaracteresEspeciaisResponsavel(valor) {
        if (!valor || typeof valor !== 'string') {
            return valor;
        }

        // Log do valor original
        const valorOriginal = valor;

        // Remover espaços do início e fim
        valor = valor.trim();

        // Remover caracteres especiais comuns do final
        // Manter apenas letras, números e alguns caracteres válidos no final
        valor = valor.replace(/[^\w\s@.-]+$/g, '');

        // Remover pontos, vírgulas e outros sinais de pontuação do final
        valor = valor.replace(/[.,;:!?'"(){}[\]<>|\\\/]+$/g, '');

        // Remover espaços novamente após limpeza
        valor = valor.trim();

        // Log apenas se houve mudança
        if (valor !== valorOriginal) {
            debug.log(`🧹 [FASE 6-LIMPEZA] "${valorOriginal}" → "${valor}"`);
        }

        return valor;
    }

    function preencherCamposResponsavel(dados) {
        debug.log('🔍 [FASE 6] Iniciando preenchimento dos campos:', dados);
        debug.log('🔍 [FASE 6] Tipo de dados:', typeof dados);
        debug.log('🔍 [FASE 6] Chaves disponíveis:', Object.keys(dados));

        // Mapeamento dos dados extraídos (generic keys) para os IDs dos campos do formulário (responsavel_ prefixed)
        const mapeamentoCampos = {
            'nome_completo': 'responsavel_nome_completo',
            'cpf': 'responsavel_cpf',
            'email': 'responsavel_email',
            'telefone': 'responsavel_telefone',
            'data_nascimento': 'responsavel_data_nascimento',
            'cep': 'responsavel_cep',
            'logradouro': 'responsavel_logradouro',
            'numero': 'responsavel_numero',
            'complemento': 'responsavel_complemento',
            'bairro': 'responsavel_bairro',
            'cidade': 'responsavel_cidade',
            'estado': 'responsavel_estado'
        };

        debug.log('🔍 [FASE 6] Mapeamento de campos:', mapeamentoCampos);

        // Preencher campos com os dados extraídos
        Object.keys(dados).forEach(campoExtraido => {
            const valor = dados[campoExtraido];
            const campoId = mapeamentoCampos[campoExtraido]; // Get the responsavel_ prefixed ID

            debug.log(`🔍 [FASE 6] Processando campo: ${campoExtraido} = ${valor} → ${campoId}`);

            if (valor && campoId) {
                const campo = document.getElementById(campoId);
                debug.log(`🔍 [FASE 6] Elemento encontrado para ${campoId}:`, campo);

                if (campo) {
                    let valorFinal = valor;

                    // ✅ CORREÇÃO: Conversão de data para Fase 6 (igual à Fase 5)
                    if (campoId === 'responsavel_data_nascimento' && valorFinal) {
                        const dataMatch = valorFinal.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
                        if (dataMatch) {
                            const [, dia, mes, ano] = dataMatch;
                            valorFinal = `${ano}-${mes.padStart(2, '0')}-${dia.padStart(2, '0')}`;
                            debug.log(`🔧 [FASE 6 ISOLADA] Data convertida: ${valor} → ${valorFinal}`);
                        }
                    }

                    debug.log(`✅ [FASE 6] Preenchendo ${campoId}: ${valorFinal}`);

                    // Definir o valor do campo
                    campo.value = valorFinal;
                    debug.log(`✅ [FASE 6] Valor definido para ${campoId}: ${campo.value}`);

                    // Aplicar classes de validação
                    campo.classList.remove('is-invalid');
                    campo.classList.add('is-valid');

                    // Aplicar máscaras específicas
                    if (campoId === 'responsavel_cpf' && typeof Inputmask !== 'undefined') {
                        Inputmask({"mask": "999.999.999-99"}).mask(campo);
                        debug.log(`🎭 [FASE 6] Máscara CPF aplicada em ${campoId}`);
                    }

                    if (campoId === 'responsavel_telefone' && typeof Inputmask !== 'undefined') {
                        Inputmask({"mask": "(99) 99999-9999"}).mask(campo);
                        debug.log(`🎭 [FASE 6] Máscara telefone aplicada em ${campoId}`);
                    }

                    if (campoId === 'responsavel_cep' && typeof Inputmask !== 'undefined') {
                        Inputmask({"mask": "99999-999"}).mask(campo);
                        debug.log(`🎭 [FASE 6] Máscara CEP aplicada em ${campoId}`);
                    }

                    // Trigger de eventos para validação
                    $(campo).trigger('blur');
                    debug.log(`✅ [FASE 6] Evento blur disparado para ${campoId}`);

                } else {
                    debug.warn(`⚠️ [FASE 6] Campo não encontrado: ${campoId}`);
                    debug.warn(`⚠️ [FASE 6] Tentando buscar por: document.getElementById('${campoId}')`);
                }
            } else {
                debug.log(`⚠️ [FASE 6] Campo ignorado: ${campoExtraido} (valor: ${valor}, campoId: ${campoId})`);
            }
        });

        // Verificar se os campos foram preenchidos corretamente
        setTimeout(() => {
            const camposPreenchidos = {};
            Object.keys(mapeamentoCampos).forEach(campoExtraido => {
                const campoId = mapeamentoCampos[campoExtraido];
                const campo = document.getElementById(campoId);
                if (campo) {
                    camposPreenchidos[campoId] = campo.value;
                }
            });

            debug.log('✅ [FASE 6] Verificação final dos campos preenchidos:', camposPreenchidos);
        }, 100);

        debug.log('✅ [FASE 6] Preenchimento dos campos concluído');
    }

    async function previewDadosIdentificadosResponsavel(texto) {
        if (!texto.trim()) {
            document.getElementById('resultadoPreviewResponsavel').classList.add('d-none');
            return;
        }

        try {
            const dados = await extrairDadosResponsavel(texto);
            const preview = document.getElementById('dadosIdentificadosResponsavel');
            const container = document.getElementById('resultadoPreviewResponsavel');

            if (Object.keys(dados).length === 0) {
                container.classList.add('d-none');
                return;
            }

            // ✅ EQUIPARAÇÃO COM FASE 5: Layout em lista vertical idêntico
            let html = '';
            let camposPreenchidos = 0;

            Object.keys(dados).forEach(campoExtraido => {
                const valor = dados[campoExtraido];
                const label = obterLabelCampoResponsavel(campoExtraido);

                if (valor && valor.toString().trim() !== '') {
                    html += `
                        <div class="mb-2">
                            <div class="d-flex align-items-center">
                                <i class="fas fa-check text-success me-2"></i>
                                <strong>${label}:</strong>
                                <span class="ms-2 text-muted">${valor}</span>
                            </div>
                        </div>
                    `;
                    camposPreenchidos++;
                }
            });

            if (camposPreenchidos > 0) {
                // ✅ EQUIPARAÇÃO: Mesmo cabeçalho da Fase 5 com contador
                html = `
                    <div class="d-flex align-items-center mb-3">
                        <i class="fas fa-magic text-success me-2"></i>
                        <span class="badge bg-success ms-2">${camposPreenchidos}</span>
                    </div>
                ` + html;

                preview.innerHTML = html;
                container.classList.remove('d-none');

                debug.log(`✅ [PREVIEW-FASE6] ${camposPreenchidos} campos identificados e exibidos`);
            } else {
                container.classList.add('d-none');
            }

        } catch (error) {
            debug.error('❌ [PREVIEW-FASE6] Erro no preview:', error);
            document.getElementById('resultadoPreviewResponsavel').classList.add('d-none');
        }
    }

    function obterLabelCampoResponsavel(campoExtraido) {
        const labels = {
            'nome_completo': 'Nome Completo',
            'cpf': 'CPF',
            'email': 'E-mail',
            'telefone': 'Telefone',
            'data_nascimento': 'Data de Nascimento',
            'cep': 'CEP',
            'logradouro': 'Logradouro',
            'numero': 'Número',
            'complemento': 'Complemento',
            'bairro': 'Bairro',
            'cidade': 'Cidade',
            'estado': 'Estado'
        };
        return labels[campoExtraido] || campoExtraido;
    }

    // =========================================================================
    // FUNÇÕES DE RECUPERAÇÃO
    // =========================================================================

    // ✅ FUNÇÃO: Solicitar reenvio de E-mail
    window.solicitarReenvioEmail = function() {
        debug.log('📧 [EMAIL] Solicitando reenvio de código via E-mail...');

        // Verificar se já foi usado recentemente
        const ultimoEnvioEmail = localStorage.getItem('ultimoEnvioEmail');
        const agora = new Date().getTime();
        const tempoEspera = 2 * 60 * 1000; // 2 minutos

        if (ultimoEnvioEmail && (agora - parseInt(ultimoEnvioEmail)) < tempoEspera) {
            const tempoRestante = Math.ceil((tempoEspera - (agora - parseInt(ultimoEnvioEmail))) / 1000);
            const minutos = Math.floor(tempoRestante / 60);
            const segundos = tempoRestante % 60;
            const tempoFormatado = minutos > 0 ? `${minutos}:${segundos.toString().padStart(2, '0')}` : `${segundos}s`;

            Swal.fire({
                title: '⏱️ Aguarde um momento',
                text: `Por favor, aguarde ${tempoFormatado} antes de solicitar um novo E-mail.`,
                icon: 'warning',
                timer: 3000,
                showConfirmButton: false
            });
            return;
        }

        const orderId = document.getElementById('order_id_assinatura').value;

        if (!orderId) {
            Swal.fire('Erro', 'ID do pedido não encontrado', 'error');
            return;
        }

        // Desabilitar botão
        const botaoEmail = document.getElementById('btn-reenvio-email');
        const textoBotao = document.getElementById('texto-btn-email');
        if (botaoEmail) {
            botaoEmail.disabled = true;
            botaoEmail.classList.add('btn-secondary');
            botaoEmail.classList.remove('btn-link');
            if (textoBotao) textoBotao.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Enviando...';
        }

        fetch('/api/resend-validation-email', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content')
            },
            body: JSON.stringify({ order_id: orderId })
        })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                // Registrar horário do envio
                localStorage.setItem('ultimoEnvioEmail', new Date().getTime());
                
                Swal.fire({
                    title: '✅ Código Reenviado!',
                    text: 'Um novo código foi enviado para o seu e-mail.',
                    icon: 'success',
                    confirmButtonText: 'OK',
                    confirmButtonColor: '#28a745'
                });

                // Iniciar timer visual no botão
                iniciarTimerBotaoEmail(120); // 2 minutos
            } else {
                throw new Error(data.message || 'Erro ao enviar e-mail');
            }
        })
        .catch(error => {
            debug.error('Erro no reenvio de e-mail:', error);
            Swal.fire('Erro', error.message || 'Falha de comunicação com o servidor', 'error');
            
            // Reabilitar botão
            if (botaoEmail) {
                botaoEmail.disabled = false;
                botaoEmail.classList.remove('btn-secondary');
                botaoEmail.classList.add('btn-link');
                if (textoBotao) textoBotao.textContent = 'Reenviar código por E-mail';
            }
        });
    };

    function iniciarTimerBotaoEmail(tempoInicialSegundos) {
        const botaoEmail = document.getElementById('btn-reenvio-email');
        const textoBotao = document.getElementById('texto-btn-email');

        if (!botaoEmail || !textoBotao) return;

        let tempoRestante = tempoInicialSegundos;
        botaoEmail.disabled = true;
        botaoEmail.classList.add('btn-secondary');
        botaoEmail.classList.remove('btn-link');

        const timer = setInterval(() => {
            const minutos = Math.floor(tempoRestante / 60);
            const segundos = tempoRestante % 60;
            const tempoFormatado = minutos > 0 ? `${minutos}:${segundos.toString().padStart(2, '0')}` : `${segundos}s`;

            textoBotao.textContent = `Reenviar código por E-mail (${tempoFormatado})`;

            tempoRestante--;

            if (tempoRestante < 0) {
                clearInterval(timer);
                botaoEmail.disabled = false;
                botaoEmail.classList.remove('btn-secondary');
                botaoEmail.classList.add('btn-link');
                textoBotao.textContent = 'Reenviar código por E-mail';
            }
        }, 1000);
    }

    // ✅ FUNÇÃO: Solicitar reenvio de SMS

    // =========================================================
    // NAVEGAÇÃO PARA FASE 11 (após validação da assinatura)
    // =========================================================

    function navegarParaFase11() {
        debug.log('🚀 [NAVEGAÇÃO] Navegando para Fase 11...');
        
        // Usar a função global unificada (restaurada do backup)
        if (typeof window.limparTodosOverlaysEBackdrops === 'function') {
            window.limparTodosOverlaysEBackdrops();
        }

        const pendingUrl = sessionStorage.getItem('pendingContractUrl');
        const pendingName = sessionStorage.getItem('pendingContractName');
        const pendingPublicAccessUrl = sessionStorage.getItem('pendingPublicAccessUrl');

        if (pendingUrl) {
            debug.log('📄 [NAVEGAÇÃO] Contrato pendente encontrado, usando lfShowStep11...');
            if (typeof window.lfShowStep11 === 'function') {
                window.lfShowStep11(pendingUrl, pendingName, undefined, pendingPublicAccessUrl);
            } else {
                // Fallback legado
                $('.form-section').hide();
                $('#step11').addClass('lf-force-block').show();
            }
            
            // Removido: Não limpar a URL do PDF da sessão para permitir F5 na tela final
        } else {
            // Se não houver contrato pendente (ex: pagamento via cartão/PIX sem pré-geração)
            debug.log('📄 [NAVEGAÇÃO] Nenhum contrato pendente, redirecionando para tela de sucesso padrão');
            $('.form-section').hide().removeClass('lf-force-block');
            $('#step11').addClass('lf-force-block').show();
        }

        // Limpeza de UI final
        setTimeout(() => {
            $('.modal-backdrop').remove();
            $('body').removeClass('modal-open').css('overflow', '');
        }, 500);
    }



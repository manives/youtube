    // Função para mostrar modal de assinatura digital após pagamento
    function mostrarModalAssinaturaDigital(orderId, customerEmail) {
        debug.log('Mostrando modal de assinatura digital:', {orderId, customerEmail});

        // Configurar dados no modal
        document.getElementById('email-assinatura').textContent = customerEmail;
        document.getElementById('order_id_assinatura').value = orderId;

        // Limpar campo de código
        document.getElementById('codigo_assinatura_input').value = '';
        document.getElementById('codigo_assinatura_input').classList.remove('is-invalid');

        // Mostrar modal
        const modal = new bootstrap.Modal(document.getElementById('modalAssinaturaDigital'));
        modal.show();

        // Focus no campo de código (aguardar modal estar totalmente carregado)
        setTimeout(() => {
            const codigoInput = document.getElementById('codigo_assinatura_input');
            if (codigoInput) {
                codigoInput.focus();
            }
        }, 800);
    }

    // Validação de código de assinatura
    document.addEventListener('DOMContentLoaded', function () {
        const form = document.getElementById('form-codigo-assinatura');
        const codigoInput = document.getElementById('codigo_assinatura_input');
        const btnValidar = document.getElementById('btn-validar-assinatura');

        // CORREÇÃO: Limpar estado de assinatura digital quando página carrega (novo contrato)
        // Verificar se é uma nova sessão/navegação
        const isNewSession = !sessionStorage.getItem('formIniciado');
        if (isNewSession) {
            // Limpar todos os dados relacionados à assinatura digital
            sessionStorage.removeItem('assinaturaDigitalSelecionada');
            sessionStorage.removeItem('assinaturaDigitalValidada');
            sessionStorage.removeItem('pagamentoRealizado');
            sessionStorage.removeItem('currentOrderId');
            debug.log('[CORREÇÃO] Estados de assinatura digital limpos para novo contrato');
        }

        // Marcar que o form foi iniciado
        sessionStorage.setItem('formIniciado', 'true');

        // CORREÇÃO: Garantir que botão de gerar contrato demo esteja sempre visível na fase 9
        setTimeout(() => {
            const step9 = document.getElementById('step9');
            const btnGerarDemo = document.getElementById('btn-gerar-contrato-demo');

            if (step9 && btnGerarDemo && step9.style.display !== 'none') {
                btnGerarDemo.style.display = 'inline-block';
                debug.log('[CORREÇÃO] Botão gerar contrato demo garantido como visível na fase 9');
            }
        }, 1000);

        // Salvar estado de assinatura digital quando checkbox é marcado
        const assinaturaCheckbox = document.getElementById('assinatura-digital');
        if (assinaturaCheckbox) {
            // CORREÇÃO: Garantir que checkbox inicie desmarcado em novo contrato
            if (isNewSession) {
                assinaturaCheckbox.checked = false;
            }

            assinaturaCheckbox.addEventListener('change', function (e) {
                sessionStorage.setItem('assinaturaDigitalSelecionada', e.target.checked ? 'true' : 'false');
                debug.log('Estado assinatura digital salvo:', e.target.checked);
            });
        }

        // Auto-format para código (só números)
        codigoInput.addEventListener('input', function (e) {
            const valor = e.target.value.replace(/\D/g, ''); // Só números
            e.target.value = valor;

            // Remover erro visual ao digitar
            e.target.classList.remove('is-invalid');
        });

        // Submit do formulário
        form.addEventListener('submit', function (e) {
            e.preventDefault();

            const codigo = codigoInput.value.trim();
            const orderId = document.getElementById('order_id_assinatura').value;

            if (codigo.length !== 6) {
                mostrarErroAssinatura('O código deve ter exatamente 6 dígitos');
                return;
            }

            // Mostrar loading
            const spinner = btnValidar.querySelector('.spinner-border');
            const icon = btnValidar.querySelector('i.fas');

            // ✅ CORREÇÃO: Verificar se elementos existem antes de acessar propriedades
            if (spinner && spinner.style) {
            spinner.style.display = 'inline-block';
            }
            if (icon && icon.style) {
            icon.style.display = 'none';
            }

            btnValidar.disabled = true;
            btnValidar.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Validando...';

            // Fazer requisição para validar
            // Capturar fingerprint do momento da validação
            const fingerprintValidacao = window.fingerprintManager && window.fingerprintManager.isReady() ?
                window.fingerprintManager.getFingerprint() : null;

            fetch('/assinatura/validar-codigo', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').content
                },
                body: JSON.stringify({
                    order_id: orderId,
                    codigo_validacao: codigo,
                    fingerprint_validate: fingerprintValidacao ? JSON.stringify(fingerprintValidacao) : null
                })
            })
                .then(response => response.json())
                .then(data => {
                    if (data.success) {
                        // Sucesso - salvar status e redirecionar
                        Swal.fire({
                            icon: 'success',
                            title: '✅ Assinatura Digital Validada!',
                            text: 'Seu contrato agora possui assinatura digital com validade jurídica.',
                            confirmButtonText: 'Continuar para Contrato',
                            allowOutsideClick: false
                        }).then(() => {
                            debug.log('🔐 [ASSINATURA] Código validado com sucesso, iniciando limpeza...');

                            // ✅ CORREÇÃO: Fechar modal de assinatura de forma robusta
                            try {
                                const modalAssinatura = document.getElementById('modalAssinaturaDigital');
                                const modalInstance = bootstrap.Modal.getInstance(modalAssinatura);

                                if (modalInstance) {
                                    modalInstance.hide();
                                    debug.log('✅ [ASSINATURA] Modal fechado via instance');
                                } else {
                                    // Fallback: fechar manualmente
                                    modalAssinatura.classList.remove('show');
                                    modalAssinatura.style.display = 'none';
                                    modalAssinatura.setAttribute('aria-hidden', 'true');
                                    modalAssinatura.removeAttribute('aria-modal');
                                    debug.log('✅ [ASSINATURA] Modal fechado manualmente');
                                }
                            } catch (error) {
                                debug.error('❌ [ASSINATURA] Erro ao fechar modal:', error);
                            }

                            // ✅ LIMPEZA ADICIONAL: Remover backdrops pendentes imediatamente
                            const backdropsPendentes = document.querySelectorAll('.modal-backdrop');
                            backdropsPendentes.forEach(backdrop => {
                                backdrop.remove();
                                debug.log('🧹 [ASSINATURA] Backdrop removido');
                            });

                            // Salvar estado de assinatura validada
                            sessionStorage.setItem('assinaturaDigitalValidada', 'true');
                            debug.log('💾 [ASSINATURA] Estado salvo no sessionStorage');

                            // ✅ AGUARDAR UM POUCO ANTES DE NAVEGAR (para garantir limpeza completa)
                            setTimeout(() => {
                                debug.log('🚀 [ASSINATURA] Navegando para fase 10 após validação...');
                            navegarParaFase11();
                            }, 200);
                        });
                    } else {
                        mostrarErroAssinatura(data.message || 'Código inválido. Tente novamente.');
                    }
                })
                .catch(error => {
                    debug.error('Erro na validação:', error);
                    mostrarErroAssinatura('Erro ao validar código. Tente novamente.');
                })
                .finally(() => {
                    // Restaurar botão
                    btnValidar.disabled = false;
                    btnValidar.innerHTML = '<i class="fas fa-key me-2"></i>Validar Assinatura Digital';
                });
        });
    });

    function mostrarErroAssinatura(mensagem) {
        debug.log('❌ [ERRO ASSINATURA] Mostrando erro:', mensagem);

        // ✅ APENAS FEEDBACK EMBAIXO DOS CAMPOS
        const codigoInput = document.getElementById('codigo_assinatura_input');
        const feedback = document.getElementById('codigo-assinatura-feedback');

        if (codigoInput) {
        codigoInput.classList.add('is-invalid');
        }

        if (feedback) {
        feedback.textContent = mensagem;
            feedback.style.setProperty('display', 'block', 'important');
            feedback.style.setProperty('color', '#dc3545', 'important');
            feedback.style.setProperty('background-color', '#f8d7da', 'important');
            feedback.style.setProperty('border', '1px solid #f5c6cb', 'important');
            feedback.style.setProperty('padding', '0.5rem', 'important');
            feedback.style.setProperty('border-radius', '0.25rem', 'important');
            feedback.style.setProperty('margin-top', '0.5rem', 'important');
            feedback.classList.add('d-block');
            debug.log('✅ [ERRO ASSINATURA] Feedback embaixo dos campos exibido');
        }

        // Focus no primeiro campo de código
        const firstDigitField = document.querySelector('.codigo-digito');
        if (firstDigitField) {
            firstDigitField.focus();
        } else if (codigoInput) {
        codigoInput.focus();
        codigoInput.select();
    }

        // Remover erro após 5 segundos
        setTimeout(() => {
            const feedback = document.getElementById('codigo-assinatura-feedback');
            const codigoInput = document.getElementById('codigo_assinatura_input');

            if (feedback) {
                feedback.style.display = 'none';
                feedback.classList.remove('d-block');
            }
            if (codigoInput) {
                codigoInput.classList.remove('is-invalid');
            }
            // Remover classe de erro dos campos de dígito
            const digitFields = document.querySelectorAll('.codigo-digito');
            digitFields.forEach(field => field.classList.remove('is-invalid'));
            debug.log('🧹 [ERRO ASSINATURA] Classes de erro removidas');
        }, 5000);
    }

    /* 
     * ⚠️ [DESATIVADO PARA EVITAR COLISÕES] 
     * Estas funções agora são gerenciadas de forma centralizada em pix.js / assinatura.js
     * 
    function navegarParaFase11() {
        debug.log('🚀 [NAVEGAÇÃO] Iniciando navegação para fase 11...');

        // ✅ CORREÇÃO: Limpeza completa de overlays e backdrops ANTES da navegação
        limparTodosOverlaysEBackdrops();

        // Ocultar todas as seções
        document.querySelectorAll('.form-section').forEach(section => {
            section.style.display = 'none';
        });

        // Mostrar fase 11
        const step11 = document.getElementById('step11');
        if (step11) {
            step11.style.display = 'block';

            // Atualizar indicadores de navegação
            document.querySelectorAll('.step-indicator').forEach((indicator, index) => {
                indicator.classList.remove('active');
                if (index < 11) {
                    indicator.classList.add('completed');
                }
                if (index === 10) { // Step 11 (índice 10)
                    indicator.classList.add('active');
                }
            });

            // ✅ GARANTIR INTERATIVIDADE: Verificar se os botões estão funcionais
            setTimeout(() => {
                verificarInteratividadeFase11();
            }, 500);

            // Scroll para o topo
            window.scrollTo({top: 0, behavior: 'smooth'});

            debug.log('✅ [NAVEGAÇÃO] Fase 11 exibida com sucesso');
        } else {
            debug.error('❌ [NAVEGAÇÃO] Elemento step11 não encontrado');
        }
    }

    function limparTodosOverlaysEBackdrops() {
        debug.log('🧹 [LIMPEZA] Iniciando limpeza completa de overlays e backdrops...');
        try {
            const backdrops = document.querySelectorAll('.modal-backdrop');
            backdrops.forEach(backdrop => backdrop.remove());
            const modaisAtivos = document.querySelectorAll('.modal.show');
            modaisAtivos.forEach(modal => {
                const modalInstance = bootstrap.Modal.getInstance(modal);
                if (modalInstance) modalInstance.hide();
                modal.classList.remove('show');
                modal.style.display = 'none';
            });
            const body = document.body;
            body.classList.remove('modal-open');
            body.style.overflow = '';
            body.style.paddingRight = '';
        } catch (error) {
            debug.error('❌ [LIMPEZA] Erro durante limpeza:', error);
        }
    }

    function verificarInteratividadeFase11() {
        debug.log('🔍 [INTERATIVIDADE] Verificando fase 11...');
        try {
            document.querySelectorAll('.modal-backdrop').forEach(backdrop => backdrop.remove());
            document.body.classList.remove('modal-open');
            document.body.style.overflow = '';
        } catch (error) {
            debug.error('❌ [INTERATIVIDADE] Erro durante verificação:', error);
        }
    }
    */

    // ✅ FUNÇÃO DE DEBUG: Para uso manual no console se necessário
    window.forcarLimpezaCompleta = function() {
        debug.log('🔧 Iniciando limpeza forçada completa...');

        // Executar todas as funções de limpeza
        limparTodosOverlaysEBackdrops();

        setTimeout(() => {
            verificarInteratividadeFase11();

            // Limpeza adicional extra
            document.querySelectorAll('*').forEach(elemento => {
                const style = window.getComputedStyle(elemento);
                if (style.position === 'fixed' &&
                    parseInt(style.zIndex) >= 1000 &&
                    (parseFloat(style.opacity) < 0.1 || !style.backgroundColor || style.backgroundColor === 'transparent')) {
                    debug.log('🔧 Removendo elemento suspeito:', elemento);
                    elemento.remove();
                }
            });

            // Reset final robusto
            document.body.className = document.body.className.replace(/modal-open/g, '');
            document.body.style.overflow = '';
            document.body.style.paddingRight = '';
            document.body.style.position = '';

            debug.log('✅ Limpeza forçada concluída! Use no console: forcarLimpezaCompleta()');

        }, 300);
    };

    // ✅ Adicionar log de carregamento da correção
    debug.log('🔧 [CORREÇÃO OVERLAY] Sistema de limpeza de overlays carregado!');
    debug.log('📋 [CORREÇÃO OVERLAY] Funcionalidades ativas:');
    debug.log('   • Limpeza automática de overlays na validação da assinatura');
    debug.log('   • Verificação de interatividade na fase 10');
    debug.log('   • Remoção robusta de backdrops e modais');
    debug.log('   • Reset completo de classes e estilos do body');
    debug.log('🔧 Se o problema persistir, use: forcarLimpezaCompleta()');
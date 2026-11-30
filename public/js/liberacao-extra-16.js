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

    // ✅ NOVA FUNÇÃO: Limpeza robusta de overlays, backdrops e modais
    function limparTodosOverlaysEBackdrops() {
        debug.log('🧹 [LIMPEZA] Iniciando limpeza completa de overlays e backdrops...');

        try {
            // 1. Remover todos os backdrops de modal do Bootstrap
            const backdrops = document.querySelectorAll('.modal-backdrop');
            backdrops.forEach((backdrop, index) => {
                debug.log(`🧹 [LIMPEZA] Removendo backdrop ${index + 1} de ${backdrops.length}`);
                backdrop.remove();
            });
            debug.log(`✅ [LIMPEZA] ${backdrops.length} backdrop(s) removido(s)`);

            // 2. Fechar todos os modais ativos do Bootstrap
            const modaisAtivos = document.querySelectorAll('.modal.show');
            modaisAtivos.forEach((modal, index) => {
                debug.log(`🧹 [LIMPEZA] Fechando modal ativo ${index + 1}: ${modal.id}`);
                try {
                    const modalInstance = bootstrap.Modal.getInstance(modal);
                    if (modalInstance) {
                        modalInstance.hide();
                    }
                    modal.classList.remove('show');
                    modal.style.display = 'none';
                    modal.removeAttribute('aria-modal');
                    modal.setAttribute('aria-hidden', 'true');
                } catch (e) {
                    debug.warn(`⚠️ [LIMPEZA] Erro ao fechar modal ${modal.id}:`, e);
                }
            });
            debug.log(`✅ [LIMPEZA] ${modaisAtivos.length} modal(is) ativo(s) fechado(s)`);

            // 3. Remover overlay personalizado (pageOverlay)
            const pageOverlay = document.getElementById('pageOverlay');
            if (pageOverlay) {
                pageOverlay.style.display = 'none';
                pageOverlay.style.visibility = 'hidden';
                pageOverlay.style.opacity = '0';
                debug.log('✅ [LIMPEZA] pageOverlay removido');
            }

            // 4. Limpar classes e estilos do body
            const body = document.body;
            if (body.classList.contains('modal-open')) {
                body.classList.remove('modal-open');
                debug.log('✅ [LIMPEZA] Classe modal-open removida do body');
            }

            // 5. Reset do padding-right do body (adicionado pelo Bootstrap)
            if (body.style.paddingRight) {
                body.style.paddingRight = '';
                debug.log('✅ [LIMPEZA] padding-right do body resetado');
            }

            // 6. Reset do overflow do body
            if (body.style.overflow) {
                body.style.overflow = '';
                debug.log('✅ [LIMPEZA] overflow do body resetado');
            }

            // 7. Remover qualquer z-index alto que possa estar interferindo
            const elementosComZIndex = document.querySelectorAll('[style*="z-index"]');
            elementosComZIndex.forEach((elemento, index) => {
                const zIndex = parseInt(elemento.style.zIndex);
                if (zIndex >= 9999) {
                    debug.log(`🧹 [LIMPEZA] Removendo z-index alto (${zIndex}) do elemento:`, elemento.tagName, elemento.id || elemento.className);
                    elemento.style.zIndex = '';
                }
            });

            // 8. Garantir que SweetAlert também seja fechado
            if (typeof Swal !== 'undefined' && Swal.isVisible()) {
                Swal.close();
                debug.log('✅ [LIMPEZA] SweetAlert fechado');
            }

            // 9. Limpeza adicional de elementos com posição fixed que podem estar interferindo
            const elementosFixed = document.querySelectorAll('[style*="position: fixed"], [style*="position:fixed"]');
            elementosFixed.forEach((elemento) => {
                // Verificar se é um elemento modal ou overlay problemático
                if (elemento.style.backgroundColor &&
                    (elemento.style.backgroundColor.includes('rgba') || elemento.style.backgroundColor.includes('rgb')) &&
                    elemento !== pageOverlay) {
                    debug.log('🧹 [LIMPEZA] Removendo elemento fixed suspeito:', elemento);
                    elemento.remove();
                }
            });

            // 10. Aguardar um pouco e fazer uma segunda limpeza para garantir
            setTimeout(() => {
                const backdropsPendentes = document.querySelectorAll('.modal-backdrop');
                if (backdropsPendentes.length > 0) {
                    debug.log(`🧹 [LIMPEZA SECUNDÁRIA] Removendo ${backdropsPendentes.length} backdrop(s) pendente(s)`);
                    backdropsPendentes.forEach(backdrop => backdrop.remove());
                }

                // Reset final do body
                document.body.classList.remove('modal-open');
                document.body.style.overflow = '';
                document.body.style.paddingRight = '';

                debug.log('✅ [LIMPEZA] Limpeza robusta concluída com sucesso!');
            }, 300);

                 } catch (error) {
            debug.error('❌ [LIMPEZA] Erro durante limpeza:', error);
        }
    }

    // ✅ NOVA FUNÇÃO: Verificar e garantir interatividade da fase 11
    function verificarInteratividadeFase11() {
        debug.log('🔍 [INTERATIVIDADE] Verificando fase 11...');

        try {
            // 1. Verificar se ainda há overlays ou backdrops interferindo
            const backdropsPendentes = document.querySelectorAll('.modal-backdrop');
            const overlaysProblematicos = document.querySelectorAll('[style*="position: fixed"][style*="z-index"]');

            if (backdropsPendentes.length > 0) {
                debug.log(`⚠️ [INTERATIVIDADE] Removendo ${backdropsPendentes.length} backdrop(s) pendente(s) na fase 11`);
                backdropsPendentes.forEach(backdrop => backdrop.remove());
            }

            // 2. Verificar se há elementos com z-index muito alto na fase 11
            overlaysProblematicos.forEach(elemento => {
                const zIndex = parseInt(elemento.style.zIndex);
                if (zIndex >= 1000 && elemento.style.position === 'fixed') {
                    debug.log('⚠️ [INTERATIVIDADE] Elemento com z-index alto detectado:', elemento);

                    // Se for transparente ou com opacity baixa, pode ser um overlay problemático
                    const opacity = parseFloat(elemento.style.opacity) || 1;
                    const hasBackground = elemento.style.backgroundColor && elemento.style.backgroundColor !== 'transparent';

                    if (opacity < 0.1 || !hasBackground) {
                        debug.log('🧹 [INTERATIVIDADE] Removendo overlay problemático');
                        elemento.remove();
                    }
                }
            });

            // 3. Garantir que o body não tenha classes ou estilos problemáticos
            const body = document.body;
            if (body.classList.contains('modal-open')) {
                body.classList.remove('modal-open');
                debug.log('✅ [INTERATIVIDADE] Classe modal-open removida do body na fase 10');
            }

            if (body.style.overflow === 'hidden') {
                body.style.overflow = '';
                debug.log('✅ [INTERATIVIDADE] Overflow do body restaurado na fase 10');
            }

            // 4. Verificar se os botões da fase 10 estão clicáveis
            const step10 = document.getElementById('step10');
            if (step10) {
                const botoesFase10 = step10.querySelectorAll('button, .btn, [onclick], [type="submit"]');
                let botoesProblematicos = 0;

                botoesFase10.forEach(botao => {
                    const style = window.getComputedStyle(botao);
                    if (style.pointerEvents === 'none' || style.visibility === 'hidden' || style.display === 'none') {
                        botoesProblematicos++;
                        debug.log('⚠️ [INTERATIVIDADE] Botão com problema detectado:', botao);

                        // Tentar corrigir
                        if (style.pointerEvents === 'none') {
                            botao.style.pointerEvents = 'auto';
                        }
                    }
                });

                debug.log(`🔍 [INTERATIVIDADE] Verificados ${botoesFase10.length} botões, ${botoesProblematicos} com problemas corrigidos`);
            }

            // 5. Teste final: criar um elemento de teste para verificar se cliques funcionam
            const testeClick = document.createElement('div');
            testeClick.style.position = 'fixed';
            testeClick.style.top = '50%';
            testeClick.style.left = '50%';
            testeClick.style.width = '1px';
            testeClick.style.height = '1px';
            testeClick.style.zIndex = '99999';
            testeClick.style.opacity = '0';
            testeClick.style.pointerEvents = 'auto';

            document.body.appendChild(testeClick);

            const elementoClicavel = document.elementFromPoint(
                window.innerWidth / 2,
                window.innerHeight / 2
            );

            testeClick.remove();

            if (elementoClicavel && elementoClicavel.tagName.toLowerCase() === 'div' &&
                elementoClicavel.style.position === 'fixed' &&
                !elementoClicavel.onclick &&
                !elementoClicavel.classList.contains('container')) {
                debug.log('⚠️ [INTERATIVIDADE] Possível overlay invisível detectado no centro da tela');
                elementoClicavel.remove();
            }

            debug.log('✅ [INTERATIVIDADE] Verificação da fase 10 concluída com sucesso!');

                 } catch (error) {
            debug.error('❌ [INTERATIVIDADE] Erro durante verificação:', error);
        }
    }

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
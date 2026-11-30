// Fix para importação de compositores - Versão corrigida
debug.log('🔧 Carregando fix para compositores...');

// Variável para controle do modal de progresso
let modalProgressoCompositor = null;

// Cache para evitar execuções repetidas
let ultimaExecucaoFase7 = 0;
let fase7JaProcessada = false;

// Função para criar e mostrar modal de progresso
function mostrarProgressoImportacao(total) {
    const modalId = 'modal-progresso-compositores';
    
    // Remover modal existente se houver
    const modalExistente = document.getElementById(modalId);
    if (modalExistente) {
        modalExistente.remove();
    }
    
    // Criar modal de progresso
    const modalHTML = `
        <div id="${modalId}" class="modal fade show" style="display: block; background: rgba(0,0,0,0.5);" tabindex="-1">
            <div class="modal-dialog modal-dialog-centered">
                <div class="modal-content">
                    <div class="modal-header bg-primary text-white">
                        <h5 class="modal-title">
                            <i class="fas fa-music me-2"></i>Importando Compositores
                        </h5>
                    </div>
                    <div class="modal-body">
                        <div class="text-center mb-3">
                            <div class="spinner-border text-primary" role="status">
                                <span class="visually-hidden">Carregando...</span>
                            </div>
                        </div>
                        <p class="text-center mb-3">
                            <strong>Aguarde...</strong><br>
                            Os compositores estão sendo importados sequencialmente
                        </p>
                        <div class="progress mb-3" style="height: 25px;">
                            <div id="barra-progresso-compositores" class="progress-bar bg-success progress-bar-striped progress-bar-animated" 
                                 role="progressbar" style="width: 0%" aria-valuenow="0" aria-valuemin="0" aria-valuemax="100">
                                <span id="texto-progresso-compositores">0 / ${total}</span>
                            </div>
                        </div>
                        <div id="status-compositor-atual" class="alert alert-info text-center">
                            <i class="fas fa-clock me-2"></i>Preparando importação...
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    document.body.insertAdjacentHTML('beforeend', modalHTML);
    modalProgressoCompositor = document.getElementById(modalId);
    
    debug.log('📊 Modal de progresso criado para', total, 'compositores');
}

// Função para atualizar progresso
function atualizarProgressoImportacao(atual, total, nomeCompositor = '') {
    const barra = document.getElementById('barra-progresso-compositores');
    const texto = document.getElementById('texto-progresso-compositores');
    const status = document.getElementById('status-compositor-atual');
    
    if (barra && texto && status) {
        const porcentagem = (atual / total) * 100;
        
        barra.style.width = porcentagem + '%';
        barra.setAttribute('aria-valuenow', porcentagem);
        texto.textContent = `${atual} / ${total}`;
        
        if (nomeCompositor) {
            status.innerHTML = `<i class="fas fa-user-plus me-2"></i>Adicionando: <strong>${nomeCompositor}</strong>`;
            status.className = 'alert alert-warning text-center';
        }
        
        debug.log(`📊 Progresso atualizado: ${atual}/${total} (${porcentagem.toFixed(1)}%)`);
    }
}

// Função para finalizar progresso
function finalizarProgressoImportacao(total) {
    const barra = document.getElementById('barra-progresso-compositores');
    const texto = document.getElementById('texto-progresso-compositores');
    const status = document.getElementById('status-compositor-atual');
    
    if (barra && texto && status) {
        barra.style.width = '100%';
        barra.className = 'progress-bar bg-success';
        texto.textContent = `${total} / ${total}`;
        status.innerHTML = `<i class="fas fa-check-circle me-2"></i><strong>Todos os compositores foram importados com sucesso!</strong>`;
        status.className = 'alert alert-success text-center';
    }
    
    // Fechar modal após 2 segundos
    setTimeout(() => {
        if (modalProgressoCompositor) {
            modalProgressoCompositor.remove();
            modalProgressoCompositor = null;
        }
    }, 2000);
    
    debug.log('🎉 Importação de compositores finalizada com sucesso!');
}

// Sobrescrever as funções de compositores com versão corrigida
function limparCompositoresExistentesFixed() {
    debug.log('🧹 [FIXED] Limpando compositores existentes...');
    
    // Remover todos os compositores adicionais (não o principal)
    const compositoresAdicionais = document.querySelectorAll('.composer-item:not(#compositor-principal)');
    compositoresAdicionais.forEach(compositor => {
        compositor.remove();
    });
    
    // Limpar campos de novo compositor
    const campoNome = document.getElementById('novo_compositor_nome');
    const campoPercentual = document.getElementById('novo_compositor_percentual');
    
    if (campoNome) campoNome.value = '';
    if (campoPercentual) campoPercentual.value = '';
    
    debug.log(`✅ [FIXED] ${compositoresAdicionais.length} compositores adicionais removidos`);
}

function preencherCompositoresFixed(compositores, percentuaisIguais = false) {
    debug.log('🎵 [FIXED] Iniciando preenchimento de compositores:', compositores);
    debug.log('⚖️ [FIXED] Percentuais iguais ativado:', percentuaisIguais);
    
    if (!compositores || compositores.length === 0) {
        debug.log('❌ [FIXED] Nenhum compositor para preencher');
        return;
    }
    
    // NOVA LÓGICA: Verificar se já existe compositor principal
    const elementoCompositorPrincipal = document.getElementById('compositor_principal_nome');
    const compositorPrincipalExistente = elementoCompositorPrincipal && elementoCompositorPrincipal.textContent.trim() !== '';
    
    debug.log(`🔍 [FIXED] Compositor principal já existe: ${compositorPrincipalExistente ? 'SIM (' + elementoCompositorPrincipal.textContent + ')' : 'NÃO'}`);
    
    // TODOS os compositores vão como adicionais inicialmente
    debug.log(`👥 [FIXED] Todos os ${compositores.length} compositores serão importados como ADICIONAIS`);
    
    // Mostrar modal de progresso
    mostrarProgressoImportacao(compositores.length);
    
    // Iniciar importação sequencial de TODOS como adicionais
    setTimeout(() => {
        adicionarCompositoresSequencialFixed(compositores, 0, percentuaisIguais, compositorPrincipalExistente);
    }, 500);
}

function adicionarCompositoresSequencialFixed(compositores, index, percentuaisIguais, compositorPrincipalExistente = false) {
    if (index >= compositores.length) {
        debug.log('🎉 [FIXED] Todos os compositores foram adicionados com sucesso!');
        
        // Finalizar progresso
        finalizarProgressoImportacao(compositores.length);
        
        // NOVA LÓGICA: Remover duplicatas se compositor principal já existia
        if (compositorPrincipalExistente) {
            setTimeout(() => {
                removerCompositorPrincipalDosAdicionais();
            }, 1000);
        }
        
        // Mostrar resumo final
        setTimeout(() => {
            const totalCompositores = document.querySelectorAll('.composer-item').length;
            debug.log(`📊 [FINAL] Total de compositores na tela: ${totalCompositores} (1 principal + ${totalCompositores - 1} adicionais)`);
        }, 2000);
        return;
    }
    
    const compositor = compositores[index];
    debug.log(`🔄 [FIXED] [${index + 1}/${compositores.length}] Adicionando: ${compositor.nome} (${compositor.percentual}%)`);
    
    // Atualizar progresso
    atualizarProgressoImportacao(index + 1, compositores.length, compositor.nome);
    
    // Verificar se os campos existem
    const campoNome = document.getElementById('novo_compositor_nome');
    const campoPercentual = document.getElementById('novo_compositor_percentual');
    const btnAdicionar = document.getElementById('btn-add-compositor');
    
    debug.log('🔍 [DEBUG] Elementos encontrados:', {
        campoNome: !!campoNome,
        campoPercentual: !!campoPercentual,
        btnAdicionar: !!btnAdicionar,
        btnId: btnAdicionar?.id
    });
    
    if (!campoNome || !campoPercentual) {
        debug.log('❌ [FIXED] Campos não encontrados, tentando próximo...');
        setTimeout(() => {
            adicionarCompositoresSequencialFixed(compositores, index + 1, percentuaisIguais, compositorPrincipalExistente);
        }, 1000);
        return;
    }
    
    if (!btnAdicionar) {
        debug.log('❌ [FIXED] Botão btn-add-compositor não encontrado, tentando próximo...');
        setTimeout(() => {
            adicionarCompositoresSequencialFixed(compositores, index + 1, percentuaisIguais, compositorPrincipalExistente);
        }, 1000);
        return;
    }
    
    // Limpar e preencher campos
    campoNome.value = '';
    campoPercentual.value = '';
    
    setTimeout(() => {
        campoNome.value = compositor.nome;
        
        if (!percentuaisIguais && compositor.percentual) {
            campoPercentual.value = parseFloat(compositor.percentual);
        }
        
        debug.log(`📝 [FIXED] Campos preenchidos: "${compositor.nome}" ${percentuaisIguais ? '(% automático)' : '(' + compositor.percentual + '%)'}`);
        
        // Aplicar efeitos visuais se a função existir
        if (window.aplicarEfeitoVisual) {
            window.aplicarEfeitoVisual(campoNome);
            if (!percentuaisIguais) {
                window.aplicarEfeitoVisual(campoPercentual);
            }
        }
        
        // Aguardar e clicar no botão
        setTimeout(() => {
            debug.log(`🔘 [FIXED] Clicando em adicionar para: ${compositor.nome}`);
            btnAdicionar.click();
            
            // Aguardar processamento e continuar com próximo
            setTimeout(() => {
                const totalCompositores = document.querySelectorAll('.composer-item').length - 1;
                debug.log(`📊 [FIXED] Total de compositores adicionais visíveis: ${totalCompositores}`);
                
                // Continuar com o próximo
                adicionarCompositoresSequencialFixed(compositores, index + 1, percentuaisIguais, compositorPrincipalExistente);
            }, 1800); // Tempo maior para garantir que o DOM seja atualizado
            
        }, 500);
    }, 400);
}

// NOVA FUNÇÃO: Remover compositor principal da lista de adicionais
function removerCompositorPrincipalDosAdicionais() {
    debug.log('🔍 [DUPLICATA] Verificando duplicatas do compositor principal...');
    
    const elementoCompositorPrincipal = document.getElementById('compositor_principal_nome');
    if (!elementoCompositorPrincipal || !elementoCompositorPrincipal.textContent.trim()) {
        debug.log('❌ [DUPLICATA] Compositor principal não encontrado');
        return;
    }
    
    const nomeCompositorPrincipal = elementoCompositorPrincipal.textContent.trim();
    debug.log(`🔍 [DUPLICATA] Procurando por duplicata de: "${nomeCompositorPrincipal}"`);
    
    // Procurar por compositores adicionais com o mesmo nome
    const compositoresAdicionais = document.querySelectorAll('.composer-item:not(#compositor-principal)');
    let removidos = 0;
    
    compositoresAdicionais.forEach((compositor, index) => {
        const nomeElement = compositor.querySelector('[data-field="nome"], .composer-name, .nome-compositor');
        if (nomeElement) {
            const nomeCompositor = nomeElement.textContent.trim();
            
            if (nomeCompositor === nomeCompositorPrincipal) {
                debug.log(`❌ [DUPLICATA] Removendo duplicata: "${nomeCompositor}" (item ${index + 1})`);
                compositor.remove();
                removidos++;
            }
        }
    });
    
    if (removidos > 0) {
        debug.log(`✅ [DUPLICATA] ${removidos} duplicata(s) removida(s) com sucesso!`);
        
        // Mostrar resumo atualizado
        setTimeout(() => {
            const totalCompositores = document.querySelectorAll('.composer-item').length;
            debug.log(`📊 [DUPLICATA] Total final: ${totalCompositores} (1 principal + ${totalCompositores - 1} adicionais)`);
        }, 500);
    } else {
        debug.log('ℹ️ [DUPLICATA] Nenhuma duplicata encontrada');
    }
}

// NOVA FUNÇÃO: Remover compositor principal da lista ao navegar para Fase 7 (quando não havia compositor principal antes)
function removerCompositorPrincipalAoNavegar() {
    // debug.log('🎯 [NAVEGAÇÃO] Removendo compositor principal da lista de adicionais...');
    
    const elementoCompositorPrincipal = document.getElementById('compositor_principal_nome');
    if (!elementoCompositorPrincipal || !elementoCompositorPrincipal.textContent.trim()) {
        // debug.log('ℹ️ [NAVEGAÇÃO] Nenhum compositor principal para remover');
        return;
    }
    
    const nomeCompositorPrincipal = elementoCompositorPrincipal.textContent.trim();
    // debug.log(`🔍 [NAVEGAÇÃO] Procurando "${nomeCompositorPrincipal}" na lista de adicionais...`);
    
    const compositoresAdicionais = document.querySelectorAll('.composer-item:not(#compositor-principal)');
    let removido = false;
    
    compositoresAdicionais.forEach((compositor, index) => {
        if (removido) return; // Remover apenas o primeiro encontrado
        
        const nomeElement = compositor.querySelector('[data-field="nome"], .composer-name, .nome-compositor');
        if (nomeElement) {
            const nomeCompositor = nomeElement.textContent.trim();
            
            if (nomeCompositor === nomeCompositorPrincipal) {
                debug.log(`✅ Compositor duplicado removido: "${nomeCompositor}"`);
                compositor.remove();
                removido = true;
            }
        }
    });
    
    if (removido) {
        // debug.log('🎉 [NAVEGAÇÃO] Compositor principal removido da lista com sucesso!');
    } else {
        // debug.log('ℹ️ [NAVEGAÇÃO] Compositor principal não estava na lista de adicionais');
    }
}

// Aguardar DOM estar pronto e então sobrescrever as funções
document.addEventListener('DOMContentLoaded', function() {
    // Sobrescrever as funções originais
    if (window.limparCompositoresExistentes) {
        window.limparCompositoresExistentes = limparCompositoresExistentesFixed;
        debug.log('✅ [FIXED] Função limparCompositoresExistentes sobrescrita');
    }
    
    if (window.preencherCompositores) {
        window.preencherCompositores = preencherCompositoresFixed;
        debug.log('✅ [FIXED] Função preencherCompositores sobrescrita');
    }
    
    // NOVA FUNCIONALIDADE: Monitor de navegação para Fase 7
    monitorarNavegacaoFase7();
    
    debug.log('🔧 [FIXED] Fix para compositores carregado com sucesso!');
});

// NOVA FUNÇÃO: Monitorar navegação para Fase 7
function monitorarNavegacaoFase7() {
    debug.log('👁️ [MONITOR] Iniciando monitoramento da navegação para Fase 7...');
    
    // Observer para mudanças no DOM (quando a fase muda)
    const observer = new MutationObserver(function(mutations) {
        mutations.forEach(function(mutation) {
            if (mutation.type === 'attributes' || mutation.type === 'childList') {
                verificarSeEstaNaFase7();
            }
        });
    });
    
    // Monitorar mudanças no body
    observer.observe(document.body, {
        attributes: true,
        childList: true,
        subtree: true,
        attributeFilter: ['class', 'style', 'data-step']
    });
    
    // Também monitorar cliques em botões de navegação
    document.addEventListener('click', function(e) {
        const target = e.target;
        
        // Verificar se é um botão de navegação para frente
        if (target.matches('[onclick*="nextStep"]') || 
            target.matches('[onclick*="7"]') || 
            target.matches('.btn-next, .btn-proximo, .proximo') ||
            target.closest('[onclick*="nextStep"]')) {
            
            debug.log('🎯 [MONITOR] Clique detectado em botão de navegação');
            
            // Aguardar a mudança de fase e verificar
            setTimeout(() => {
                verificarSeEstaNaFase7();
            }, 1000);
        }
    });
    
    debug.log('✅ [MONITOR] Monitor da Fase 7 ativado');
}

// NOVA FUNÇÃO: Verificar se está na Fase 7 e executar limpeza se necessário
function verificarSeEstaNaFase7() {
    // Verificar cache de tempo para evitar execução excessiva
    const agora = Date.now();
    if (agora - ultimaExecucaoFase7 < 1000) { // Mínimo 1 segundo entre execuções
        return;
    }
    ultimaExecucaoFase7 = agora;

    const indicadoresFase7 = [
        document.querySelector('#step7:not([style*="display: none"])'),
        document.querySelector('[data-step="7"].active'),
        document.querySelector('.step-7.active'),
        document.querySelector('#btn-continue-step7'),
        document.querySelector('#percentual-container:not([style*="display: none"])'),
        // Verificar se existe elemento step7 visível
        document.getElementById('step7') && document.getElementById('step7').style.display !== 'none'
    ];
    
    const estaNaFase7 = indicadoresFase7.some(indicador => !!indicador);
    
    if (estaNaFase7 && !fase7JaProcessada) {
        debug.log('🎯 [FASE7] Fase 7 detectada! Executando limpeza de duplicatas...');
        fase7JaProcessada = true;
        
        // Aguardar um pouco para garantir que a fase foi totalmente carregada
        setTimeout(() => {
            removerCompositorPrincipalAoNavegar();
        }, 500);
        
        // Reset do cache após 10 segundos (caso o usuário navegue para outra fase e volte)
        setTimeout(() => {
            fase7JaProcessada = false;
        }, 10000);
    }
}

// Export para uso direto - VERSÃO ATUALIZADA
window.limparCompositoresExistentesFixed = limparCompositoresExistentesFixed;
window.preencherCompositoresFixed = preencherCompositoresFixed;
window.adicionarCompositoresSequencialFixed = adicionarCompositoresSequencialFixed;
window.removerCompositorPrincipalDosAdicionais = removerCompositorPrincipalDosAdicionais;
window.removerCompositorPrincipalAoNavegar = removerCompositorPrincipalAoNavegar;
window.monitorarNavegacaoFase7 = monitorarNavegacaoFase7;

// NOVA FUNCIONALIDADE: Loader para percentuais na fase 7
function implementarLoaderPercentuaisFase7() {
    debug.log('[LOADER-FASE7] Implementando loader para percentuais na fase 7');
    
    // 🔒 CORREÇÃO: Não implementar loader se dados foram importados
    if (window.dadosForamImportados) {
        debug.log('🔒 [LOADER-FASE7] BLOQUEADO - dados foram importados, não implementando loader');
        return;
    }
    
    const step7 = document.getElementById('step7');
    if (step7) {
        const observer = new MutationObserver(function(mutations) {
            mutations.forEach(function(mutation) {
                if (mutation.type === 'attributes' && mutation.attributeName === 'style') {
                    // Verificar se a fase 7 está sendo exibida
                    if (step7.style.display !== 'none') {
                        // 🔒 CORREÇÃO: Não aplicar loader se dados foram importados
                        if (window.dadosForamImportados) {
                            debug.log('🔒 [LOADER-FASE7] BLOQUEADO - dados foram importados, não aplicando loader');
                            return;
                        }
                        
                        debug.log('[LOADER-FASE7] Fase 7 detectada - exibindo loader nos percentage-badge');
                        
                        setTimeout(() => {
                            // Encontrar elementos .percentage-badge para aplicar spinner
                            const percentageBadges = document.querySelectorAll('.percentage-badge');
                            debug.log('[LOADER-FASE7] Encontrados', percentageBadges.length, 'elementos .percentage-badge');
                            
                            if (percentageBadges.length > 0) {
                                // Salvar valores originais
                                const valoresOriginais = Array.from(percentageBadges).map(badge => badge.innerHTML);
                                
                                // Aplicar spinner em cada percentage-badge
                                percentageBadges.forEach(badge => {
                                    badge.innerHTML = '<i class="fas fa-redo-alt" style="font-size: 14px; color: white; animation: spin 1s linear infinite;"></i>';
                                });
                                
                                // Adicionar CSS de animação se não existir
                                if (!document.getElementById('spinner-animation')) {
                                    const style = document.createElement('style');
                                    style.id = 'spinner-animation';
                                    style.textContent = `
                                        @keyframes spin {
                                            0% { transform: rotate(0deg); }
                                            100% { transform: rotate(360deg); }
                                        }
                                    `;
                                    document.head.appendChild(style);
                                }
                                
                                debug.log('[LOADER-FASE7] Spinners aplicados aos percentage-badge');
                            } else {
                                debug.warn('[LOADER-FASE7] Nenhum elemento .percentage-badge encontrado');
                            }
                            
                            // Executar recalcularPercentuaisIguais após mostrar os spinners
                            setTimeout(() => {
                                debug.log('[LOADER-FASE7] Executando recalcularPercentuaisIguais()');
                                // 🔒 CORREÇÃO: Verificar se dados foram importados antes de executar
                                if (window.dadosForamImportados) {
                                    debug.log('🔒 [LOADER-FASE7] BLOQUEADO - dados foram importados, não executando recalcularPercentuaisIguais');
                                    // Não fazer nada - apenas sair da função
                                    return;
                                }
                                
                                if (typeof recalcularPercentuaisIguais === 'function') {
                                    recalcularPercentuaisIguais();
                                    debug.log('[LOADER-FASE7] recalcularPercentuaisIguais() executada com sucesso');
                                } else {
                                    debug.warn('[LOADER-FASE7] Função recalcularPercentuaisIguais não encontrada');
                                    
                                    // Se a função não existir, restaurar valores originais
                                    if (percentageBadges.length > 0) {
                                        setTimeout(() => {
                                            percentageBadges.forEach((badge, index) => {
                                                badge.innerHTML = valoresOriginais[index];
                                            });
                                            debug.log('[LOADER-FASE7] Valores originais restaurados');
                                        }, 300);
                                    }
                                }
                                
                                // Os valores corretos serão aplicados automaticamente pela função
                                debug.log('[LOADER-FASE7] Recálculo concluído - percentage-badge atualizados');
                            }, 800);
                        }, 100);
                    }
                }
            });
        });
        
        // Começar a observar mudanças no step7
        observer.observe(step7, { 
            attributes: true, 
            attributeFilter: ['style'] 
        });
        
        debug.log('[LOADER-FASE7] Observer configurado para monitorar loader na fase 7');
    } else {
        debug.warn('[LOADER-FASE7] Elemento step7 não encontrado');
    }
}

// Inicializar o loader quando o DOM estiver pronto
document.addEventListener('DOMContentLoaded', function() {
    debug.log('[DEBUG-LOADER] DOM carregado - iniciando sistema de loader');
    
    // Verificação inicial detalhada
    setTimeout(() => {
        debug.log('[DEBUG-LOADER] Verificando elementos...');
        
        const step7 = document.getElementById('step7');
        const loader = document.getElementById('percentuais-loader');
        const container = document.getElementById('percentual-container');
        
        debug.log('[DEBUG-LOADER] Elementos encontrados:', {
            step7: !!step7,
            loader: !!loader, 
            container: !!container,
            step7Display: step7?.style.display,
            loaderDisplay: loader?.style.display
        });
        
        implementarLoaderPercentuaisFase7();
        
        // MÉTODO ALTERNATIVO: Interceptar navegação direta para fase 7
        interceptarNavigacaoFase7();
        
        debug.log('[LOADER-FASE7] Loader de percentuais para fase 7 inicializado');
        
        // TESTE IMEDIATO: Se já estiver na fase 7
        if (step7 && step7.style.display !== 'none') {
            debug.log('[DEBUG-LOADER] Usuário já está na fase 7 - testando loader imediatamente');
            testarLoaderImediatamente();
        }
    }, 1000);
});

// NOVA FUNÇÃO: Teste imediato do loader
function testarLoaderImediatamente() {
    debug.log('[TESTE-IMEDIATO] Executando teste do loader');
    
    const loader = document.getElementById('percentuais-loader');
    
    if (loader) {
        debug.log('[TESTE-IMEDIATO] Loader encontrado - aplicando conteúdo');
        
        // Forçar conteúdo do loader
        loader.innerHTML = `
            <div style="text-align: center; padding: 15px;">
                <i class="fas fa-redo-alt" style="font-size: 24px; color: #007bff; animation: spin 1s linear infinite;"></i>
                <div style="font-size: 12px; color: #6c757d; margin-top: 8px; font-weight: 500;">Recalculando percentuais...</div>
            </div>
            <style>
                @keyframes spin {
                    0% { transform: rotate(0deg); }
                    100% { transform: rotate(360deg); }
                }
            </style>
        `;
        
        // Forçar estilos
        loader.style.display = 'block';
        loader.style.backgroundColor = '#f8f9fa';
        loader.style.borderRadius = '8px';
        loader.style.border = '1px solid #dee2e6';
        loader.style.marginTop = '10px';
        loader.style.padding = '0';
        loader.style.visibility = 'visible';
        loader.style.opacity = '1';
        
        debug.log('[TESTE-IMEDIATO] Loader forçado a aparecer');
        
        // Ocultar após teste
        setTimeout(() => {
            loader.style.display = 'none';
            debug.log('[TESTE-IMEDIATO] Loader de teste ocultado');
        }, 3000);
        
    } else {
        debug.error('[TESTE-IMEDIATO] Loader percentuais-loader NÃO encontrado no DOM');
        
        // Listar todos os elementos que têm "percentual" no ID
        const elementosPercentual = document.querySelectorAll('[id*="percentual"]');
        debug.log('[TESTE-IMEDIATO] Elementos com "percentual" no ID:', Array.from(elementosPercentual).map(el => el.id));
    }
}

// NOVA FUNÇÃO: Interceptar navegação para fase 7 diretamente
function interceptarNavigacaoFase7() {
    debug.log('[INTERCEPTOR] Configurando interceptor para navegação fase 7');
    
    // Interceptar cliques em botões de navegação para fase 7
    document.addEventListener('click', function(e) {
        const target = e.target;
        
        // Verificar se é navegação para fase 7
        if (target.id === 'btn-continue-step6' || 
            target.closest('#btn-continue-step6') ||
            (target.textContent && target.textContent.includes('Avançar') && document.querySelector('#step6:not([style*="display: none"])'))
        ) {
            debug.log('[INTERCEPTOR] Clique detectado para navegar para fase 7');
            
            // Aguardar a navegação ser processada e verificar se chegou na fase 7
            setTimeout(() => {
                verificarEMostrarLoaderFase7();
            }, 500);
        }
    });
    
    // Interceptar mudanças no hash da URL (se houver)
    window.addEventListener('hashchange', function() {
        if (window.location.hash === '#step7') {
            debug.log('[INTERCEPTOR] Hash change detectado para fase 7');
            setTimeout(() => {
                verificarEMostrarLoaderFase7();
            }, 200);
        }
    });
}

// NOVA FUNÇÃO: Verificar e mostrar loader diretamente
function verificarEMostrarLoaderFase7() {
    // 🔒 CORREÇÃO: Não executar se dados foram importados
    if (window.dadosForamImportados) {
        debug.log('🔒 [VERIFICADOR] BLOQUEADO - dados foram importados, não executando loader');
        return;
    }
    
    const step7 = document.getElementById('step7');
    
    if (step7 && step7.style.display !== 'none') {
        debug.log('[VERIFICADOR] Fase 7 confirmada - executando loader nos percentage-badge');
        
        // Encontrar todos os elementos .percentage-badge
        const percentageBadges = document.querySelectorAll('.percentage-badge');
        debug.log('[VERIFICADOR] Encontrados', percentageBadges.length, 'elementos .percentage-badge');
        
        if (percentageBadges.length > 0) {
            // Salvar valores originais
            const valoresOriginais = Array.from(percentageBadges).map(badge => badge.innerHTML);
            
            // Substituir por spinner
            percentageBadges.forEach(badge => {
                badge.innerHTML = '<i class="fas fa-redo-alt" style="font-size: 14px; color: white; animation: spin 1s linear infinite;"></i>';
                
                // Adicionar CSS de animação se não existir
                if (!document.getElementById('spinner-animation')) {
                    const style = document.createElement('style');
                    style.id = 'spinner-animation';
                    style.textContent = `
                        @keyframes spin {
                            0% { transform: rotate(0deg); }
                            100% { transform: rotate(360deg); }
                        }
                    `;
                    document.head.appendChild(style);
                }
            });
            
            debug.log('[VERIFICADOR] Spinners aplicados aos percentage-badge');
            
            // Executar recalcularPercentuaisIguais
            setTimeout(() => {
                debug.log('[VERIFICADOR] Executando recalcularPercentuaisIguais()');
                // 🔒 CORREÇÃO: Verificar se dados foram importados antes de executar
                if (window.dadosForamImportados) {
                    debug.log('🔒 [VERIFICADOR] BLOQUEADO - dados foram importados, não executando recalcularPercentuaisIguais');
                    // Não fazer nada - apenas sair da função
                    return;
                }
                
                if (typeof recalcularPercentuaisIguais === 'function') {
                    recalcularPercentuaisIguais();
                    debug.log('[VERIFICADOR] recalcularPercentuaisIguais() executada');
                } else {
                    debug.warn('[VERIFICADOR] Função recalcularPercentuaisIguais não encontrada');
                    
                    // Se a função não existir, restaurar valores originais
                    setTimeout(() => {
                        percentageBadges.forEach((badge, index) => {
                            badge.innerHTML = valoresOriginais[index];
                        });
                        debug.log('[VERIFICADOR] Valores originais restaurados');
                    }, 300);
                }
                
                // Os valores corretos já serão aplicados pela função recalcularPercentuaisIguais
                debug.log('[VERIFICADOR] Recálculo concluído - valores atualizados automaticamente');
            }, 800);
        } else {
            debug.warn('[VERIFICADOR] Nenhum elemento .percentage-badge encontrado');
        }
    }
}

// Export da nova função
window.implementarLoaderPercentuaisFase7 = implementarLoaderPercentuaisFase7;
window.interceptarNavigacaoFase7 = interceptarNavigacaoFase7;
window.verificarEMostrarLoaderFase7 = verificarEMostrarLoaderFase7;
window.testarLoaderImediatamente = testarLoaderImediatamente;

// FUNÇÃO SIMPLES PARA TESTE MANUAL VIA CONSOLE
window.testarLoader = function() {
    debug.log('🧪 [MANUAL] Testando loader manualmente...');
    
    const loader = document.getElementById('percentuais-loader');
    
    if (!loader) {
        debug.error('❌ [MANUAL] Elemento percentuais-loader não encontrado!');
        
        // Tentar encontrar o container para criar o loader
        const container = document.getElementById('percentual-container');
        if (container) {
            debug.log('🔧 [MANUAL] Container encontrado - criando loader temporário');
            
            const novoLoader = document.createElement('div');
            novoLoader.id = 'percentuais-loader-temp';
            novoLoader.innerHTML = `
                <div style="text-align: center; padding: 15px; background-color: #f8f9fa; border-radius: 8px; border: 1px solid #dee2e6; margin-top: 10px;">
                    <i class="fas fa-redo-alt" style="font-size: 24px; color: #007bff; animation: spin 1s linear infinite;"></i>
                    <div style="font-size: 12px; color: #6c757d; margin-top: 8px; font-weight: 500;">Testando loader...</div>
                </div>
                <style>
                    @keyframes spin {
                        0% { transform: rotate(0deg); }
                        100% { transform: rotate(360deg); }
                    }
                </style>
            `;
            
            container.appendChild(novoLoader);
            debug.log('✅ [MANUAL] Loader temporário criado e exibido');
            
            setTimeout(() => {
                novoLoader.remove();
                debug.log('🗑️ [MANUAL] Loader temporário removido');
            }, 3000);
        } else {
            debug.error('❌ [MANUAL] Container percentual-container também não encontrado!');
        }
        return;
    }
    
    debug.log('✅ [MANUAL] Loader encontrado - testando...');
    
    loader.innerHTML = `
        <div style="text-align: center; padding: 15px;">
            <i class="fas fa-redo-alt" style="font-size: 24px; color: #007bff; animation: spin 1s linear infinite;"></i>
            <div style="font-size: 12px; color: #6c757d; margin-top: 8px; font-weight: 500;">Teste manual do loader...</div>
        </div>
        <style>
            @keyframes spin {
                0% { transform: rotate(0deg); }
                100% { transform: rotate(360deg); }
            }
        </style>
    `;
    
    loader.style.display = 'block';
    loader.style.backgroundColor = '#f8f9fa';
    loader.style.borderRadius = '8px';
    loader.style.border = '1px solid #dee2e6';
    loader.style.marginTop = '10px';
    
    debug.log('🎯 [MANUAL] Loader deve estar visível agora!');
    
    setTimeout(() => {
        loader.style.display = 'none';
        debug.log('✅ [MANUAL] Teste concluído - loader ocultado');
    }, 3000);
};

// VERIFICAÇÃO INICIAL: Caso já esteja na fase 7 quando a página carrega
setTimeout(() => {
    const step7 = document.getElementById('step7');
    if (step7 && step7.style.display !== 'none') {
        debug.log('[INICIAL] Usuário já está na fase 7 - executando loader');
        verificarEMostrarLoaderFase7();
    }
    
    // Informar ao usuário como testar manualmente
    debug.log('🧪 Para testar o loader manualmente, execute no console: testarLoader()');
    debug.log('🧪 Ou execute a versão simples: testarLoaderSimples()');
}, 2000);

// FUNÇÃO DE TESTE SUPER SIMPLES - SEM DEPENDÊNCIAS
window.testarLoaderSimples = function() {
    debug.log('🔧 [SIMPLES] Testando loader simples...');
    
    // Verificar elementos básicos
    const container = document.getElementById('percentual-container');
    const step7 = document.getElementById('step7');
    
    debug.log('[SIMPLES] Elementos:', {
        container: !!container,
        step7: !!step7
    });
    
    // Criar loader direto no container ou no body
    const target = container || document.body;
    
    const loader = document.createElement('div');
    loader.id = 'teste-loader-simples';
    loader.style.cssText = `
        text-align: center;
        padding: 20px;
        background-color: #e3f2fd;
        border: 3px solid #2196f3;
        border-radius: 10px;
        margin: 10px;
        ${target === document.body ? 'position: fixed; top: 20px; right: 20px; z-index: 99999; width: 250px;' : 'margin-top: 10px;'}
        font-family: Arial, sans-serif;
    `;
    
    loader.innerHTML = `
        <div style="font-size: 30px; margin-bottom: 10px;">🔄</div>
        <div style="font-size: 16px; color: #1976d2; font-weight: bold;">TESTE FUNCIONANDO!</div>
        <div style="font-size: 12px; color: #666; margin-top: 5px;">Loader apareceu com sucesso</div>
    `;
    
    target.appendChild(loader);
    debug.log('✅ [SIMPLES] Loader criado!', target === document.body ? 'no canto da tela' : 'no container');
    
    // Piscar para chamar atenção
    let contador = 0;
    const piscar = setInterval(() => {
        loader.style.opacity = loader.style.opacity === '0.3' ? '1' : '0.3';
        contador++;
        if (contador > 10) {
            clearInterval(piscar);
            loader.style.opacity = '1';
        }
    }, 300);
    
    // Remover após 8 segundos
    setTimeout(() => {
        loader.remove();
        debug.log('🗑️ [SIMPLES] Loader removido');
    }, 8000);
    
    return 'Loader simples executado - deve estar piscando na tela!';
};

// TESTE COM EMOJI ANIMADO
window.testarEmojiLoader = function() {
    debug.log('😀 [EMOJI] Testando com emoji...');
    
    const loader = document.createElement('div');
    loader.style.cssText = `
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        padding: 30px;
        background-color: yellow;
        border: 3px solid red;
        border-radius: 15px;
        z-index: 99999;
        text-align: center;
        font-size: 20px;
    `;
    
    const emojis = ['🔄', '⏳', '⌛', '🔃', '🔁'];
    let index = 0;
    
    const atualizarEmoji = () => {
        loader.innerHTML = `
            <div style="font-size: 40px; margin-bottom: 10px;">${emojis[index]}</div>
            <div style="color: red; font-weight: bold;">TESTE EMOJI LOADER</div>
            <div style="font-size: 14px; color: #333;">Funcionando perfeitamente!</div>
        `;
        index = (index + 1) % emojis.length;
    };
    
    document.body.appendChild(loader);
    atualizarEmoji();
    
    const intervalo = setInterval(atualizarEmoji, 500);
    debug.log('😄 [EMOJI] Loader emoji criado no centro da tela!');
    
    setTimeout(() => {
        clearInterval(intervalo);
        loader.remove();
        debug.log('😊 [EMOJI] Loader emoji removido');
    }, 5000);
    
    return 'Loader emoji deve estar no centro da tela!';
};

debug.log('🔧 NOVAS FUNÇÕES DE TESTE ADICIONADAS:');
debug.log('  - testarLoaderSimples()');
debug.log('  - testarEmojiLoader()');
debug.log('  - testarSpinnerPercentuais()');
debug.log('🚀 Execute qualquer uma dessas funções no console!');

// FUNÇÃO ESPECÍFICA PARA TESTAR SPINNER NOS PERCENTAGE-BADGE
window.testarSpinnerPercentuais = function() {
    debug.log('🎯 [PERCENTUAIS] Testando spinner nos .percentage-badge');
    
    // Encontrar todos os elementos .percentage-badge
    const percentageBadges = document.querySelectorAll('.percentage-badge');
    debug.log('[PERCENTUAIS] Encontrados', percentageBadges.length, 'elementos .percentage-badge');
    
    if (percentageBadges.length === 0) {
        debug.error('❌ [PERCENTUAIS] Nenhum elemento .percentage-badge encontrado!');
        
        // Listar elementos similares para debug
        const similarElements = document.querySelectorAll('[class*="percent"], [class*="badge"], .composer-item');
        debug.log('[PERCENTUAIS] Elementos similares encontrados:', Array.from(similarElements).map(el => ({
            className: el.className,
            innerHTML: el.innerHTML.substring(0, 50) + '...'
        })));
        
        return 'Nenhum .percentage-badge encontrado';
    }
    
    // Salvar valores originais
    const valoresOriginais = Array.from(percentageBadges).map(badge => badge.innerHTML);
    debug.log('[PERCENTUAIS] Valores originais salvos:', valoresOriginais);
    
    // Aplicar spinner
    percentageBadges.forEach((badge, index) => {
        badge.innerHTML = '<i class="fas fa-redo-alt" style="font-size: 14px; color: white; animation: spin 1s linear infinite;"></i>';
        badge.style.display = 'inline-block';
        badge.style.minWidth = '40px';
        badge.style.textAlign = 'center';
        debug.log(`[PERCENTUAIS] Spinner aplicado ao badge ${index + 1}`);
    });
    
    // Adicionar CSS de animação
    if (!document.getElementById('spinner-animation')) {
        const style = document.createElement('style');
        style.id = 'spinner-animation';
        style.textContent = `
            @keyframes spin {
                0% { transform: rotate(0deg); }
                100% { transform: rotate(360deg); }
            }
        `;
        document.head.appendChild(style);
        debug.log('[PERCENTUAIS] CSS de animação adicionado');
    }
    
    debug.log('✅ [PERCENTUAIS] Spinners aplicados! Devem estar girando nos percentuais');
    
    // Restaurar após 4 segundos
    setTimeout(() => {
        percentageBadges.forEach((badge, index) => {
            badge.innerHTML = valoresOriginais[index];
            badge.style.minWidth = '';
        });
        debug.log('🔄 [PERCENTUAIS] Valores originais restaurados');
    }, 4000);
    
    return `Spinners aplicados em ${percentageBadges.length} elementos .percentage-badge`;
}; 
/**
 * DETECTOR DE DADOS ANTIGOS
 * Detecta automaticamente dados antigos no storage e oferece limpeza
 */

// Função para verificar se há dados antigos
function verificarDadosAntigos() {
    if (window.debug) {
        debug.log('🔍 [DETECTOR] Verificando dados antigos...');
    }
    
    const dadosAntigos = [];
    
    // Verificar localStorage
    const chavesLocalStorage = [
        'dadosUsuarioLiberacao',
        'pagamentoRealizado',
        'currentOrderId',
        'formIniciado',
        'assinaturaDigitalSelecionada',
        'assinaturaDigitalValidada',
        'cupomAplicado',
        'cupomInfo',
        'valorDesconto',
        'tipoPagamento',
        'contratoGerado',
        'contratoDownload',
        'sessaoAtiva'
    ];
    
    // Verificar sessionStorage
    const chavesSessionStorage = [
        'pagamentoRealizado',
        'currentOrderId',
        'formIniciado',
        'assinaturaDigitalSelecionada',
        'assinaturaDigitalValidada',
        'cupomAplicado',
        'cupomInfo',
        'valorDesconto',
        'tipoPagamento',
        'contratoGerado',
        'contratoDownload',
        'sessaoAtiva'
    ];
    
    // Verificar localStorage
    chavesLocalStorage.forEach(chave => {
        const valor = localStorage.getItem(chave);
        if (valor) {
            dadosAntigos.push({
                tipo: 'localStorage',
                chave: chave,
                valor: valor
            });
        }
    });
    
    // Verificar sessionStorage
    chavesSessionStorage.forEach(chave => {
        const valor = sessionStorage.getItem(chave);
        if (valor) {
            dadosAntigos.push({
                tipo: 'sessionStorage',
                chave: chave,
                valor: valor
            });
        }
    });
    
    return dadosAntigos;
}

// Função para mostrar alerta de dados antigos
function mostrarAlertaDadosAntigos(dadosAntigos) {
    if (dadosAntigos.length === 0) {
        return;
    }
    
    if (window.debug) {
        debug.log('⚠️ [DETECTOR] Dados antigos encontrados:', dadosAntigos);
    }
    
    const mensagem = `
        <div class="text-start">
            <p><strong>Dados antigos detectados!</strong></p>
            <p>Encontramos ${dadosAntigos.length} item(s) de dados salvos anteriormente que podem estar causando problemas:</p>
            <ul class="text-muted small">
                ${dadosAntigos.slice(0, 5).map(dado => 
                    `<li>${dado.tipo}: ${dado.chave}</li>`
                ).join('')}
                ${dadosAntigos.length > 5 ? `<li>... e mais ${dadosAntigos.length - 5} item(s)</li>` : ''}
            </ul>
            <p class="mb-0"><strong>Recomendação:</strong> Limpar os dados para garantir um funcionamento correto.</p>
        </div>
    `;
    
    // Usar SweetAlert se disponível
    if (typeof Swal !== 'undefined') {
        Swal.fire({
            title: 'Dados Antigos Detectados',
            html: mensagem,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Limpar Dados',
            cancelButtonText: 'Manter Dados',
            confirmButtonColor: '#dc3545',
            cancelButtonColor: '#6c757d',
            reverseButtons: true
        }).then((result) => {
            if (result.isConfirmed) {
                if (window.debug) {
                    debug.log('✅ [DETECTOR] Usuário escolheu limpar dados');
                }
                if (typeof limpezaCompleta === 'function') {
                    limpezaCompleta();
                } else {
                    // Fallback: limpeza básica
                    limparDadosBasicos();
                }
            } else {
                if (window.debug) {
                    debug.log('❌ [DETECTOR] Usuário escolheu manter dados');
                }
            }
        });
    } else {
        // Fallback para alerta nativo
        const confirmar = confirm(`Dados antigos detectados (${dadosAntigos.length} itens). Deseja limpar os dados?`);
        if (confirmar) {
            if (typeof limpezaCompleta === 'function') {
                limpezaCompleta();
            } else {
                limparDadosBasicos();
            }
        }
    }
}

// Função de limpeza básica (fallback)
function limparDadosBasicos() {
    if (window.debug) {
        debug.log('🧹 [FALLBACK] Executando limpeza básica...');
    }
    
    // Limpar localStorage
    const chavesLocalStorage = [
        'dadosUsuarioLiberacao',
        'pagamentoRealizado',
        'currentOrderId',
        'formIniciado',
        'assinaturaDigitalSelecionada',
        'assinaturaDigitalValidada',
        'cupomAplicado',
        'cupomInfo',
        'valorDesconto',
        'tipoPagamento',
        'contratoGerado',
        'contratoDownload',
        'sessaoAtiva'
    ];
    
    chavesLocalStorage.forEach(chave => {
        localStorage.removeItem(chave);
    });
    
    // Limpar sessionStorage
    const chavesSessionStorage = [
        'pagamentoRealizado',
        'currentOrderId',
        'formIniciado',
        'assinaturaDigitalSelecionada',
        'assinaturaDigitalValidada',
        'cupomAplicado',
        'cupomInfo',
        'valorDesconto',
        'tipoPagamento',
        'contratoGerado',
        'contratoDownload',
        'sessaoAtiva'
    ];
    
    chavesSessionStorage.forEach(chave => {
        sessionStorage.removeItem(chave);
    });
    
    if (window.debug) {
        debug.log('✅ [FALLBACK] Limpeza básica concluída');
    }
    
    // Recarregar página
    if (confirm('Dados limpos! Deseja recarregar a página?')) {
        window.location.reload(true);
    }
}

// Função principal do detector
function iniciarDetector() {
    if (window.debug) {
        debug.log('🔍 [DETECTOR] Iniciando detector de dados antigos...');
    }
    
    // Aguardar um pouco para outros scripts carregarem
    setTimeout(() => {
        const dadosAntigos = verificarDadosAntigos();
        
        if (dadosAntigos.length > 0) {
            if (window.debug) {
                debug.log(`⚠️ [DETECTOR] ${dadosAntigos.length} dados antigos encontrados`);
            }
            mostrarAlertaDadosAntigos(dadosAntigos);
        } else {
            if (window.debug) {
                debug.log('✅ [DETECTOR] Nenhum dado antigo encontrado');
            }
        }
    }, 2000); // Aguardar 2 segundos para garantir que tudo carregou
}

// Auto-inicialização
document.addEventListener('DOMContentLoaded', function() {
    if (window.debug) {
        debug.log('🔍 [DETECTOR] Script de detecção carregado');
    }
    
    // Iniciar detector após um delay
    setTimeout(iniciarDetector, 1000);
});

// Exportar funções para uso global
window.verificarDadosAntigos = verificarDadosAntigos;
window.mostrarAlertaDadosAntigos = mostrarAlertaDadosAntigos;
window.limparDadosBasicos = limparDadosBasicos;
window.iniciarDetector = iniciarDetector; 
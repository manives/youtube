// Fix para importação de cláusulas - Versão corrigida
debug.log('🔧 Carregando fix para cláusulas...');

// Variável para controle do modal de progresso das cláusulas
let modalProgressoClausulas = null;

// Função para criar e mostrar modal de progresso das cláusulas
function mostrarProgressoImportacaoClausulas(total) {
    const modalId = 'modal-progresso-clausulas';
    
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
                    <div class="modal-header bg-warning text-dark">
                        <h5 class="modal-title">
                            <i class="fas fa-file-contract me-2"></i>Importando Cláusulas
                        </h5>
                    </div>
                    <div class="modal-body">
                        <div class="text-center mb-3">
                            <div class="spinner-border text-warning" role="status">
                                <span class="visually-hidden">Carregando...</span>
                            </div>
                        </div>
                        <p class="text-center mb-3">
                            <strong>Aguarde...</strong><br>
                            As cláusulas estão sendo importadas sequencialmente
                        </p>
                        <div class="progress mb-3" style="height: 25px;">
                            <div id="barra-progresso-clausulas" class="progress-bar bg-warning progress-bar-striped progress-bar-animated" 
                                 role="progressbar" style="width: 0%" aria-valuenow="0" aria-valuemin="0" aria-valuemax="100">
                                <span id="texto-progresso-clausulas">0 / ${total}</span>
                            </div>
                        </div>
                        <div id="status-clausula-atual" class="alert alert-info text-center">
                            <i class="fas fa-clock me-2"></i>Preparando importação...
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    document.body.insertAdjacentHTML('beforeend', modalHTML);
    modalProgressoClausulas = document.getElementById(modalId);
    
    debug.log('📊 Modal de progresso criado para', total, 'cláusulas');
}

// Função para atualizar progresso das cláusulas
function atualizarProgressoImportacaoClausulas(atual, total, textoClausula = '') {
    const barra = document.getElementById('barra-progresso-clausulas');
    const texto = document.getElementById('texto-progresso-clausulas');
    const status = document.getElementById('status-clausula-atual');
    
    if (barra && texto && status) {
        const porcentagem = (atual / total) * 100;
        
        barra.style.width = porcentagem + '%';
        barra.setAttribute('aria-valuenow', porcentagem);
        texto.textContent = `${atual} / ${total}`;
        
        if (textoClausula) {
            const resumoClausula = textoClausula.length > 50 ? textoClausula.substring(0, 50) + '...' : textoClausula;
            status.innerHTML = `<i class="fas fa-plus-circle me-2"></i>Adicionando: <strong>${resumoClausula}</strong>`;
            status.className = 'alert alert-warning text-center';
        }
        
        debug.log(`📊 Progresso cláusulas atualizado: ${atual}/${total} (${porcentagem.toFixed(1)}%)`);
    }
}

// Função para finalizar progresso das cláusulas
function finalizarProgressoImportacaoClausulas(total) {
    const barra = document.getElementById('barra-progresso-clausulas');
    const texto = document.getElementById('texto-progresso-clausulas');
    const status = document.getElementById('status-clausula-atual');
    
    if (barra && texto && status) {
        barra.style.width = '100%';
        barra.className = 'progress-bar bg-success';
        texto.textContent = `${total} / ${total}`;
        status.innerHTML = `<i class="fas fa-check-circle me-2"></i><strong>Todas as cláusulas foram importadas com sucesso!</strong>`;
        status.className = 'alert alert-success text-center';
    }
    
    // Fechar modal após 2 segundos
    setTimeout(() => {
        if (modalProgressoClausulas) {
            modalProgressoClausulas.remove();
            modalProgressoClausulas = null;
        }
    }, 2000);
    
    debug.log('🎉 Importação de cláusulas finalizada com sucesso!');

    // ✅ Informar à página que terminou de importar cláusulas
    try {
        if (window) {
            window.importandoClausulas = false;
            // Se existir função de bloqueio, aplicar após término
            if (typeof window.bloquearFase8Clausulas === 'function') {
                setTimeout(() => window.bloquearFase8Clausulas({}), 300);
            }
        }
    } catch (e) {
        // noop
    }
}

function preencherClausulasFixed(clausulas) {
    debug.log('📋 [FIXED] Iniciando preenchimento de cláusulas:', clausulas);
    
    if (!clausulas || clausulas.length === 0) {
        debug.log('❌ [FIXED] Nenhuma cláusula para preencher');
        return;
    }
    
    // Limpar cláusulas existentes primeiro (exceto a padrão se existir)
    limparClausulasExistentes();
    
    // Mostrar modal de progresso se houver mais de 1 cláusula
    if (clausulas.length > 1) {
        mostrarProgressoImportacaoClausulas(clausulas.length);
    }
    
    // Adicionar cada cláusula sequencialmente
    clausulas.forEach((clausula, index) => {
        setTimeout(() => {
            adicionarClausulaSequencial(clausula, index + 1, clausulas.length);
        }, (index * 1000) + 500); // Intervalo de 1 segundo entre cada cláusula
    });
}

function limparClausulasExistentes() {
    debug.log('🧹 [FIXED] Limpando cláusulas existentes...');
    
    // Manter apenas a primeira cláusula (se for padrão) ou limpar tudo
    const clausulasExistentes = document.querySelectorAll('#clausulas_existentes .composer-item');
    
    // Remove todas as cláusulas (iremos recriar)
    clausulasExistentes.forEach(clausula => {
        clausula.remove();
    });
    
    debug.log(`✅ [FIXED] ${clausulasExistentes.length} cláusulas removidas`);
}

function adicionarClausulaSequencial(clausula, numero, total) {
    debug.log(`📝 [FIXED] Adicionando cláusula ${numero}/${total}: ${clausula.substring(0, 50)}...`);
    
    // Atualizar progresso se houver mais de 1 cláusula
    if (total > 1) {
        atualizarProgressoImportacaoClausulas(numero, total, clausula);
    }
    
    // Verificar se os elementos existem
    const campoClausula = document.getElementById('nova_clausula');
    const btnAdicionar = document.getElementById('btn-add-clausula');
    
    debug.log('🔍 [DEBUG] Elementos encontrados:', {
        campoClausula: !!campoClausula,
        btnAdicionar: !!btnAdicionar,
        btnId: btnAdicionar?.id
    });
    
    if (!campoClausula) {
        debug.log('❌ [FIXED] Campo nova_clausula não encontrado');
        return;
    }
    
    if (!btnAdicionar) {
        debug.log('❌ [FIXED] Botão btn-add-clausula não encontrado');
        return;
    }
    
    // Limpar e preencher o campo
    campoClausula.value = '';
    
    setTimeout(() => {
        campoClausula.value = clausula;
        
        debug.log(`📝 [FIXED] Campo preenchido com cláusula ${numero}`);
        
        // Aplicar efeito visual
        if (window.aplicarEfeitoVisual) {
            window.aplicarEfeitoVisual(campoClausula);
        }
        
        // Aguardar e clicar no botão
        setTimeout(() => {
            debug.log(`🔘 [FIXED] Clicando em adicionar para cláusula ${numero}`);
            const quantidadeAntes = document.querySelectorAll('#clausulas_existentes .composer-item').length;
            btnAdicionar.click();
            
            // Verificar se foi adicionada com sucesso; caso contrário, aplicar fallback de inserção manual
            setTimeout(() => {
                let totalClausulas = document.querySelectorAll('#clausulas_existentes .composer-item').length;
                debug.log(`📊 [FIXED] Cláusulas antes: ${quantidadeAntes} | agora: ${totalClausulas}`);

                if (totalClausulas === quantidadeAntes) {
                    debug.warn('⚠️ [FIXED] Clique não adicionou a cláusula. Aplicando fallback de inserção manual.');
                    const numClausulas = quantidadeAntes + 1;
                    const novoItem = `
          <div class="composer-item">
            <div class="flex-grow-1">
              <strong>Cláusula #${numClausulas}</strong>
              <div>
                <p>${clausula}</p>
              </div>
            </div>
            <button type="button" class="remove-btn">
              <i class="fas fa-trash-alt"></i>
            </button>
          </div>
        `;
                    const container = document.getElementById('clausulas_existentes');
                    if (container) {
                        container.insertAdjacentHTML('beforeend', novoItem);
                        // Reassociar handler de remoção e renumerar
                        setTimeout(() => {
                            const removeButtons = document.querySelectorAll('#clausulas_existentes .remove-btn');
                            removeButtons.forEach(btn => {
                                btn.onclick = function () {
                                    const item = this.closest('.composer-item');
                                    if (item) item.remove();
                                    // Renumerar
                                    document.querySelectorAll('#clausulas_existentes .composer-item strong').forEach((el, idx) => {
                                        el.textContent = `Cláusula #${idx + 1}`;
                                    });
                                };
                            });
                        }, 100);
                    }
                    totalClausulas = document.querySelectorAll('#clausulas_existentes .composer-item').length;
                    debug.log(`✅ [FIXED] Fallback inseriu cláusula. Total agora: ${totalClausulas}`);
                }

                // Se é a última cláusula e há progresso, finalizar
                if (numero === total && total > 1) {
                    finalizarProgressoImportacaoClausulas(total);
                }
            }, 600);
            
        }, 300);
    }, 200);
}

// Sobrescrever a função original no escopo global
function sobrescreverFuncaoClausulas() {
    if (window.preencherClausulas) {
        window.preencherClausulas = preencherClausulasFixed;
        debug.log('✅ [FIXED] Função preencherClausulas sobrescrita');
    } else {
        // Se a função original não existir ainda, criar
        window.preencherClausulas = preencherClausulasFixed;
        debug.log('✅ [FIXED] Função preencherClausulas criada');
    }
}

// Aguardar DOM estar pronto e então sobrescrever a função
document.addEventListener('DOMContentLoaded', function() {
    sobrescreverFuncaoClausulas();
    debug.log('🔧 [FIXED] Fix para cláusulas carregado com sucesso!');
});

// Export para uso direto
window.preencherClausulasFixed = preencherClausulasFixed;
window.limparClausulasExistentes = limparClausulasExistentes;
window.adicionarClausulaSequencial = adicionarClausulaSequencial; 
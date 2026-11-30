/**
 * SCRIPT PARA LIMPAR CACHE E STORAGE
 * Resolve o problema de persistência de dados antigos no formulário
 */

// Função para limpar todos os dados relacionados ao formulário
function limparDadosFormulario() {
    if (window.debug) {
        debug.log('🧹 [LIMPEZA] Iniciando limpeza de dados do formulário...');
    }
    
    // Lista de chaves do localStorage que devem ser removidas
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
    
    // Lista de chaves do sessionStorage que devem ser removidas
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
    
    // Limpar localStorage
    chavesLocalStorage.forEach(chave => {
        if (localStorage.getItem(chave)) {
            localStorage.removeItem(chave);
            if (window.debug) {
                debug.log(`🗑️ [LOCALSTORAGE] Removido: ${chave}`);
            }
        }
    });
    
    // Limpar sessionStorage
    chavesSessionStorage.forEach(chave => {
        if (sessionStorage.getItem(chave)) {
            sessionStorage.removeItem(chave);
            if (window.debug) {
                debug.log(`🗑️ [SESSIONSTORAGE] Removido: ${chave}`);
            }
        }
    });
    
    // Limpar variáveis globais
    if (typeof window !== 'undefined') {
        window.pagamentoRealizado = false;
        window.currentOrderId = null;
        window.cupomAplicadoInfo = null;
        window.valorFinalComDesconto = null;
        window.contratoGerado = false;
        window.contratoDownload = false;
        if (window.debug) {
            debug.log('🗑️ [WINDOW] Variáveis globais limpas');
        }
    }
    
    if (window.debug) {
        debug.log('✅ [LIMPEZA] Limpeza concluída com sucesso!');
    }
}

// Função para limpar campos do formulário
function limparCamposFormulario() {
    if (window.debug) {
        debug.log('🧹 [CAMPOS] Iniciando limpeza dos campos do formulário...');
    }
    
    const campos = [
        'nome_completo', 'nome_artistico', 'email', 'cpf', 'rg', 'org_expeditor',
        'telefone', 'whatsapp', 'cep', 'logradouro', 'bairro', 'cidade', 'estado',
        'numero', 'complemento', 'data_nascimento', 'nacionalidade', 'redes_sociais',
        'artista_nome_completo', 'artista_nome_artistico', 'artista_email', 'artista_cpf',
        'artista_telefone', 'artista_cep', 'artista_logradouro', 'artista_bairro',
        'artista_cidade', 'artista_estado', 'artista_numero', 'artista_complemento',
        'artista_data_nascimento', 'titulo_musica', 'letra_musica'
    ];
    
    let camposLimpos = 0;
    
    campos.forEach(campo => {
        const elemento = document.getElementById(campo);
        if (elemento) {
            elemento.value = '';
            elemento.classList.remove('is-valid', 'is-invalid', 'field-success');
            elemento.style.backgroundColor = '';
            elemento.style.border = '';
            camposLimpos++;
        }
    });
    
    if (window.debug) {
        debug.log(`✅ [CAMPOS] ${camposLimpos} campos limpos`);
    }
}

// Função para limpar mensagens de sucesso/erro
function limparMensagens() {
    if (window.debug) {
        debug.log('🧹 [MENSAGENS] Limpando mensagens...');
    }
    
    // Remover mensagens de sucesso
    const mensagensSucesso = document.querySelectorAll('.pagamento-sucesso-mensagem, .alert-success, .alert-info');
    mensagensSucesso.forEach(msg => msg.remove());
    
    // Remover mensagens de erro
    const mensagensErro = document.querySelectorAll('.alert-danger, .alert-warning');
    mensagensErro.forEach(msg => msg.remove());
    
    // Remover feedback de validação
    const feedbacks = document.querySelectorAll('.invalid-feedback, .valid-feedback');
    feedbacks.forEach(feedback => {
        feedback.style.display = 'none';
    });
    
    if (window.debug) {
        debug.log('✅ [MENSAGENS] Mensagens limpas');
    }
}

// Função principal para limpeza completa
function limpezaCompleta() {
    if (window.debug) {
        debug.log('🚀 [LIMPEZA COMPLETA] Iniciando limpeza completa do sistema...');
    }
    
    // 1. Limpar dados do storage
    limparDadosFormulario();
    
    // 2. Limpar campos do formulário
    limparCamposFormulario();
    
    // 3. Limpar mensagens
    limparMensagens();
    
    // 4. Forçar recarregamento da página se necessário
    if (confirm('Deseja recarregar a página para garantir que todos os dados antigos sejam removidos?')) {
        window.location.reload(true);
    }
    
    if (window.debug) {
        debug.log('✅ [LIMPEZA COMPLETA] Limpeza concluída!');
    }
}

// Função para verificar dados existentes
function verificarDadosExistentes() {
    if (window.debug) {
        debug.log('🔍 [VERIFICAÇÃO] Verificando dados existentes...');
    }
    
    const dadosLocalStorage = {};
    const dadosSessionStorage = {};
    
    // Verificar localStorage
    for (let i = 0; i < localStorage.length; i++) {
        const chave = localStorage.key(i);
        if (chave) {
            dadosLocalStorage[chave] = localStorage.getItem(chave);
        }
    }
    
    // Verificar sessionStorage
    for (let i = 0; i < sessionStorage.length; i++) {
        const chave = sessionStorage.key(i);
        if (chave) {
            dadosSessionStorage[chave] = sessionStorage.getItem(chave);
        }
    }
    
    if (window.debug) {
        debug.log('📊 [LOCALSTORAGE] Dados encontrados:', dadosLocalStorage);
    }
    if (window.debug) {
        debug.log('📊 [SESSIONSTORAGE] Dados encontrados:', dadosSessionStorage);
    }
    
    return {
        localStorage: dadosLocalStorage,
        sessionStorage: dadosSessionStorage
    };
}

// Auto-inicialização quando a página carrega
document.addEventListener('DOMContentLoaded', function() {
    if (window.debug) {
        debug.log('🔧 [LIMPEZA] Script de limpeza carregado');
    }
    
    // Adicionar botão de limpeza ao console (apenas em desenvolvimento)
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
        window.limparCacheStorage = limpezaCompleta;
        window.verificarDadosStorage = verificarDadosExistentes;
        if (window.debug) {
            debug.log('🔧 [DEV] Funções disponíveis: limparCacheStorage(), verificarDadosStorage()');
        }
    }
});

// Exportar funções para uso global
window.limparDadosFormulario = limparDadosFormulario;
window.limparCamposFormulario = limparCamposFormulario;
window.limparMensagens = limparMensagens;
window.limpezaCompleta = limpezaCompleta;
window.verificarDadosExistentes = verificarDadosExistentes; 
// Teste direto do loader - versão simples
debug.log('🧪 Loader teste direto carregado');

// Função super simples para teste
function testarLoaderAgora() {
    if (window.debug) {
        debug.log('🔧 Testando loader AGORA...');
    // Encontrar onde colocar o loader
    const container = document.getElementById('percentual-container');
    const step7 = document.getElementById('step7');
    
    if (window.debug) {
        debug.log('Elementos encontrados:', {
    }
        container: !!container,
        step7: !!step7,
        step7Display: step7?.style.display
    );
    
    if (!container) {
        if (window.debug) {
            debug.error('❌ Container não encontrado - tentando criar no body');
        }
        criarLoaderNoBody();
        return;
    // Criar loader simples
    const loader = document.createElement('div');
    loader.style.cssText = `
        text-align: center;
        padding: 20px;
        background-color: #f8f9fa;
        border-radius: 8px;
        border: 2px solid #007bff;
        margin-top: 10px;
        position: relative;
        z-index: 9999;
    `;
    
    loader.innerHTML = `
        <div style="font-size: 24px; color: #007bff; margin-bottom: 10px;">🔄</div>
        <div style="font-size: 14px; color: #333; font-weight: bold;">TESTE DO LOADER</div>
        <div style="font-size: 12px; color: #666; margin-top: 5px;">Loader funcionando!</div>
    `;
    
    container.appendChild(loader);
    if (window.debug) {
        debug.log('✅ Loader simples criado no container');
    // Remover após 5 segundos
    setTimeout(() => {
        loader.remove();
        if (window.debug) {
            debug.log('🗑️ Loader removido');
        }
    , 5000);
}

// Função para criar no body se container não existir
function criarLoaderNoBody() {
    const loader = document.createElement('div');
    loader.style.cssText = `
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        padding: 30px;
        background-color: #f8f9fa;
        border-radius: 8px;
        border: 2px solid #007bff;
        z-index: 99999;
        box-shadow: 0 4px 20px rgba(0,0,0,0.3);
    `;
    
    loader.innerHTML = `
        <div style="font-size: 30px; color: #007bff; margin-bottom: 15px; text-align: center;">🔄</div>
        <div style="font-size: 16px; color: #333; font-weight: bold; text-align: center;">TESTE DO LOADER</div>
        <div style="font-size: 12px; color: #666; margin-top: 5px; text-align: center;">Criado no centro da tela</div>
    `;
    
    document.body.appendChild(loader);
    if (window.debug) {
        debug.log('✅ Loader criado no centro da tela');
    setTimeout(() => {
        loader.remove();
        if (window.debug) {
            debug.log('🗑️ Loader removido');
        }
    , 5000);
}

// Função com FontAwesome
function testarComFontAwesome() {
    if (window.debug) {
        debug.log('🔧 Testando com FontAwesome...');
    const container = document.getElementById('percentual-container') || document.body;
    
    const loader = document.createElement('div');
    loader.style.cssText = `
        text-align: center;
        padding: 20px;
        background-color: #f8f9fa;
        border-radius: 8px;
        border: 2px solid #007bff;
        margin: 10px;
        ${container === document.body ? 'position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%); z-index: 99999;' : ''}
    `;
    
    loader.innerHTML = `
        <i class="fas fa-redo-alt" style="font-size: 24px; color: #007bff; animation: spin 1s linear infinite;"></i>
        <div style="font-size: 14px; color: #333; font-weight: bold; margin-top: 10px;">FontAwesome Loader</div>
        <style>
            @keyframes spin {
                0% { transform: rotate(0deg); }
                100% { transform: rotate(360deg); }
            }
        </style>
    `;
    
    container.appendChild(loader);
    if (window.debug) {
        debug.log('✅ Loader FontAwesome criado');
    setTimeout(() => {
        loader.remove();
        if (window.debug) {
            debug.log('🗑️ Loader FontAwesome removido');
        }
    , 3000);
}

// Disponibilizar funções globalmente
window.testarLoaderAgora = testarLoaderAgora;
window.testarComFontAwesome = testarComFontAwesome;

debug.log('🧪 Funções de teste disponíveis:');
debug.log('  - testarLoaderAgora()');
debug.log('  - testarComFontAwesome()');

// Auto-teste se estiver na fase 7
setTimeout(() => {
    const step7 = document.getElementById('step7');
    if (step7 && step7.style.display !== 'none') {
        if (window.debug) {
            debug.log('🎯 Detectado na fase 7 - executando auto-teste em 2 segundos');
        setTimeout(() => {
            testarLoaderAgora();
        }, 2000);
    }
}, 1000); 
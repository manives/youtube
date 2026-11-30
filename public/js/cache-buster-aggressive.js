/**
 * Cache Buster Ultra-Agressivo para Produção
 * compositor.top - Sistema de Contratos de Liberação
 * 
 * Esta versão força limpeza total de cache SEMPRE
 */

(function() {
    'use strict';
    
    console.log('🚨 [CACHE-BUSTER-AGGRESSIVE] Inicializando limpeza TOTAL...');
    
    // Função para limpeza TOTAL de cache
    function forceTotalCacheClear() {
        console.log('💥 [CACHE-BUSTER-AGGRESSIVE] LIMPEZA TOTAL INICIADA...');
        
        // 1. LIMPAR STORAGE COMPLETAMENTE
        try {
            localStorage.clear();
            sessionStorage.clear();
            console.log('✅ [CACHE-BUSTER-AGGRESSIVE] Storage limpo completamente');
        } catch (error) {
            console.warn('⚠️ [CACHE-BUSTER-AGGRESSIVE] Erro ao limpar storage:', error);
        }
        
        // 2. FORÇAR RELOAD DE TODOS OS SCRIPTS
        const scripts = document.querySelectorAll('script[src*=".js"]');
        let scriptsReloaded = 0;
        
        scripts.forEach(script => {
            if (script.src && !script.src.includes('cdn') && !script.src.includes('pagseguro')) {
                try {
                    const originalSrc = script.src;
                    const separator = originalSrc.includes('?') ? '&' : '?';
                    const newSrc = originalSrc + separator + 'cb=' + Date.now() + '&force=' + Math.random();
                    
                    console.log(`🔄 [CACHE-BUSTER-AGGRESSIVE] Recarregando: ${script.src.split('/').pop()}`);
                    
                    // Criar novo script
                    const newScript = document.createElement('script');
                    newScript.src = newSrc;
                    newScript.type = 'text/javascript';
                    
                    // Copiar atributos
                    if (script.defer) newScript.defer = true;
                    if (script.async) newScript.async = true;
                    
                    // Substituir
                    script.parentNode.replaceChild(newScript, script);
                    scriptsReloaded++;
                    
                } catch (error) {
                    console.warn(`⚠️ [CACHE-BUSTER-AGGRESSIVE] Erro ao recarregar script:`, error);
                }
            }
        });
        
        // 3. FORÇAR RELOAD DE CSS
        const links = document.querySelectorAll('link[rel="stylesheet"]');
        let cssReloaded = 0;
        
        links.forEach(link => {
            if (link.href && !link.href.includes('cdn') && !link.href.includes('fonts.googleapis')) {
                try {
                    const originalHref = link.href;
                    const separator = originalHref.includes('?') ? '&' : '?';
                    const newHref = originalHref + separator + 'cb=' + Date.now() + '&force=' + Math.random();
                    
                    console.log(`🔄 [CACHE-BUSTER-AGGRESSIVE] Recarregando CSS: ${link.href.split('/').pop()}`);
                    
                    // Criar novo link
                    const newLink = document.createElement('link');
                    newLink.rel = 'stylesheet';
                    newLink.href = newHref;
                    
                    // Substituir
                    link.parentNode.replaceChild(newLink, link);
                    cssReloaded++;
                    
                } catch (error) {
                    console.warn(`⚠️ [CACHE-BUSTER-AGGRESSIVE] Erro ao recarregar CSS:`, error);
                }
            }
        });
        
        console.log(`💥 [CACHE-BUSTER-AGGRESSIVE] LIMPEZA TOTAL: ${scriptsReloaded} scripts, ${cssReloaded} CSS`);
        
        // 4. MOSTRAR NOTIFICAÇÃO
        showAggressiveNotification(scriptsReloaded + cssReloaded);
        
        // 5. FORÇAR RELOAD DA PÁGINA APÓS 2 SEGUNDOS
        setTimeout(() => {
            console.log('🔄 [CACHE-BUSTER-AGGRESSIVE] Forçando reload da página...');
            window.location.reload(true);
        }, 2000);
    }
    
    // Função para mostrar notificação agressiva
    function showAggressiveNotification(totalReloaded) {
        const notification = document.createElement('div');
        notification.innerHTML = `
            <div style="
                position: fixed;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%);
                background: #dc3545;
                color: white;
                padding: 30px;
                border-radius: 15px;
                box-shadow: 0 8px 32px rgba(0,0,0,0.5);
                z-index: 10000;
                font-family: Arial, sans-serif;
                font-size: 16px;
                text-align: center;
                max-width: 400px;
                border: 3px solid #c82333;
            ">
                <div style="font-size: 48px; margin-bottom: 20px;">💥</div>
                <div style="margin-bottom: 15px;">
                    <strong>CACHE LIMPO TOTALMENTE!</strong>
                </div>
                <div style="margin-bottom: 20px;">
                    ${totalReloaded} recursos recarregados
                </div>
                <div style="font-size: 14px; opacity: 0.8;">
                    Página será recarregada em 2 segundos...
                </div>
            </div>
        `;
        
        document.body.appendChild(notification);
        
        // Remover após 2 segundos
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 2000);
    }
    
    // Função para adicionar botão de emergência
    function addEmergencyButton() {
        if (document.getElementById('emergency-cache-btn')) return;
        
        const button = document.createElement('button');
        button.id = 'emergency-cache-btn';
        button.innerHTML = '💥 LIMPEZA TOTAL';
        button.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            z-index: 9999;
            font-size: 14px;
            padding: 12px 20px;
            border-radius: 25px;
            box-shadow: 0 4px 15px rgba(220, 53, 69, 0.4);
            background: #dc3545;
            color: white;
            border: none;
            cursor: pointer;
            font-weight: bold;
            text-transform: uppercase;
        `;
        
        button.addEventListener('click', function() {
            if (confirm('🚨 ATENÇÃO: Isso irá limpar TODO o cache e recarregar a página. Continuar?')) {
                forceTotalCacheClear();
            }
        });
        
        document.body.appendChild(button);
        console.log('✅ [CACHE-BUSTER-AGGRESSIVE] Botão de emergência adicionado');
    }
    
    // Função principal
    function initAggressiveCacheBuster() {
        console.log('🚨 [CACHE-BUSTER-AGGRESSIVE] Sistema agressivo inicializado');
        
        // SEMPRE limpar cache em produção
        console.log('💥 [CACHE-BUSTER-AGGRESSIVE] Executando limpeza automática...');
        forceTotalCacheClear();
        
        // Adicionar botão de emergência
        addEmergencyButton();
    }
    
    // Inicialização IMEDIATA
    initAggressiveCacheBuster();
    
    // Expor funções globalmente
    window.AggressiveCacheBuster = {
        forceTotalClear: forceTotalCacheClear,
        emergency: forceTotalCacheClear
    };
    
    // Função de emergência global
    window.emergencyCacheClearTotal = forceTotalCacheClear;
    
})();

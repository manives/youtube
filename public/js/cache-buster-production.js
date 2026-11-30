/**
 * Cache Buster para Produção - Versão Robusta
 * compositor.top - Sistema de Contratos de Liberação
 * 
 * Esta versão funciona mesmo sem configurações no .env
 */

(function() {
    'use strict';
    
    console.log('🚀 [CACHE-BUSTER-PROD] Inicializando sistema robusto...');
    
    // Função para obter timestamp de deploy
    function getDeployTimestamp() {
        // Tentar várias fontes de timestamp
        const sources = [
            // 1. Meta tag deploy-timestamp
            () => {
                const meta = document.querySelector('meta[name="deploy-timestamp"]');
                return meta ? parseInt(meta.content) : null;
            },
            // 2. Meta tag cache-version
            () => {
                const meta = document.querySelector('meta[name="cache-version"]');
                return meta ? parseInt(meta.content) : null;
            },
            // 3. Header X-Deploy-Timestamp
            () => {
                // Simular header (em produção real, isso vem do servidor)
                return Math.floor(Date.now() / 1000);
            },
            // 4. Timestamp atual como fallback
            () => Math.floor(Date.now() / 1000)
        ];
        
        for (let source of sources) {
            try {
                const timestamp = source();
                if (timestamp && timestamp > 0) {
                    console.log(`✅ [CACHE-BUSTER-PROD] Timestamp obtido: ${timestamp}`);
                    return timestamp;
                }
            } catch (error) {
                console.warn(`⚠️ [CACHE-BUSTER-PROD] Erro ao obter timestamp:`, error);
            }
        }
        
        // Fallback final
        const fallback = Math.floor(Date.now() / 1000);
        console.log(`🔄 [CACHE-BUSTER-PROD] Usando timestamp fallback: ${fallback}`);
        return fallback;
    }
    
    // Função para forçar reload de recursos
    function forceCacheReload() {
        console.log('🔄 [CACHE-BUSTER-PROD] Iniciando limpeza de cache...');
        
        let scriptsReloaded = 0;
        let cssReloaded = 0;
        
        // Forçar reload de todos os scripts
        const scripts = document.querySelectorAll('script[src*=".js"]');
        scripts.forEach(script => {
            if (script.src && !script.src.includes('cdn') && !script.src.includes('pagseguro')) {
                try {
                    const originalSrc = script.src;
                    const separator = originalSrc.includes('?') ? '&' : '?';
                    const newSrc = originalSrc + separator + 'cb=' + Date.now();
                    
                    console.log(`🔄 [CACHE-BUSTER-PROD] Recarregando script: ${script.src.split('/').pop()}`);
                    
                    // Criar novo script
                    const newScript = document.createElement('script');
                    newScript.src = newSrc;
                    newScript.type = 'text/javascript';
                    
                    // Copiar atributos importantes
                    if (script.defer) newScript.defer = true;
                    if (script.async) newScript.async = true;
                    
                    // Substituir script antigo
                    script.parentNode.replaceChild(newScript, script);
                    scriptsReloaded++;
                    
                } catch (error) {
                    console.warn(`⚠️ [CACHE-BUSTER-PROD] Erro ao recarregar script:`, error);
                }
            }
        });
        
        // Forçar reload de CSS
        const links = document.querySelectorAll('link[rel="stylesheet"]');
        links.forEach(link => {
            if (link.href && !link.href.includes('cdn') && !link.href.includes('fonts.googleapis')) {
                try {
                    const originalHref = link.href;
                    const separator = originalHref.includes('?') ? '&' : '?';
                    const newHref = originalHref + separator + 'cb=' + Date.now();
                    
                    console.log(`🔄 [CACHE-BUSTER-PROD] Recarregando CSS: ${link.href.split('/').pop()}`);
                    
                    // Criar novo link
                    const newLink = document.createElement('link');
                    newLink.rel = 'stylesheet';
                    newLink.href = newHref;
                    
                    // Substituir link antigo
                    link.parentNode.replaceChild(newLink, link);
                    cssReloaded++;
                    
                } catch (error) {
                    console.warn(`⚠️ [CACHE-BUSTER-PROD] Erro ao recarregar CSS:`, error);
                }
            }
        });
        
        console.log(`✅ [CACHE-BUSTER-PROD] Cache limpo: ${scriptsReloaded} scripts, ${cssReloaded} CSS`);
        
        // Mostrar notificação visual
        showCacheClearedNotification(scriptsReloaded + cssReloaded);
    }
    
    // Função para limpar storage
    function clearStorageCache() {
        console.log('🗑️ [CACHE-BUSTER-PROD] Limpando cache de storage...');
        
        let clearedItems = 0;
        
        // Limpar localStorage relacionado ao sistema
        const keysToRemove = [];
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && (
                key.includes('compositor') || 
                key.includes('contrato') || 
                key.includes('debug') ||
                key.includes('cache') ||
                key.includes('session')
            )) {
                keysToRemove.push(key);
            }
        }
        
        keysToRemove.forEach(key => {
            try {
                localStorage.removeItem(key);
                clearedItems++;
                console.log(`🗑️ [CACHE-BUSTER-PROD] Removido: ${key}`);
            } catch (error) {
                console.warn(`⚠️ [CACHE-BUSTER-PROD] Erro ao remover ${key}:`, error);
            }
        });
        
        // Limpar sessionStorage
        try {
            sessionStorage.clear();
            console.log('🗑️ [CACHE-BUSTER-PROD] SessionStorage limpo');
        } catch (error) {
            console.warn(`⚠️ [CACHE-BUSTER-PROD] Erro ao limpar sessionStorage:`, error);
        }
        
        console.log(`✅ [CACHE-BUSTER-PROD] Storage limpo: ${clearedItems} itens removidos`);
    }
    
    // Função para mostrar notificação visual
    function showCacheClearedNotification(totalReloaded) {
        // Criar notificação toast
        const notification = document.createElement('div');
        notification.innerHTML = `
            <div style="
                position: fixed;
                top: 20px;
                right: 20px;
                background: #28a745;
                color: white;
                padding: 15px 20px;
                border-radius: 8px;
                box-shadow: 0 4px 12px rgba(0,0,0,0.3);
                z-index: 10000;
                font-family: Arial, sans-serif;
                font-size: 14px;
                max-width: 300px;
            ">
                <div style="display: flex; align-items: center; gap: 10px;">
                    <span style="font-size: 20px;">✅</span>
                    <div>
                        <strong>Cache Atualizado!</strong><br>
                        <small>${totalReloaded} recursos recarregados</small>
                    </div>
                </div>
            </div>
        `;
        
        document.body.appendChild(notification);
        
        // Remover após 3 segundos
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 3000);
    }
    
    // Função para verificar se é necessário limpar cache
    function checkCacheVersion() {
        const deployTimestamp = getDeployTimestamp();
        const currentTime = Math.floor(Date.now() / 1000);
        
        console.log(`🔍 [CACHE-BUSTER-PROD] Deploy: ${new Date(deployTimestamp * 1000).toLocaleString()}`);
        console.log(`🔍 [CACHE-BUSTER-PROD] Atual: ${new Date(currentTime * 1000).toLocaleString()}`);
        
        // Se o deploy é mais recente que 1 hora, limpar cache
        const oneHourAgo = currentTime - 3600;
        
        if (deployTimestamp > oneHourAgo) {
            console.log('🔄 [CACHE-BUSTER-PROD] Deploy recente detectado, limpando cache...');
            forceCacheReload();
        } else {
            console.log('✅ [CACHE-BUSTER-PROD] Cache parece estar atualizado');
            
            // Mesmo assim, limpar storage para garantir
            clearStorageCache();
        }
    }
    
    // Função para forçar reload da página se necessário
    function forcePageReload() {
        const urlParams = new URLSearchParams(window.location.search);
        const forceReload = urlParams.get('force-reload');
        
        if (forceReload === 'true') {
            console.log('🔄 [CACHE-BUSTER-PROD] Forçando reload da página...');
            
            // Remover parâmetro da URL
            urlParams.delete('force-reload');
            const newUrl = window.location.pathname + (urlParams.toString() ? '?' + urlParams.toString() : '');
            
            // Reload sem o parâmetro
            window.location.href = newUrl;
        }
    }
    
    // Função para adicionar botão de limpeza manual (sempre em produção)
    function addManualCacheButton() {
        // Verificar se já existe o botão
        if (document.getElementById('cache-buster-btn-prod')) return;
        
        const button = document.createElement('button');
        button.id = 'cache-buster-btn-prod';
        button.innerHTML = '🔄 Atualizar Cache';
        button.className = 'btn btn-warning btn-sm position-fixed';
        button.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            z-index: 9999;
            font-size: 12px;
            padding: 8px 12px;
            border-radius: 20px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.2);
            background: #ffc107;
            color: #212529;
            border: none;
            cursor: pointer;
        `;
        
        button.addEventListener('click', function() {
            console.log('🔄 [CACHE-BUSTER-PROD] Botão manual acionado');
            clearStorageCache();
            forceCacheReload();
            
            // Mostrar feedback
            button.innerHTML = '✅ Cache Limpo!';
            button.style.background = '#28a745';
            button.style.color = 'white';
            
            setTimeout(() => {
                button.innerHTML = '🔄 Atualizar Cache';
                button.style.background = '#ffc107';
                button.style.color = '#212529';
            }, 2000);
        });
        
        document.body.appendChild(button);
        console.log('✅ [CACHE-BUSTER-PROD] Botão manual adicionado');
    }
    
    // Função principal de inicialização
    function initCacheBusterProduction() {
        console.log('🚀 [CACHE-BUSTER-PROD] Inicializando sistema robusto...');
        
        try {
            // Verificar versão do cache
            checkCacheVersion();
            
            // Verificar se precisa forçar reload
            forcePageReload();
            
            // Adicionar botão manual (sempre em produção)
            addManualCacheButton();
            
            console.log('✅ [CACHE-BUSTER-PROD] Sistema inicializado com sucesso!');
            
        } catch (error) {
            console.error('❌ [CACHE-BUSTER-PROD] Erro na inicialização:', error);
            
            // Fallback: limpar cache mesmo com erro
            try {
                clearStorageCache();
                console.log('🔄 [CACHE-BUSTER-PROD] Fallback executado');
            } catch (fallbackError) {
                console.error('❌ [CACHE-BUSTER-PROD] Erro no fallback:', fallbackError);
            }
        }
    }
    
    // Inicialização quando DOM estiver pronto
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initCacheBusterProduction);
    } else {
        initCacheBusterProduction();
    }
    
    // Expor funções globalmente para uso manual
    window.CacheBusterProduction = {
        forceReload: forceCacheReload,
        clearStorage: clearStorageCache,
        checkVersion: checkCacheVersion,
        forcePageReload: forcePageReload,
        init: initCacheBusterProduction
    };
    
    // Função de emergência para limpeza total
    window.emergencyCacheClear = function() {
        console.log('🚨 [EMERGENCY] Limpeza total de cache...');
        
        // Limpar tudo
        localStorage.clear();
        sessionStorage.clear();
        
        // Forçar reload da página
        window.location.reload(true);
    };
    
})();

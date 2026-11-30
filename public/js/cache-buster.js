/**
 * Cache Buster - Força atualização de cache em produção
 * compositor.top - Sistema de Contratos de Liberação
 */

(function() {
    'use strict';
    
    // Função para forçar reload de recursos
    function forceCacheReload() {
        console.log('🔄 [CACHE-BUSTER] Iniciando limpeza de cache...');
        
        // Forçar reload de todos os scripts
        const scripts = document.querySelectorAll('script[src*=".js"]');
        scripts.forEach(script => {
            if (script.src && !script.src.includes('cdn')) {
                const originalSrc = script.src;
                const newSrc = originalSrc.includes('?') 
                    ? originalSrc + '&cb=' + Date.now()
                    : originalSrc + '?cb=' + Date.now();
                
                console.log(`🔄 [CACHE-BUSTER] Recarregando: ${script.src.split('/').pop()}`);
                
                // Criar novo script
                const newScript = document.createElement('script');
                newScript.src = newSrc;
                newScript.type = 'text/javascript';
                
                // Copiar atributos importantes
                if (script.defer) newScript.defer = true;
                if (script.async) newScript.async = true;
                
                // Substituir script antigo
                script.parentNode.replaceChild(newScript, script);
            }
        });
        
        // Forçar reload de CSS
        const links = document.querySelectorAll('link[rel="stylesheet"]');
        links.forEach(link => {
            if (link.href && !link.href.includes('cdn')) {
                const originalHref = link.href;
                const newHref = originalHref.includes('?') 
                    ? originalHref + '&cb=' + Date.now()
                    : originalHref + '?cb=' + Date.now();
                
                console.log(`🔄 [CACHE-BUSTER] Recarregando CSS: ${link.href.split('/').pop()}`);
                
                // Criar novo link
                const newLink = document.createElement('link');
                newLink.rel = 'stylesheet';
                newLink.href = newHref;
                
                // Substituir link antigo
                link.parentNode.replaceChild(newLink, link);
            }
        });
        
        console.log('✅ [CACHE-BUSTER] Cache limpo com sucesso!');
    }
    
    // Função para verificar se é necessário limpar cache
    function checkCacheVersion() {
        const deployTimestamp = document.querySelector('meta[name="deploy-timestamp"]');
        const cacheVersion = document.querySelector('meta[name="cache-version"]');
        
        if (deployTimestamp && cacheVersion) {
            const deployTime = parseInt(deployTimestamp.content);
            const cacheTime = parseInt(cacheVersion.content);
            
            console.log(`🔍 [CACHE-BUSTER] Deploy: ${new Date(deployTime * 1000).toLocaleString()}`);
            console.log(`🔍 [CACHE-BUSTER] Cache: ${new Date(cacheTime * 1000).toLocaleString()}`);
            
            // Se o deploy é mais recente que o cache, limpar
            if (deployTime > cacheTime) {
                console.log('🔄 [CACHE-BUSTER] Deploy mais recente detectado, limpando cache...');
                forceCacheReload();
            } else {
                console.log('✅ [CACHE-BUSTER] Cache está atualizado');
            }
        } else {
            console.log('⚠️ [CACHE-BUSTER] Meta tags não encontradas, limpando cache por segurança...');
            forceCacheReload();
        }
    }
    
    // Função para limpar cache de localStorage e sessionStorage
    function clearStorageCache() {
        console.log('🗑️ [CACHE-BUSTER] Limpando cache de storage...');
        
        // Limpar localStorage relacionado ao sistema
        const keysToRemove = [];
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && (key.includes('compositor') || key.includes('contrato') || key.includes('debug'))) {
                keysToRemove.push(key);
            }
        }
        
        keysToRemove.forEach(key => {
            localStorage.removeItem(key);
            console.log(`🗑️ [CACHE-BUSTER] Removido: ${key}`);
        });
        
        // Limpar sessionStorage
        sessionStorage.clear();
        console.log('🗑️ [CACHE-BUSTER] SessionStorage limpo');
    }
    
    // Função para forçar reload da página se necessário
    function forcePageReload() {
        const urlParams = new URLSearchParams(window.location.search);
        const forceReload = urlParams.get('force-reload');
        
        if (forceReload === 'true') {
            console.log('🔄 [CACHE-BUSTER] Forçando reload da página...');
            
            // Remover parâmetro da URL
            urlParams.delete('force-reload');
            const newUrl = window.location.pathname + (urlParams.toString() ? '?' + urlParams.toString() : '');
            
            // Reload sem o parâmetro
            window.location.href = newUrl;
        }
    }
    
    // Função para adicionar botão de limpeza manual
    function addManualCacheButton() {
        // Verificar se já existe o botão
        if (document.getElementById('cache-buster-btn')) return;
        
        const button = document.createElement('button');
        button.id = 'cache-buster-btn';
        button.innerHTML = '🔄 Limpar Cache';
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
        `;
        
        button.addEventListener('click', function() {
            console.log('🔄 [CACHE-BUSTER] Botão manual acionado');
            clearStorageCache();
            forceCacheReload();
            
            // Mostrar feedback
            button.innerHTML = '✅ Cache Limpo!';
            button.className = 'btn btn-success btn-sm position-fixed';
            
            setTimeout(() => {
                button.innerHTML = '🔄 Limpar Cache';
                button.className = 'btn btn-warning btn-sm position-fixed';
            }, 2000);
        });
        
        document.body.appendChild(button);
        console.log('✅ [CACHE-BUSTER] Botão manual adicionado');
    }
    
    // Inicialização quando DOM estiver pronto
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initCacheBuster);
    } else {
        initCacheBuster();
    }
    
    function initCacheBuster() {
        console.log('🚀 [CACHE-BUSTER] Inicializando sistema de cache busting...');
        
        // Verificar versão do cache
        checkCacheVersion();
        
        // Limpar storage se necessário
        clearStorageCache();
        
        // Verificar se precisa forçar reload
        forcePageReload();
        
        // Adicionar botão manual (apenas em desenvolvimento)
        if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
            addManualCacheButton();
        }
        
        console.log('✅ [CACHE-BUSTER] Sistema inicializado com sucesso!');
    }
    
    // Expor funções globalmente para uso manual
    window.CacheBuster = {
        forceReload: forceCacheReload,
        clearStorage: clearStorageCache,
        checkVersion: checkCacheVersion,
        forcePageReload: forcePageReload
    };
    
})();

// debug.js - SISTEMA COMPLETO E ÚNICO
(function (w) {
  // Se debug já existe e é funcional, não recria
  if (w.debug && typeof w.debug.log === "function") return;

  // Log inicial apenas se debug estiver habilitado
  const fromAttr = (function(){
    try { 
      return (document.currentScript && document.currentScript.dataset.debug === "true"); 
    } catch(_) { 
      return false; 
    }
  })();
  
  const fromLS = (function(){
    try { 
      return (w.localStorage && localStorage.getItem("DEBUG") === "1"); 
    } catch(_) { 
      return false; 
    }
  })();

  const debugEnabled = fromAttr || fromLS;
  
  if (debugEnabled) {
    console.log('🔧 [DEBUG] Inicializando sistema de debug...');
  }

  const core = function() {
    if (!core.enabled) return;
    try { 
      (w.console && console.log) ? console.log.apply(console, arguments) : void 0; 
    } catch (_) {}
  };

  core.enabled = debugEnabled; // usa a variável já definida acima

  // Atalhos compatíveis: debug.log/info/warn/error/…
  ["log","info","warn","error","table","trace","group","groupEnd","time","timeEnd"]
    .forEach(fn => {
      core[fn] = function () {
        if (!core.enabled) return;
        try {
          if (w.console && console[fn]) console[fn].apply(console, arguments);
          else if (w.console && console.log) console.log.apply(console, arguments);
        } catch (_) {}
      };
    });

  w.debug = core; // expõe globalmente
  
  // Logs finais apenas se debug estiver habilitado
  if (debugEnabled) {
    console.log('✅ [DEBUG] Sistema de debug inicializado com sucesso!');
    console.log('🔍 [DEBUG] Debug habilitado:', core.enabled);
    console.log('🔍 [DEBUG] Métodos disponíveis:', Object.keys(core));
  }
})(window);

/**
 * Debug script para monitoramento de eventos e requisições AJAX
 */
$(document).ready(function() {
    // Log apenas se debug estiver habilitado
    if (window.debug && window.debug.enabled) {
        debug.log('[DEBUG] Script de depuração carregado');
    }

    // Registrar todos os eventos AJAX
    $(document).ajaxSend(function(event, jqxhr, settings) {
        debug.log('[DEBUG] AJAX enviando requisição:', {
            url: settings.url,
            type: settings.type,
            data: settings.data
        });
    });

    $(document).ajaxSuccess(function(event, jqxhr, settings, response) {
        debug.log('[DEBUG] AJAX sucesso:', {
            url: settings.url,
            status: jqxhr.status,
            response: response
        });
    });

    $(document).ajaxError(function(event, jqxhr, settings, error) {
        debug.error('[DEBUG] AJAX erro:', {
            url: settings.url,
            status: jqxhr.status,
            statusText: jqxhr.statusText,
            responseText: jqxhr.responseText,
            error: error
        });
    });

    // Monitorar cliques no botão de envio por email
    $(document).on('click', '#enviarEmailContrato', function() {
        debug.log('[DEBUG] Botão enviarEmailContrato clicado');

        // Registrar valores importantes
        const downloadBtn = $('#downloadContrato');
        debug.log('[DEBUG] Valores do botão de download:', {
            href: downloadBtn.attr('href'),
            download: downloadBtn.attr('download'),
            exists: downloadBtn.length > 0
        });

        debug.log('[DEBUG] Email do usuário:', $('#email').val());
        debug.log('[DEBUG] Nome completo:', $('#nome_completo').val());
        debug.log('[DEBUG] Título da música:', $('#titulo_musica').val());
        debug.log('[DEBUG] CSRF token:', $('meta[name="csrf-token"]').attr('content'));
    });
});

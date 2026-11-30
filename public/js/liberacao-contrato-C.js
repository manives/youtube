    $(document).ready(function() {
        // Função para resetar layout completamente
        function resetarLayoutCompleto() {
            debug.log('🔧 Resetando layout completo...');

            // Remover qualquer backdrop de modal
            $('.modal-backdrop').remove();

            // Resetar estilos do body e html
            $('body, html').removeClass('modal-open').css({
                'overflow': '',
                'padding-right': '',
                'margin-right': '',
                'position': '',
                'top': '',
                'left': '',
                'right': '',
                'bottom': ''
            });

            // Garantir que o rodapé esteja correto
            $('.footer').css({
                'position': '',
                'bottom': '',
                'left': '',
                'right': '',
                'width': '',
                'z-index': ''
            });

            debug.log('✅ Layout resetado');
        }

        // Detectar se a página foi recarregada com parâmetro fresh
        const urlParams = new URLSearchParams(window.location.search);
        if (urlParams.get('fresh') === 'true') {
            debug.log('🔧 Página recarregada - aplicando correções de layout');

            // Remover o parâmetro da URL
            const newUrl = window.location.pathname;
            window.history.replaceState({}, document.title, newUrl);

            // Aplicar correções
            resetarLayoutCompleto();

            // Forçar recálculo do layout
            setTimeout(() => {
                $(window).trigger('resize');
            }, 100);
        }

        // Aplicar reset preventivo sempre
        resetarLayoutCompleto();
    });
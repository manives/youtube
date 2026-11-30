<!-- Popper.js -->
<script src="https://cdn.jsdelivr.net/npm/@popperjs/core@2.11.8/dist/umd/popper.min.js"></script>

<!-- Bootstrap -->
<script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.bundle.min.js"></script>

<script>
    // Configuração global do Bootstrap
    $(document).ready(function() {
        // Inicializar tooltips
        var tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
        var tooltipList = tooltipTriggerList.map(function (tooltipTriggerEl) {
            return new bootstrap.Tooltip(tooltipTriggerEl);
        });

        // Inicializar popovers
        var popoverTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="popover"]'));
        var popoverList = popoverTriggerList.map(function (popoverTriggerEl) {
            return new bootstrap.Popover(popoverTriggerEl);
        });

        // Configuração padrão para modais
        $('.modal').on('show.bs.modal', function() {
            // Resetar formulários quando o modal for aberto
            $(this).find('form').each(function() {
                this.reset();
                $(this).find('.is-invalid').removeClass('is-invalid');
                $(this).find('.invalid-feedback').remove();
            });
        });

        // Configuração para dropdowns dinâmicos
        $('.dropdown-toggle').dropdown();

        // Configuração para collapse dinâmicos
        $('.collapse').on('show.bs.collapse', function() {
            $(this).prev('.collapse-header').find('.collapse-indicator')
                .removeClass('fa-chevron-down')
                .addClass('fa-chevron-up');
        }).on('hide.bs.collapse', function() {
            $(this).prev('.collapse-header').find('.collapse-indicator')
                .removeClass('fa-chevron-up')
                .addClass('fa-chevron-down');
        });

        // Configuração para tabs dinâmicas
        $('a[data-bs-toggle="tab"]').on('shown.bs.tab', function(e) {
            // Salvar a tab ativa no localStorage
            localStorage.setItem('lastActiveTab', $(e.target).attr('href'));
        });

        // Restaurar última tab ativa
        var lastTab = localStorage.getItem('lastActiveTab');
        if (lastTab) {
            $('a[href="' + lastTab + '"]').tab('show');
        }

        // Configuração para toasts
        $('.toast').toast({
            autohide: true,
            delay: 5000
        });

        // Função para mostrar toast
        window.showToast = function(message, type = 'success') {
            const toast = `
                <div class="toast align-items-center text-white bg-${type} border-0" role="alert" aria-live="assertive" aria-atomic="true">
                    <div class="d-flex">
                        <div class="toast-body">
                            ${message}
                        </div>
                        <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Fechar"></button>
                    </div>
                </div>
            `;
            
            const toastContainer = document.getElementById('toast-container');
            if (!toastContainer) {
                $('body').append('<div id="toast-container" class="toast-container position-fixed top-0 end-0 p-3"></div>');
            }
            
            $('#toast-container').append(toast);
            $('.toast').toast('show');
            
            // Remover toast após fechado
            $('.toast').on('hidden.bs.toast', function() {
                $(this).remove();
            });
        };

        // Função para atualizar progress bars
        window.updateProgressBar = function(selector, value, animated = true) {
            const progressBar = $(selector);
            if (animated) {
                progressBar.addClass('progress-bar-animated');
            }
            progressBar.css('width', value + '%').attr('aria-valuenow', value);
            if (value >= 100) {
                progressBar.removeClass('progress-bar-animated');
            }
        };
    });
</script> 
<!-- SweetAlert2 -->
<script src="https://cdn.jsdelivr.net/npm/sweetalert2@11"></script>

<script>
    // Configuração global do SweetAlert2
    const Toast = Swal.mixin({
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3000,
        timerProgressBar: true,
        didOpen: (toast) => {
            toast.addEventListener('mouseenter', Swal.stopTimer);
            toast.addEventListener('mouseleave', Swal.resumeTimer);
        }
    });

    // Função para mostrar mensagem de sucesso
    function showSuccess(message) {
        Toast.fire({
            icon: 'success',
            title: message
        });
    }

    // Função para mostrar mensagem de erro
    function showError(message) {
        Toast.fire({
            icon: 'error',
            title: message
        });
    }

    // Função para mostrar mensagem de aviso
    function showWarning(message) {
        Toast.fire({
            icon: 'warning',
            title: message
        });
    }

    // Função para mostrar mensagem de informação
    function showInfo(message) {
        Toast.fire({
            icon: 'info',
            title: message
        });
    }

    // Função para confirmar ação
    window.confirmAction = function(options) {
        const defaultOptions = {
            title: 'Você tem certeza?',
            text: 'Esta ação não poderá ser revertida.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Sim, confirmar!',
            cancelButtonText: 'Não, cancelar'
        };

        return Swal.fire({
            ...defaultOptions,
            ...options
        });
    };

    // Função para mostrar formulário de input
    window.showPrompt = function(options) {
        const defaultOptions = {
            title: 'Digite sua resposta',
            input: 'text',
            showCancelButton: true,
            inputValidator: (value) => {
                if (!value) {
                    return 'Você precisa digitar algo!';
                }
            }
        };

        return Swal.fire({
            ...defaultOptions,
            ...options
        });
    };

    // Função para mostrar loading
    window.showLoading = function(message = 'Processando...') {
        Swal.fire({
            title: message,
            allowOutsideClick: false,
            didOpen: () => {
                Swal.showLoading();
            }
        });
    };

    // Função para fechar loading
    window.closeLoading = function() {
        Swal.close();
    };

    // Função para mostrar mensagem de sucesso com redirecionamento
    window.showSuccessWithRedirect = function(message, url, timer = 2000) {
        Swal.fire({
            icon: 'success',
            title: 'Sucesso!',
            text: message,
            timer: timer,
            timerProgressBar: true
        }).then(() => {
            window.location.href = url;
        });
    };

    // Função para mostrar toast
    window.showToastAlert = function(options) {
        const defaultOptions = {
            toast: true,
            position: 'top-end',
            showConfirmButton: false,
            timer: 3000,
            timerProgressBar: true
        };

        Swal.fire({
            ...defaultOptions,
            ...options
        });
    };

    // Handler global para erros de AJAX
    $(document).ajaxError(function(event, jqXHR, settings, error) {
        let message = 'Ocorreu um erro ao processar sua solicitação.';
        
        if (jqXHR.responseJSON && jqXHR.responseJSON.message) {
            message = jqXHR.responseJSON.message;
        }

        showError(message);
    });
</script> 
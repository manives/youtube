// Script para envio do contrato por e-mail
$(document).ready(function () {
    if (window.debug) debug.log('Script de envio por e-mail inicializado');

    // Remover todos os event handlers anteriores para evitar duplicação
    $(document).off('click', '#enviarEmailContrato');

    // Manipulador único para o botão de envio por e-mail
    $(document).on('click', '#enviarEmailContrato', function (e) {
        e.preventDefault();
        if (window.debug) debug.log('Botão de envio por e-mail clicado');

        // Obter o e-mail do campo do formulário
        const emailDestinatario = $('#email').val();
        const contratoUrl = $('#downloadContrato').attr('href');
        const contratoFilename = $('#downloadContrato').attr('download');

        if (window.debug) {
            debug.log('Dados do contrato:', {
                emailDestinatario,
                contratoUrl,
                contratoFilename
            });
        }

        if (!contratoUrl || !contratoFilename) {
            Swal.fire({
                icon: 'error',
                title: 'Erro',
                text: 'Não foi possível identificar o contrato para envio.'
            });
            return;
        }

        // Validar email
        if (!emailDestinatario || !validateEmail(emailDestinatario)) {
            Swal.fire({
                icon: 'error',
                title: 'Email inválido',
                text: 'Por favor, forneça um e-mail válido para enviar o contrato.'
            });
            return;
        }

        // Mostrar loader diretamente
        Swal.fire({
            title: 'Enviando contrato por e-mail',
            html: 'Por favor aguarde enquanto enviamos o contrato...',
            allowOutsideClick: false,
            didOpen: () => {
                Swal.showLoading();

                const nomeCompleto = $('#nome_completo').val() || 'Usuário';
                const tituloMusica = $('#titulo_musica').val() || 'Fonograma';
                const csrfToken = $('meta[name="csrf-token"]').attr('content');

                if (window.debug) {
                    debug.log('Enviando requisição para /contrato-download com dados:', {
                        file_name: contratoFilename,
                        email: emailDestinatario,
                        nome: nomeCompleto,
                        titulo_musica: tituloMusica
                    });
                }

                // Enviar solicitação para o servidor
                $.ajax({
                    url: '/contrato-download',
                    type: 'POST',
                    data: {
                        _token: csrfToken,
                        file_name: contratoFilename,
                        email: emailDestinatario,
                        nome: nomeCompleto,
                        titulo_musica: tituloMusica,
                        send_email: true
                    },
                    dataType: 'json'
                }).done(function (response) {
                    if (window.debug) debug.log('Resposta de sucesso:', response);

                    if (response.success) {
                        Swal.fire({
                            icon: 'success',
                            title: 'E-mail enviado!',
                            html: `
                <p>O contrato foi enviado para o e-mail <strong>${emailDestinatario}</strong></p>
                <div class="lf-alert-warning-box">
                  <p class="lf-alert-warning-text">
                    <i class="fas fa-exclamation-triangle"></i>
                    <strong>Não recebeu o e-mail?</strong><br>
                    Verifique sua pasta de <strong>SPAM/Lixo Eletrônico</strong>
                  </p>
                </div>
              `,
                            confirmButtonText: 'Entendi'
                        });
                    } else {
                        Swal.fire({
                            icon: 'error',
                            title: 'Erro',
                            text: response.message || 'Não foi possível enviar o e-mail. Tente novamente mais tarde.'
                        });
                    }
                }).fail(function (xhr, status, error) {
                    if (window.debug) debug.error('Erro ao enviar e-mail:', error, xhr.responseText);

                    Swal.fire({
                        icon: 'error',
                        title: 'Erro no envio',
                        text: 'Não foi possível enviar o e-mail. Tente novamente mais tarde.'
                    });
                });
            }
        });
    });

    // Função auxiliar para validar email
    function validateEmail(email) {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(email);
    }
});

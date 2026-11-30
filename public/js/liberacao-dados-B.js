    $(document).ready(function () {
        // CORREÇÃO: Removido listener redundante para evitar duplo clique
        // O botão #btn-gerar-contrato-demo já possui atributo onclick no Blade
        /*
        $('#btn-gerar-contrato-demo').on('click', function () {
            gerarContratoInline(true);
        });
        */

        // Handler duplicado removido - usando apenas o handler principal acima

        // Adicionar manipulador para resolver problema do backdrop do modal
        $('#contratoModal').on('hidden.bs.modal', function () {
            debug.log('Modal de contrato fechado, limpando backdrop');

            // Remover qualquer backdrop que possa ter ficado
            $('.modal-backdrop').remove();

            // Remover classes que podem ter sido adicionadas ao body
            $('body').removeClass('modal-open');
            $('body').css('overflow', '');
            $('body').css('padding-right', '');

            // Garantir que o overlay personalizado seja removido
            $('#pageOverlay').hide();
        });

        // Adicionar manipulador de evento para o botão de fechar
        $('#fecharContratoBtn').on('click', function () {
            debug.log('Botão de fechar contrato clicado');

            // Garantir que o backdrop seja removido ao fechar o modal
            setTimeout(function () {
                $('.modal-backdrop').remove();
                $('body').removeClass('modal-open');
                $('body').css('overflow', '');
                $('body').css('padding-right', '');
                $('#pageOverlay').hide();
            }, 150);
        });
    });
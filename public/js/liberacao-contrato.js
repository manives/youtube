    // Garantir que os seletores de cartões de teste funcionem
    document.addEventListener('DOMContentLoaded', function () {
        // Função para manipular a seleção de cartão de teste
        function handleTestCardSelection(select) {
            debug.log('Cartão de teste selecionado via script inline:', select.id);

            const value = select.value;
            if (!value) return;

            // Extrair os dados do cartão selecionado
            const [cardNumber, brand, cvv, expiry] = value.split('|');

            // Preencher os campos do formulário
            $('#cartao-numero').val(cardNumber).trigger('input');
            $('#cartao-validade').val(expiry).trigger('input');
            $('#cartao-cvv').val(cvv);
            $('#cartao-nome').val('CLIENTE TESTE').trigger('input');

            // Limpar o outro select
            const outroSelect = select.id === 'teste-aprovados' ? '#teste-reprovados' : '#teste-aprovados';
            $(outroSelect).val('');

            debug.log('Dados do cartão de teste preenchidos com sucesso via script inline');
        }

        // Adicionar manipuladores de eventos para os selects de cartões de teste
        $('#teste-aprovados, #teste-reprovados').on('change', function () {
            handleTestCardSelection(this);
        });

        // Garantir que o botão de fechar do modal funcione
        $('#fechar-pagamento-modal').on('click', function () {
            debug.log('Botão de fechar clicado via script inline');
            $('#pagamentoModal').modal('hide');
        });

        // Garantir que os botões dentro do modal funcionem
        $('#btn-fechar-erro, #btn-continuar-sucesso').on('click', function () {
            debug.log('Botão de fechar/continuar clicado via script inline');
            $('#pagamentoModal').modal('hide');
        });

        // Monitorar a abertura do modal para garantir que os manipuladores sejam aplicados
        $('#pagamentoModal').on('shown.bs.modal', function () {
            debug.log('Modal aberto, garantindo que os manipuladores estejam ativos');

            // Re-aplicar manipuladores para os selects de cartões de teste
            $('#teste-aprovados, #teste-reprovados').off('change').on('change', function () {
                handleTestCardSelection(this);
            });

            // Garantir que o botão de fechar do modal funcione
            $('#fechar-pagamento-modal').off('click').on('click', function () {
                $('#pagamentoModal').modal('hide');
            });
        });
    });
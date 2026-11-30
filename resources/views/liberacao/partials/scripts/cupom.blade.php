<script>
    // Variáveis globais
    let cupomAplicado = null;

    // Função para validar cupom
    function validarCupom(codigo) {
        return new Promise((resolve, reject) => {
            $.ajax({
                url: $('#form-cupom').attr('action') || '/api/cupons/validar',
                method: 'POST',
                data: { 
                    codigo_cupom: codigo,
                    _token: $('input[name="_token"]').val()
                },
                success: function(response) {
                    resolve(response);
                },
                error: function(xhr) {
                    reject(xhr.responseJSON);
                }
            });
        });
    }

    // Função para aplicar desconto
    function aplicarDesconto(percentual) {
        const valorOriginal = window.valorOriginalTaxa;
        const valorDesconto = valorOriginal * (percentual / 100);
        const valorFinal = valorOriginal - valorDesconto;

        // Atualizar exibição dos valores
        $('#valor-servico').text(formatarValorBRL(valorOriginal));
        $('#valor-desconto').text(`-${formatarValorBRL(valorDesconto)}`);
        $('#valor-total').text(formatarValorBRL(valorFinal));

        // Mostrar container de desconto
        $('#desconto-container').show();

        // Calcular e aplicar desconto em créditos se estiver na Libera Fácil
        if (typeof window.baseAmount !== 'undefined') {
            const subtotalCreditos = Math.round(window.baseAmount || 4);
            const signatureCost = Math.round(window.signatureAmount || 1);
            const assinaturaCreditos = $('#assinatura-digital').is(':checked') ? signatureCost : 0;
            const totalCreditosOriginal = subtotalCreditos + assinaturaCreditos;
            
            const descontoCreditos = totalCreditosOriginal * (percentual / 100);
            $('#valor_desconto_final').val(descontoCreditos);
            
            if (typeof window.atualizarResumoLiberacao === 'function') {
                window.atualizarResumoLiberacao();
            }
        }

        // Atualizar texto dos botões de pagamento
        const valorFormatado = formatarValorBRL(valorFinal);
        // $('#btn-pagar-pix').html(`<i class="fas fa-qrcode me-2"></i>Pagar com PIX - ${valorFormatado}`);
        // $('#btn-pagar-cartao').html(`<i class="fas fa-credit-card me-2"></i>Pagar com Cartão - ${valorFormatado}`);
    }

    // Função para remover desconto
    function removerDesconto() {
        const valorOriginal = window.valorOriginalTaxa;

        // Resetar exibição dos valores
        $('#valor-servico').text(formatarValorBRL(valorOriginal));
        $('#valor-total').text(formatarValorBRL(valorOriginal));
        $('#valor-desconto').text('R$ 0,00');

        // Esconder container de desconto
        $('#desconto-container').hide();

        // Resetar desconto de créditos se aplicável
        $('#valor_desconto_final').val(0);
        if (typeof window.atualizarResumoLiberacao === 'function') {
            window.atualizarResumoLiberacao();
        }

        // Resetar texto dos botões de pagamento
        const valorFormatado = formatarValorBRL(valorOriginal);
        // $('#btn-pagar-pix').html(`<i class="fas fa-qrcode me-2"></i>Pagar com PIX - ${valorFormatado}`);
        // $('#btn-pagar-cartao').html(`<i class="fas fa-credit-card me-2"></i>Pagar com Cartão - ${valorFormatado}`);

        // Limpar feedback e campo do cupom
        $('#cupom-feedback').removeClass('show error success').html('');
        $('#codigo_cupom').val('');
        cupomAplicado = null;
    }

    // Evento de aplicar cupom
    $('#btn-aplicar-cupom').on('click', async function(e) {
        e.preventDefault();
        const codigo = $('#codigo_cupom').val().trim();
        
        if (!codigo) {
            $('#cupom-feedback')
                .removeClass('show success text-success')
                .addClass('show error')
                .html('<i class="fas fa-exclamation-circle me-2"></i> Desculpa, mas não conseguimos encontrar esse cupom de desconto.');
            return;
        }

        try {
            $(this).prop('disabled', true).html('<i class="fas fa-spinner fa-spin"></i>');

            const response = await validarCupom(codigo);
            
            // Suporte a múltiplos formatos de backend (valido/success e mensagem/message)
            const isValid = response.valido || response.success;
            const feedbackMsg = response.mensagem || response.message;

            if (isValid) {
                const percentualDesconto = response.cupom?.percentual_desconto || response.percentual || 0;
                
                cupomAplicado = {
                    codigo: codigo,
                    percentual: percentualDesconto
                };
                
                aplicarDesconto(percentualDesconto);
                
                $('#cupom-feedback')
                    .removeClass('error')
                    .addClass('show')
                    .html('<i class="fas fa-check-circle me-2"></i> Cupom validado com sucesso!');

                // Adicionar botão para remover cupom de forma sutil
                $('#cupom-feedback').append(`
                    <button type="button" class="btn btn-link btn-sm text-success p-0 ms-auto fw-bold text-decoration-none" id="btn-remover-cupom" style="color: #15803d !important;">
                        <i class="fas fa-times"></i>
                    </button>
                `);
            } else {
                $('#cupom-feedback')
                    .removeClass('show success')
                    .addClass('show error')
                    .html(`<i class="fas fa-exclamation-circle me-2"></i> Desculpa, mas não conseguimos encontrar esse cupom de desconto.`);
            }
        } catch (error) {
            const errorMsg = error?.mensagem || error?.message || 'Erro ao validar cupom.';
            $('#cupom-feedback')
                .removeClass('show success')
                .addClass('show error')
                .html(`<i class="fas fa-bug me-2"></i> ${errorMsg}`);
        } finally {
            $(this).prop('disabled', false).html('<i class="fas fa-tag me-2"></i>Aplicar');
        }
    });

    // Evento de remover cupom (delegado)
    $(document).on('click', '#btn-remover-cupom', function() {
        removerDesconto();
        $('#cupom-feedback').removeClass('show').html('');
    });

    // Evento de digitar cupom
    $('#codigo_cupom').on('input', function() {
        // Converter para maiúsculas
        this.value = this.value.toUpperCase();
        
        const codigo = this.value.trim();
        
        // Habilitar/Desabilitar botão
        $('#btn-aplicar-cupom').prop('disabled', codigo === '');
        
        // Limpar feedback se o campo estiver vazio
        if (!codigo) {
            $('#cupom-feedback').removeClass('show').html('');
        }
    });
</script> 
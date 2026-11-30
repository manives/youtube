    // Monitorar o botão "Sim, cancelar" do SweetAlert
    document.addEventListener('click', function (e) {
        // Verificar se o elemento clicado é o botão "Sim, cancelar" ou tem a classe swal2-confirm
        if (e.target &&
            ((e.target.classList && e.target.classList.contains('swal2-confirm')) ||
                (e.target.innerHTML && e.target.innerHTML.includes('Sim, cancelar')))) {

            debug.log('Possível botão "Sim, cancelar" clicado:', e.target);

            // Verificar se estamos no contexto de cancelamento de PIX
            const swalTitle = document.querySelector('.swal2-title');
            if (swalTitle && swalTitle.textContent && swalTitle.textContent.includes('Cancelar pagamento PIX')) {
                debug.log('Confirmação de cancelamento de PIX detectada!');

                // Executar restauração e fechamento com múltiplos atrasos
                [100, 300, 500, 1000].forEach(function (delay) {
                    setTimeout(function () {
                        // Restaurar o botão PIX
                        const btnPix = document.getElementById('btn-pagar-pix');
                        if (btnPix) {
                            const valorFormatado = 'R$ ' + (window.valorFinalComDesconto || window.valorOriginalTaxa || 23).toFixed(2).replace('.', ',');
                            btnPix.disabled = false;
                            //                             btnPix.innerHTML = '<i class="fas fa-qrcode me-2"></i>Pagar com PIX - ' + valorFormatado;
                            btnPix.innerHTML = '<i class="fas fa-qrcode me-2"></i>Pagar com PIX';
                            debug.log('Botão PIX restaurado após delay de ' + delay + 'ms');
                        }

                        // Fechar modais
                        $('.modal').modal('hide');
                        if (typeof Swal !== 'undefined') {
                            Swal.close();
                        }
                    }, delay);
                });
            }
        }
    }, true);
<!-- Gerenciador de Console (deve ser carregado PRIMEIRO) -->
<script src="{{ asset('js/console-manager.js') }}"></script>

<!-- Configurações globais -->
<script>
    // Definir o valor original da taxa a partir da variável de ambiente
    window.valorOriginalTaxa = {{ env('PAGBANK_PAYMENT_AMOUNT', 16) }}; // Valor em reais

    // Formatar valor em BRL
    function formatarValorBRL(valor) {
        return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    }

    // Inicializar formulário
    $(document).ready(function() {
        // Mostrar primeiro step
        $('.form-section').hide();
        $('#step1').show();

        // Atualizar textos dos botões com o valor formatado
        const valorFormatado = formatarValorBRL(window.valorOriginalTaxa);
        // $('#btn-pagar-pix').html(`<i class="fas fa-qrcode me-2"></i>Pagar com PIX - ${valorFormatado}`);
        // $('#btn-pagar-cartao').html(`<i class="fas fa-credit-card me-2"></i>Pagar com Cartão - ${valorFormatado}`);

        // Navegação entre steps
        $('.next').click(function() {
            const currentStep = $(this).closest('.form-section');
            const nextStep = currentStep.next('.form-section');
            
            if (nextStep.length > 0) {
                currentStep.hide();
                nextStep.show();
                updateProgress(parseInt(nextStep.attr('id').replace('step', '')));
            }
        });

        $('.prev').click(function() {
            const currentStep = $(this).closest('.form-section');
            const prevStep = currentStep.prev('.form-section');
            
            if (prevStep.length > 0) {
                currentStep.hide();
                prevStep.show();
                updateProgress(parseInt(prevStep.attr('id').replace('step', '')));
            }
        });

        // Função para atualizar a barra de progresso
        function updateProgress(step) {
            const totalSteps = 10;
            const progress = ((step - 1) / (totalSteps - 1)) * 100;
            $('.steps-progress-bar').css('width', progress + '%');

            // Atualizar estado dos círculos de etapa
            $('.step').removeClass('active completed');
            for (let i = 1; i <= totalSteps; i++) {
                if (i < step) {
                    $(`.step:nth-child(${i})`).addClass('completed');
                } else if (i === step) {
                    $(`.step:nth-child(${i})`).addClass('active');
                }
            }
        }

        // Inicializar progresso
        updateProgress(1);

        // Mostrar mensagem de boas-vindas
        showInfo('Bem-vindo ao Sistema de Licenciamento Musical da SESAB');
    });
</script>

<!-- Script para limpar cache e storage -->
<script src="{{ asset('js/limpar-cache-storage.js') }}"></script>

<!-- Script para detectar dados antigos -->
<script src="{{ asset('js/detector-dados-antigos.js') }}"></script>

<!-- Script para correção da assinatura digital -->
<script src="{{ asset('js/assinatura-digital-fix.js') }}"></script>

<!-- Script para correção de CSS -->
<script src="{{ asset('js/force-css-reload.js') }}"></script>

<!-- Script para correção de problemas de pagamento -->
<script src="{{ asset('js/fix-pagamento-problemas.js') }}?v={{ now()->timestamp }}"></script> 
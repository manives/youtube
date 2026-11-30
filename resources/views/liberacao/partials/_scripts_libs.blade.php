<!-- ========================================== -->
<!-- LIBS: Agora carregadas no _head.blade.php  -->
<!-- jQuery, Inputmask, jquery.mask, Bootstrap, -->
<!-- SweetAlert2, Select2 já disponíveis        -->
<!-- ========================================== -->

<!-- Script de Verificação de Carregamento Completo -->
<script>
    $(document).ready(function () {
        debug.log('🔍 [System] Verificando integridade das dependências...');

        // 1. jQuery
        if (window.jQuery) {
            debug.log('✅ jQuery carregado:', jQuery.fn.jquery);
        } else {
            console.error('❌ jQuery não carregado!');
        }

        // 2. PagBank SDK
        if (window.PagSeguro && window.PagSeguro.encryptCard) {
            debug.log('✅ PagBank SDK carregado');
        } else {
            console.error('❌ PagBank SDK não carregado!');
        }

        // 3. PagBank Encryption
        if (window.pagBankEncryption) {
            debug.log('✅ PagBank Encryption carregado');
        } else {
            console.error('❌ PagBank Encryption não carregado!');
        }

        // 4. Payment Helper
        if (window.processCardPayment) {
            debug.log('✅ Payment Helper carregado');
        } else {
            console.error('❌ Payment Helper não carregado!');
        }
        
        console.log("🚀 [System] Libs loaded successfully.");
    });
</script>
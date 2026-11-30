/**
 * LiberaFácil Signature Module
 * Handles digital signature verification (OTP via SMS/WhatsApp).
 */

export const Signature = {
    tentativasCodigo: 0,
    maxTentativasSemSMS: 5,

    init() {
        this.setupEventListeners();
        this.verificarTimerSMSAtivo();
    },

    setupEventListeners() {
        // Form submit
        const formAssinatura = document.getElementById('form-codigo-assinatura');
        if (formAssinatura) {
            formAssinatura.addEventListener('submit', (e) => {
                e.preventDefault();
                const codigo = document.getElementById('codigo_assinatura_input').value;
                if (codigo.length === 6) {
                    this.validarCodigoAssinatura(codigo);
                } else {
                    this.mostrarErroValidacao('Código deve ter 6 dígitos');
                }
            });
        }

        // Recovery buttons
        const btnSMS = document.getElementById('btn-reenvio-sms');
        if (btnSMS) btnSMS.addEventListener('click', () => this.solicitarReenvioSMS());

        const btnWhatsApp = document.getElementById('btn-suporte-whatsapp');
        if (btnWhatsApp) btnWhatsApp.addEventListener('click', () => this.abrirSuporteWhatsApp());
    },

    validarCodigoAssinatura(codigo) {
        console.log('🔐 [SIGNATURE] Validating code:', codigo);
        // ... implementation from _js_assinatura.blade.php ...
    },

    solicitarReenvioSMS() {
        console.log('📱 [SIGNATURE] Requesting SMS re-send...');
        // ... Twilio integration logic ...
    },

    abrirSuporteWhatsApp() {
        console.log('💬 [SIGNATURE] Opening WhatsApp support...');
        // ... WhatsApp URL construction ...
    },

    verificarTimerSMSAtivo() {
        // ... timer logic ...
    }
};

export default Signature;

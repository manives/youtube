/**
 * Sistema de Validação com SMS - Integração Real
 * 
 * Funcionalidades:
 * - Controla tentativas de email (máximo 3)
 * - Libera SMS após 3 tentativas falharam
 * - Gera códigos únicos para cada tentativa
 * - Gerencia validação de códigos
 * - Timer de reenvio de SMS
 */

class SistemaValidacaoSMS {
    constructor(config = {}) {
        this.config = {
            maxEmailAttempts: 3,
            apiBaseUrl: '/api',
            email: config.email || null,
            paymentId: config.paymentId || null,
            phoneNumber: config.phoneNumber || null,
            debug: config.debug || false,
            smsResendCooldown: 120, // 2 minutos em segundos
            ...config
        };
        
        this.currentAttempts = 0;
        this.canUseSMS = false;
        this.currentCode = null;
        this.smsTimer = null;
        this.smsTimeRemaining = 0;
        this.smsButtonEnabled = true;
        
        this.init();
    }

    /**
     * Inicializar sistema
     */
    async init() {
        if (!this.config.email || !this.config.paymentId) {
            if (window.debug) {
            debug.error('❌ [SMS] Email e PaymentId são obrigatórios');
        }
            return;
        this.log('🚀 [SMS] Sistema iniciado', this.config);
        
        // Verificar status atual
        await this.checkValidationStatus();
        
        // Configurar interface
        this.setupUI();
    }

    /**
     * Verificar status atual das tentativas
     */
    async checkValidationStatus() {
        try {
            const response = await fetch(`${this.config.apiBaseUrl}/validation/status?email=${this.config.email}&payment_id=${this.config.paymentId}`);
            const data = await response.json();
            
            if (data.success) {
                this.currentAttempts = data.attempt_info.attempts;
                this.canUseSMS = data.attempt_info.can_use_sms;
                this.currentCode = data.current_code;
                
                this.log('📊 [SMS] Status atual:', data.attempt_info);
                this.updateUI();
            }
        } catch (error) {
            if (window.debug) {
            debug.error('❌ [SMS] Erro ao verificar status:', error);
        }
        }
    }

    /**
     * Registrar tentativa de email (chamado quando email falha)
     */
    async recordEmailAttempt() {
        try {
            this.log('📧 [SMS] Registrando tentativa de email...');
            
            const response = await fetch(`${this.config.apiBaseUrl}/validation/record-email-attempt`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    email: this.config.email,
                    payment_id: this.config.paymentId
                }));
            
            const data = await response.json();
            
            if (data.success) {
                this.currentAttempts = data.attempt_info.attempts;
                this.canUseSMS = data.attempt_info.can_use_sms;
                this.currentCode = data.new_code;
                
                this.log('✅ [SMS] Tentativa registrada:', data.attempt_info);
                this.updateUI();
                
                // Mostrar mensagem para o usuário
                this.showMessage(
                    this.canUseSMS ? 
                    `Tentativa ${this.currentAttempts}/${this.config.maxEmailAttempts}. SMS disponível!` :
                    `Tentativa ${this.currentAttempts}/${this.config.maxEmailAttempts}. Tente novamente.`,
                    this.canUseSMS ? 'info' : 'warning'
                );
                
                return data;
            } else {
                throw new Error(data.message || 'Erro ao registrar tentativa');
            }
        } catch (error) {
            if (window.debug) {
            debug.error('❌ [SMS] Erro ao registrar tentativa:', error);
        }
            this.showMessage('Erro ao registrar tentativa de email', 'error');
            throw error;
        }
    }

    /**
     * Enviar código via SMS
     */
    async sendSMS() {
        if (!this.canUseSMS) {
            this.showMessage('SMS não disponível. Tente validar por email primeiro.', 'warning');
            return false;
        }

        if (!this.smsButtonEnabled) {
            this.showMessage(`Aguarde ${this.smsTimeRemaining} segundos para reenviar SMS`, 'warning');
            return false;
        }

        try {
            this.log('📱 [SMS] Enviando SMS...');
            this.showLoading('Enviando SMS...');
            
            const response = await fetch(`${this.config.apiBaseUrl}/twilio/send-validation-sms`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    email: this.config.email,
                    payment_id: this.config.paymentId,
                    phone_number: this.config.phoneNumber
                }));
            
            const data = await response.json();
            this.hideLoading();
            
            if (data.success) {
                this.log('✅ [SMS] SMS enviado:', data);
                this.showMessage(`SMS enviado para ${data.phone_masked || 'seu telefone'}`, 'success');
                
                // Iniciar timer de reenvio
                this.startSMSTimer();
                
                return true;
            } else {
                throw new Error(data.message || 'Erro ao enviar SMS');
            }
        } catch (error) {
            this.hideLoading();
            if (window.debug) {
            debug.error('❌ [SMS] Erro ao enviar SMS:', error);
        }
            this.showMessage('Erro ao enviar SMS: ' + error.message, 'error');
            return false;
        }
    }

    /**
     * Iniciar timer de reenvio de SMS
     */
    startSMSTimer() {
        this.smsTimeRemaining = this.config.smsResendCooldown;
        this.smsButtonEnabled = false;
        this.updateSMSButton();

        // Limpar timer anterior se existir
        if (this.smsTimer) {
            clearInterval(this.smsTimer);
        }

        this.smsTimer = setInterval(() => {
            this.smsTimeRemaining--;
            this.updateSMSButton();

            if (this.smsTimeRemaining <= 0) {
                this.stopSMSTimer();
            }
        }, 1000);

        this.log('⏱️ [SMS] Timer iniciado:', this.smsTimeRemaining, 'segundos');
    }

    /**
     * Parar timer de reenvio de SMS
     */
    stopSMSTimer() {
        if (this.smsTimer) {
            clearInterval(this.smsTimer);
            this.smsTimer = null;
        }
        
        this.smsTimeRemaining = 0;
        this.smsButtonEnabled = true;
        this.updateSMSButton();
        
        this.log('✅ [SMS] Timer finalizado - botão habilitado');
    }

    /**
     * Atualizar botão de SMS com timer
     */
    updateSMSButton() {
        const smsButton = document.getElementById('btn-reenvio-sms');
        if (!smsButton) return;

        if (this.smsButtonEnabled) {
            smsButton.disabled = false;
            smsButton.textContent = 'Reenviar SMS';
            smsButton.classList.remove('btn-secondary');
            smsButton.classList.add('btn-primary');
        } else {
            smsButton.disabled = true;
            const minutes = Math.floor(this.smsTimeRemaining / 60);
            const seconds = this.smsTimeRemaining % 60;
            const timeText = minutes > 0 ? `${minutes}:${seconds.toString().padStart(2, '0')}` : `${seconds}s`;
            smsButton.textContent = `Aguarde ${timeText}`;
            smsButton.classList.remove('btn-primary');
            smsButton.classList.add('btn-secondary');
        }
    }

    /**
     * Validar código inserido
     */
    async validateCode(code) {
        try {
            this.log('🔐 [SMS] Validando código:', code);
            this.showLoading('Validando código...');
            
            const response = await fetch(`${this.config.apiBaseUrl}/validation/validate-code`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    email: this.config.email,
                    payment_id: this.config.paymentId,
                    code: code
                }));
            
            const data = await response.json();
            this.hideLoading();
            
            if (data.success) {
                this.log('✅ [SMS] Código validado:', data);
                this.showMessage('Código validado com sucesso!', 'success');
                
                // Resetar sistema
                this.currentAttempts = 0;
                this.canUseSMS = false;
                this.currentCode = null;
                this.updateUI();
                
                // Callback de sucesso
                if (this.config.onValidationSuccess) {
                    this.config.onValidationSuccess(data);
                }
                
                return true;
            } else {
                throw new Error(data.message || 'Código inválido');
            }
        } catch (error) {
            this.hideLoading();
            if (window.debug) {
            debug.error('❌ [SMS] Erro ao validar código:', error);
        }
            this.showMessage('Código inválido ou expirado', 'error');
            return false;
        }
    }

    /**
     * Configurar interface do usuário
     */
    setupUI() {
        // Criar botão de SMS se não existir
        if (!document.getElementById('btn-sms-recovery')) {
            const smsButton = document.createElement('button');
            smsButton.id = 'btn-sms-recovery';
            smsButton.className = 'btn btn-outline-primary btn-sm';
            smsButton.innerHTML = '<i class="fas fa-sms"></i> Receber por SMS';
            smsButton.style.display = 'none';
            smsButton.onclick = () => this.sendSMS();
            
            // Adicionar após o botão de reenvio de email (se existir)
            const emailButton = document.querySelector('[onclick*="reenviar"]') || 
                               document.querySelector('.btn-reenvio') ||
                               document.querySelector('#btn-reenviar-email');
            
            if (emailButton && emailButton.parentNode) {
                emailButton.parentNode.insertBefore(smsButton, emailButton.nextSibling);
            }
        }

        // Configurar campos de código para auto-validação
        this.setupCodeFields();
    }

    /**
     * Configurar campos de código
     */
    setupCodeFields() {
        const codeInputs = document.querySelectorAll('.codigo-digito, input[data-codigo]');
        
        if (codeInputs.length === 6) {
            // Auto-validação quando todos os campos estiverem preenchidos
            codeInputs.forEach((input, index) => {
                input.addEventListener('input', () => {
                    if (input.value.length === 1 && index < 5) {
                        codeInputs[index + 1].focus();
                    }
                    
                    // Verificar se todos os campos estão preenchidos
                    const allFilled = Array.from(codeInputs).every(inp => inp.value.length === 1);
                    if (allFilled) {
                        const fullCode = Array.from(codeInputs).map(inp => inp.value).join('');
                        setTimeout(() => this.validateCode(fullCode), 100);
                    }););
        }
    }

    /**
     * Atualizar interface baseada no status atual
     */
    updateUI() {
        const smsButton = document.getElementById('btn-sms-recovery');
        
        if (smsButton) {
            if (this.canUseSMS) {
                smsButton.style.display = 'inline-block';
                smsButton.disabled = false;
            } else {
                smsButton.style.display = 'none';
            }
        }

        // Atualizar botão de reenvio de SMS
        this.updateSMSButton();

        // Atualizar contador de tentativas se existir
        const attemptCounter = document.getElementById('attempt-counter');
        if (attemptCounter) {
            attemptCounter.textContent = `${this.currentAttempts}/${this.config.maxEmailAttempts}`;
        }

        // Callback de atualização da UI
        if (this.config.onUIUpdate) {
            this.config.onUIUpdate({
                attempts: this.currentAttempts,
                canUseSMS: this.canUseSMS,
                currentCode: this.currentCode,
                smsButtonEnabled: this.smsButtonEnabled,
                smsTimeRemaining: this.smsTimeRemaining);
        }
    }

    /**
     * Mostrar mensagem para o usuário
     */
    showMessage(message, type = 'info') {
        if (typeof Swal !== 'undefined') {
            const icon = {
                'success': 'success',
                'error': 'error',
                'warning': 'warning',
                'info': 'info'
            }[type] || 'info';
            
            Swal.fire({
                title: message,
                icon: icon,
                timer: 3000,
                showConfirmButton: false,
                toast: true,
                position: 'top-end');
        } else {
            if (window.debug) {
            debug.log(`[${type.toUpperCase()}] ${message}`);
        }
        }
    }

    /**
     * Mostrar loading
     */
    showLoading(message = 'Carregando...') {
        if (typeof Swal !== 'undefined') {
            Swal.fire({
                title: message,
                allowOutsideClick: false,
                showConfirmButton: false,
                didOpen: () => Swal.showLoading());
        }
    }

    /**
     * Esconder loading
     */
    hideLoading() {
        if (typeof Swal !== 'undefined') {
            Swal.close();
        }
    }

    /**
     * Log de debug
     */
    log(...args) {
        if (this.config.debug) {
            if (window.debug) {
            debug.log(...args);
        }
        }
    // ===== MÉTODOS PÚBLICOS PARA INTEGRAÇÃO =====

    /**
     * Método para ser chamado quando email falha
     */
    async onEmailFailed() {
        return await this.recordEmailAttempt();
    }

    /**
     * Método para enviar SMS manualmente
     */
    async requestSMS() {
        return await this.sendSMS();
    }

    /**
     * Método para validar código manualmente
     */
    async submitCode(code) {
        return await this.validateCode(code);
    }

    /**
     * Verificar se SMS está disponível
     */
    isSMSAvailable() {
        return this.canUseSMS;
    }

    /**
     * Obter número de tentativas atuais
     */
    getCurrentAttempts() {
        return this.currentAttempts;
    }
}

// Tornar disponível globalmente
window.SistemaValidacaoSMS = SistemaValidacaoSMS; 
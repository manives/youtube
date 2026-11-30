/**
 * Custom Form Validation
 * Sistema de validação customizada para substituir validação HTML padrão
 */
class CustomFormValidation {
    constructor(formSelector, options = {}) {
        this.form = document.querySelector(formSelector);
        this.options = {
            requiredFields: [],
            validationRules: {},
            showErrorsBelow: true,
            ...options
        };
        
        if (this.form) {
            this.init();
        }
    }
    
    init() {
        // Remover atributos required de todos os campos
        this.removeHtmlValidation();
        
        // Adicionar validação customizada
        this.addCustomValidation();
        
        // Adicionar validação no submit
        this.addSubmitValidation();
    }
    
    removeHtmlValidation() {
        const inputs = this.form.querySelectorAll('input, select, textarea');
        inputs.forEach(input => {
            input.removeAttribute('required');
            input.removeAttribute('pattern');
        });
    }
    
    addCustomValidation() {
        const fields = this.form.querySelectorAll('input, select, textarea');
        
        fields.forEach(field => {
            // Validação ao sair do campo (blur)
            field.addEventListener('blur', () => {
                this.validateField(field);
            });
            
            // Validação ao digitar (input)
            field.addEventListener('input', () => {
                if (field.value.trim() !== '') {
                    this.clearError(field);
                }
            });
        });
    }
    
    addSubmitValidation() {
        this.form.addEventListener('submit', (e) => {
            let isValid = true;
            const fields = this.form.querySelectorAll('input, select, textarea');
            
            fields.forEach(field => {
                if (!this.validateField(field)) {
                    isValid = false;
                }
            });
            
            if (!isValid) {
                e.preventDefault();
                
                // Scroll para o primeiro erro
                const firstError = this.form.querySelector('.is-invalid');
                if (firstError) {
                    firstError.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    firstError.focus();
                }
            }
        });
    }
    
    validateField(field) {
        const value = field.value.trim();
        const fieldId = field.id;
        
        // Verificar se é campo obrigatório
        const isRequired = this.isRequiredField(field);
        
        if (isRequired && value === '') {
            this.showError(field, 'Este campo é obrigatório.');
            return false;
        }
        
        // Aplicar regras de validação específicas
        if (value !== '' && this.options.validationRules[fieldId]) {
            const rule = this.options.validationRules[fieldId];
            if (!rule.test(value)) {
                this.showError(field, rule.message);
                return false;
            }
        }
        
        this.clearError(field);
        return true;
    }
    
    isRequiredField(field) {
        // Verificar se o campo está na lista de obrigatórios
        if (this.options.requiredFields.includes(field.id)) {
            return true;
        }
        
        // Verificar se o label tem asterisco
        const label = this.form.querySelector(`label[for="${field.id}"]`);
        if (label && label.textContent.includes('*')) {
            return true;
        }
        
        return false;
    }
    
    showError(field, message) {
        // Adicionar classe de erro ao campo
        field.classList.add('is-invalid');
        
        // Mostrar mensagem de erro customizada
        if (this.options.showErrorsBelow) {
            let errorDiv = document.getElementById(field.id + '_error');
            
            if (!errorDiv) {
                errorDiv = document.createElement('div');
                errorDiv.className = 'custom-validation-message text-danger mt-1';
                errorDiv.id = field.id + '_error';
                field.parentNode.appendChild(errorDiv);
            }
            
            errorDiv.textContent = message;
            errorDiv.style.display = 'block';
        }
    }
    
    clearError(field) {
        // Remover classe de erro do campo
        field.classList.remove('is-invalid');
        
        // Esconder mensagem de erro customizada
        if (this.options.showErrorsBelow) {
            const errorDiv = document.getElementById(field.id + '_error');
            if (errorDiv) {
                errorDiv.style.display = 'none';
            }
        }
    }
    
    // Regras de validação predefinidas
    static getValidationRules() {
        return {
            email: {
                test: (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
                message: 'Digite um email válido.'
            },
            cpf: {
                test: (value) => /^\d{3}\.\d{3}\.\d{3}-\d{2}$/.test(value),
                message: 'Digite um CPF válido (000.000.000-00).'
            },
            telefone: {
                test: (value) => /^\(\d{2}\)\s\d{4,5}-\d{4}$/.test(value),
                message: 'Digite um telefone válido ((00) 00000-0000).'
            },
            whatsapp: {
                test: (value) => /^\(\d{2}\)\s\d{4,5}-\d{4}$/.test(value),
                message: 'Digite um WhatsApp válido ((00) 00000-0000).'
            },
            cep: {
                test: (value) => /^\d{5}-\d{3}$/.test(value),
                message: 'Digite um CEP válido (00000-000).'
            },
            password_confirmation: {
                test: (value) => {
                    const password = document.getElementById('password');
                    return password && value === password.value;
                },
                message: 'As senhas não coincidem.'
            }
        };
    }
}

// Auto-inicializar validação customizada
document.addEventListener('DOMContentLoaded', function() {
    const forms = document.querySelectorAll('form[data-custom-validation]');
    
    forms.forEach(form => {
        const requiredFields = form.dataset.requiredFields ? 
            form.dataset.requiredFields.split(',') : [];
        
        new CustomFormValidation(`#${form.id}`, {
            requiredFields: requiredFields,
            validationRules: CustomFormValidation.getValidationRules()
        });
    });
});

// Exportar para uso global
window.CustomFormValidation = CustomFormValidation;


/**
 * Password Toggle Component
 * Componente reutilizável para mostrar/ocultar senha em campos de input
 */
class PasswordToggle {
    constructor(inputId, options = {}) {
        this.inputId = inputId;
        this.options = {
            showIcon: 'fas fa-eye',
            hideIcon: 'fas fa-eye-slash',
            buttonClass: 'btn btn-link position-absolute end-0 pe-3',
            buttonStyle: 'border: none; background: none; color: #6c757d; z-index: 10; top: 50%; transform: translateY(-50%);',
            ...options
        };
        
        this.init();
    }

    init() {
        const input = document.getElementById(this.inputId);
        if (!input) {
            console.warn(`PasswordToggle: Input with id "${this.inputId}" not found`);
            return;
        }

        // Criar container relativo se não existir
        const container = input.closest('.form-floating') || input.parentElement;
        if (!container.classList.contains('position-relative')) {
            container.classList.add('position-relative');
        }

        // Criar botão de toggle
        const toggleButton = document.createElement('button');
        toggleButton.type = 'button';
        toggleButton.className = this.options.buttonClass;
        toggleButton.style.cssText = this.options.buttonStyle;
        toggleButton.innerHTML = `<i class="${this.options.showIcon}" id="${this.inputId}_toggleIcon"></i>`;
        toggleButton.setAttribute('aria-label', 'Mostrar/Ocultar senha');
        
        // Adicionar estilos de hover
        toggleButton.addEventListener('mouseenter', () => {
            toggleButton.style.color = '#667eea';
            toggleButton.style.transform = 'translateY(-50%) scale(1.1)';
        });
        
        toggleButton.addEventListener('mouseleave', () => {
            toggleButton.style.color = '#6c757d';
            toggleButton.style.transform = 'translateY(-50%) scale(1)';
        });

        // Adicionar evento de clique
        toggleButton.addEventListener('click', () => {
            this.toggle(input, toggleButton);
        });

        // Inserir botão após o input
        input.parentNode.insertBefore(toggleButton, input.nextSibling);

        // Adicionar padding-right ao input para dar espaço ao botão
        input.style.paddingRight = '3rem';
    }

    toggle(input, button) {
        const icon = button.querySelector('i');
        const isPassword = input.type === 'password';
        
        input.type = isPassword ? 'text' : 'password';
        
        if (isPassword) {
            icon.className = this.options.hideIcon;
            button.setAttribute('aria-label', 'Ocultar senha');
        } else {
            icon.className = this.options.showIcon;
            button.setAttribute('aria-label', 'Mostrar senha');
        }
    }

    // Método estático para inicializar múltiplos campos
    static initAll(selector = 'input[type="password"]') {
        const inputs = document.querySelectorAll(selector);
        inputs.forEach(input => {
            if (!input.id) {
                console.warn('PasswordToggle: Input must have an id attribute');
                return;
            }
            new PasswordToggle(input.id);
        });
    }
}

// Auto-inicializar quando o DOM estiver carregado
document.addEventListener('DOMContentLoaded', function() {
    // Inicializar apenas campos que não têm o botão de toggle já implementado
    const passwordInputs = document.querySelectorAll('input[type="password"]:not([data-toggle-initialized])');
    passwordInputs.forEach(input => {
        if (input.id && !input.parentElement.querySelector('[aria-label*="senha"]')) {
            input.setAttribute('data-toggle-initialized', 'true');
            new PasswordToggle(input.id);
        }
    });
});

// Exportar para uso global
window.PasswordToggle = PasswordToggle;

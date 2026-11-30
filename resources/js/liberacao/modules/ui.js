/**
 * LiberaFácil UI Module
 * Handles animations, scroll effects, and general interface interactions.
 */

export const UI = {
    /**
     * Centralizes the step bar scroll on the active step.
     */
    centralizarScrollFases() {
        const stepsContainer = document.querySelector('.steps');
        if (stepsContainer) {
            const activeStep = stepsContainer.querySelector('.step.active');
            if (activeStep) {
                const containerWidth = stepsContainer.offsetWidth;
                const stepWidth = activeStep.offsetWidth;
                const stepLeft = activeStep.offsetLeft;
                const scrollLeft = stepLeft - (containerWidth / 2) + (stepWidth / 2);

                stepsContainer.scrollTo({
                    left: scrollLeft,
                    behavior: 'smooth'
                });
            }
        }
    },

    /**
     * Debug helper for mobile-specific issues.
     */
    debugMobile() {
        if (window.innerWidth <= 768) {
            console.log('📱 [MOBILE DEBUG] Informações do dispositivo:');
            console.log('📱 [MOBILE DEBUG] Largura da tela:', window.innerWidth);
            console.log('📱 [MOBILE DEBUG] Altura da tela:', window.innerHeight);
            // ... truncated for brevity ...
        }
    },

    /**
     * Initialize UI observers and listeners.
     */
    init() {
        this.centralizarScrollFases();

        // Observe step changes to update scroll
        const observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                if (mutation.type === 'attributes' && mutation.attributeName === 'class') {
                    if (mutation.target.classList.contains('active')) {
                        setTimeout(() => this.centralizarScrollFases(), 100);
                    }
                }
            });
        });

        const steps = document.querySelectorAll('.step');
        steps.forEach((step) => {
            observer.observe(step, { attributes: true });
        });

        // Mobile debug in development
        if (window.LF_CONFIG?.debug_enabled) {
            this.debugMobile();
        }
    }
};

export default UI;

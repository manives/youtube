/**
 * LiberaFácil Main Entry Point
 */

import UI from './modules/ui.js?v=2';
import TestMode from './modules/test-mode.js?v=2';
import DataImport from './modules/data-import.js?v=2';
import Payment from './modules/payment.js?v=2';
import Signature from './modules/signature.js?v=2';

document.addEventListener('DOMContentLoaded', () => {
    console.log('🚀 LiberaFácil Modular JS Initialized');

    // Initialize Global Config from window.LF_CONFIG
    const config = window.LF_CONFIG || {};

    // Map legacy variables to ensure compatibility with existing scripts
    window.pagBankToken = config.pagbank?.token;
    window.pagBankEnvironment = config.pagbank?.environment;
    window.pagBankUrl = config.pagbank?.url;
    window.pagBankSandbox = config.pagbank?.environment === 'sandbox';
    window.phoneMasksUrl = config.assets?.phone_masks_url;
    window.paymentConfig = config.payment_config || {};
    window.creditsConfig = config.credits_config || {};

    // Initialize Modules
    UI.init();
    DataImport.init();
    Payment.init();
    Signature.init();

    // Initialize Test Mode (if not production)
    if (config.debug_enabled) {
        TestMode.init();
    }

    // Protection logic for guest users
    if (!config.user?.name) {
        const keysToRemove = [
            'pagamentoRealizado',
            'assinaturaDigitalValidada',
            'currentOrderId',
            'dadosImportados'
        ];
        keysToRemove.forEach(key => {
            sessionStorage.removeItem(key);
            localStorage.removeItem(key);
        });
    }
});

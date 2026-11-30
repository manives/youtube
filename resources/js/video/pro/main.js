/**
 * PRO ENGINE - PRODUCTION MAIN ORCHESTRATOR
 * Integrates modular components into the main Generator Pro view.
 */

import { renderFrame } from './pro-renderer.js';
import { exportVideo } from './pro-exporter.js';
import { initPhone } from './phone-selector.js';

// Elements
const canvas = document.getElementById('generatedCanvas'); // Use the main preview canvas
const hitTextInput = document.getElementById('hitTextInput');
const showHitText = document.getElementById('showHitText');
const musicNameInput = document.getElementById('musicNameInput');
const showMusicName = document.getElementById('showMusicName');
const phoneTextPrefix = document.getElementById('phoneTextPrefix');
const showPhoneText = document.getElementById('showPhoneText');
const telefoneInput = document.getElementById('telefone');
const compositoresInput = document.getElementById('compositoresInput');
const showComposersText = document.getElementById('showComposersText');
const countryCodeEl = document.getElementById('countryCode-telefone');
const socialFormat = document.getElementById('socialFormat');

/**
 * Collects state for rendering overlays
 */
export function collectProTextData() {
    const textInput = document.getElementById('captionsTextarea'); // Main captions input
    const rawLines = textInput ? textInput.value.split('\n').filter(l => l.trim()) : [];

    return {
        captions: rawLines,
        hitText: {
            text: hitTextInput?.value || "Esse é o seu hit!",
            visible: showHitText?.checked ?? true
        },
        musicName: {
            text: musicNameInput?.value || "",
            visible: showMusicName?.checked ?? true
        },
        phone: {
            prefix: phoneTextPrefix?.value || "Chama no PV",
            number: telefoneInput?.value || "",
            code: countryCodeEl?.textContent || "+55",
            visible: showPhoneText?.checked ?? true
        },
        composers: {
            text: compositoresInput?.value || "",
            visible: showComposersText?.checked ?? true
        }
    };
}

/**
 * Triggers a high-speed Pro Engine export
 */
export async function runProExport({ images, audioBuffer, onProgress }) {
    if (!canvas) throw new Error("Canvas not found");

    // Ensure canvas has the right dimensions based on social format
    const format = socialFormat?.value || 'v_fhd';
    // Logic to determine dimensions from format could be shared or local
    // For now, assuming we use the canvas as it is or set it to 1080x1920

    return await exportVideo({
        canvas,
        audioBuffer,
        images,
        textData: collectProTextData(),
        onProgress
    });
}

/**
 * Initializes the Pro Engine bridges
 */
export function initProEngine() {
    console.log("🚀 Pro Engine Bridge Initializing...");

    // 1. Initialize Phone Selector
    if (telefoneInput) {
        initPhone('telefone');
    }

    // 2. Add render hooks to existing preview if possible
    // In the main generator, we might want to override the preview function
    // or just listen to inputs to trigger a refresh of a separate "Pro Preview"

    const inputs = [
        hitTextInput, showHitText,
        musicNameInput, showMusicName,
        phoneTextPrefix, showPhoneText,
        telefoneInput,
        compositoresInput, showComposersText
    ];

    inputs.forEach(el => {
        if (el) {
            const eventType = (el.type === 'checkbox') ? 'change' : 'input';
            el.addEventListener(eventType, () => {
                // Trigger a global preview refresh if needed
                // window.refreshPreview(); 
            });
        }
    });
}

// Global exposure for non-module compatibility if needed
window.collectProTextData = collectProTextData;
window.runProExport = runProExport;

document.addEventListener('DOMContentLoaded', initProEngine);

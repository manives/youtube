/**
 * PRO ENGINE - EXPERIMENTAL MAIN ENTRY (v1.0)
 */

import { startSpeechRecognition } from './modules/speech.js';
import { renderFrame, hexToRgba } from './modules/pro-render-lite.js';
import { exportVideo } from './modules/pro-export.js';
import { initPhone } from './modules/phone-selector.js';
import { modeRanges, GenerationContext } from './modules/state.js';
import { ProColorPicker } from './modules/pro-color-picker.js';
import '../../css/pro-color-picker.css';

window.proColorPicker = new ProColorPicker();

// Resolution definitions (matching UI)
window.hmResolutions = {
    'v_nhd': { w: 360, h: 640, time: 15, aspectRatio: '9:16' },
    'v_qhd': { w: 540, h: 960, time: 20, aspectRatio: '9:16' },
    'v_hd': { w: 720, h: 1280, time: 30, aspectRatio: '9:16' },
    'v_hd_plus': { w: 900, h: 1600, time: 40, aspectRatio: '9:16' },
    'v_fhd': { w: 1080, h: 1920, time: 50, aspectRatio: '9:16' },
    'v_2k': { w: 1440, h: 2560, time: 95, aspectRatio: '9:16' },
    'h_nhd': { w: 640, h: 360, time: 15, aspectRatio: '16:9' },
    'h_hd': { w: 1280, h: 720, time: 30, aspectRatio: '16:9' },
    'h_fhd': { w: 1920, h: 1080, time: 50, aspectRatio: '16:9' },
    'h_2k': { w: 2560, h: 1440, time: 95, aspectRatio: '16:9' },
    'q_mini': { w: 256, h: 256, time: 10, aspectRatio: '1:1' },
    'q_sd': { w: 512, h: 512, time: 15, aspectRatio: '1:1' },
    'q_hd': { w: 720, h: 720, time: 25, aspectRatio: '1:1' },
    'q_fhd': { w: 1080, h: 1080, time: 45, aspectRatio: '1:1' },
    'q_2k': { w: 1440, h: 1440, time: 85, aspectRatio: '1:1' },
    'portrait_45': { w: 1080, h: 1350, time: 55, aspectRatio: '4:5' }
};

// Alias for global resolutions to fix build error
const resolutions = window.hmResolutions;

// --------------------------------------------------
// GATEKEEPER - Monetization & Gating Logic
// --------------------------------------------------
window.GateKeeper = {
    get isFree() { 
        return (window.hmUserPlan || 'free') === 'free'; 
    },
    
    notifyPro: (featureName, customHtml = null) => {
        const title = customHtml ? 'Limite Atingido' : 'Recurso Top ⚡';
        const html = customHtml || `O recurso "${featureName}" está disponível apenas para usuários com o Status Top.`;
        
        Swal.fire({
            title: title,
            html: html,
            icon: 'info',
            showCancelButton: true,
            confirmButtonText: 'Comprar Créditos',
            cancelButtonText: 'Ficar no Free'
        }).then((result) => {
            if (result.isConfirmed) {
                if (typeof window.openBuyCreditsModal === 'function') {
                    window.openBuyCreditsModal();
                } else {
                    window.location.href = '/checkout';
                }
            }
        });
    },

    checkResolution: (val) => {
        if (!window.GateKeeper.isFree) return true;
        const allowed = {
            // 9:16 - nHD (360x640) e qHD (540x960)
            'v_nhd': true, 'v_qhd': true,
            // 16:9 - nHD (640x360) 
            'h_nhd': true,
            // 1:1 - mini (256x256), SD (512x512)
            'q_mini': true, 'q_sd': true
            // 4:5 - não disponível no free (todos os demais falsos)
        };
        return !!allowed[val];
    },
    
    canAddComposer: (currentCount) => {
        if (!GateKeeper.isFree) return true;

        const limit = window.hmMaxComposers || 3;
        if (currentCount >= limit) {
            Swal.fire({
                title: 'Limite atingido',
                html: `Você só pode adicionar no máximo <b>${limit}</b> compositores por vez neste projeto utilizando a versão padrão.<br><br>Adquira mais créditos para remover esta limitação.`,
                icon: 'warning',
                showCancelButton: true,
                confirmButtonText: '<i class="fas fa-coins"></i> Obter Créditos',
                cancelButtonText: 'Entendi'
            }).then((result) => {
                if (result.isConfirmed) {
                    if (typeof window.openBuyCreditsModal === 'function') {
                        window.openBuyCreditsModal();
                    }
                }
            });
            return false;
        }
        return true;
    },
    
    canUseStamp: (id, index) => {
        if (!GateKeeper.isFree) return true;
        const limit = window.hmFreeStampLimit ?? 1;
        // Permite apenas os primeiros [limit] carimbos da lista
        if (index >= limit) {
            GateKeeper.notifyPro('Carimbos Adicionais');
            return false;
        }
        return true;
    },
    
    canUseMostrador: (style) => {
        if (!window.GateKeeper.isFree) return true;
        // Padrão: Apenas 'bar' (Barras de Progresso) e 'progress_flat' (Barra Plana)
        if (style !== 'bar' && style !== 'progress_flat') {
            window.GateKeeper.notifyPro('Estilos de Mostrador Premium');
            return false;
        }
        return true;
    },

    canUseSubtitles: () => {
        if (GateKeeper.isFree) {
            GateKeeper.notifyPro('Legendas do Vídeo');
            return false;
        }
        return true;
    },
    
    checkSlideshowLimit: (count) => {
        if (!GateKeeper.isFree) return true;
        const limit = window.hmFreeSlideshowLimit || 6;
        if (count > limit) {
            const customMsg = `O recurso Slideshow de Mídias tem um limite de ${limit} mídias na versão padrão. Para importar um número ilimitado de mídias é necessário efetuar a aquisição de qualquer um dos pacotes de créditos;`;
            GateKeeper.notifyPro('Slideshow', customMsg);
            return false;
        }
        return true;
    },

    canUseZoomEffect: (index) => {
        if (!GateKeeper.isFree) return true;
        if (index >= 3) {
            GateKeeper.notifyPro('Efeitos de Zoom Avançados');
            return false;
        }
        return true;
    },

    refresh: () => {
        const isFree = window.GateKeeper.isFree;
        
        // --- 1. Resoluções ---
        const socialFormatSelect = document.getElementById('socialFormat');
        if (socialFormatSelect) {
            let formatChanged = false;
            Array.from(socialFormatSelect.options).forEach(opt => {
                const isAllowed = window.GateKeeper.checkResolution(opt.value);
                if (isFree && !isAllowed) {
                    if (!opt.disabled) formatChanged = true;
                    opt.disabled = true;
                } else {
                    if (opt.disabled) formatChanged = true;
                    opt.disabled = false;
                }
            });
            
            if (socialFormatSelect.options[socialFormatSelect.selectedIndex]?.disabled) {
                socialFormatSelect.value = 'v_nhd'; // Fallback allowed for free
                formatChanged = true;
                setTimeout(() => {
                    socialFormatSelect.dispatchEvent(new Event('change', { bubbles: true }));
                }, 50);
            }
            
            if (formatChanged && socialFormatSelect.customSelectInstance) {
                socialFormatSelect.customSelectInstance.update();
            }
        }

        // --- 2. Carimbos ---
        const stamps = document.querySelectorAll('.stamp-item-pro');
        const freeStampLimit = window.hmFreeStampLimit ?? 1;
        stamps.forEach((s, idx) => {
            if (isFree && idx >= freeStampLimit) {
                s.classList.add('pro-locked-feature');
                s.style.opacity = '0.5';
                s.style.pointerEvents = 'none';
            } else {
                s.classList.remove('pro-locked-feature');
                s.style.opacity = '1';
                s.style.pointerEvents = 'auto';
            }
        });

        // --- 3. Estilos de Mostrador ---
        const waveformSelect = document.getElementById('waveformStyle');
        if (waveformSelect) {
            let waveformChanged = false;
            Array.from(waveformSelect.options).forEach(opt => {
                const isAllowed = (opt.value === 'bar' || opt.value === 'progress_flat');
                console.log(`[GateKeeper] Checking waveform opt: ${opt.value}, allowed=${isAllowed}, isFree=${isFree}`);
                if (isFree && !isAllowed) {
                    if (!opt.disabled) waveformChanged = true;
                    opt.disabled = true;
                } else {
                    if (opt.disabled) waveformChanged = true;
                    opt.disabled = false;
                }
            });

            // Se o atual estiver bloqueado, volta para o padrão free
            if (isFree && waveformSelect.options[waveformSelect.selectedIndex]?.disabled) {
                waveformSelect.value = 'progress_flat'; 
                waveformChanged = true;
                setTimeout(() => {
                    waveformSelect.dispatchEvent(new Event('change', { bubbles: true }));
                }, 50);
            }

            if (waveformChanged && waveformSelect.customSelectInstance) {
                waveformSelect.customSelectInstance.update();
            }
        }

        // --- 4. Legendas (Seção Inteira) ---
        const subtitleAccordion = document.querySelector('.accordion-legendas');
        if (subtitleAccordion) {
            const header = subtitleAccordion.querySelector('.ui-accordion-header');
            if (isFree) {
                subtitleAccordion.classList.add('pro-locked-accordion');
                subtitleAccordion.style.opacity = '0.7';
                if (header) {
                    header.style.cursor = 'not-allowed';
                    if (!header.querySelector('.fa-lock')) {
                        const lock = document.createElement('i');
                        lock.className = 'fas fa-lock ms-2 pro-lock-icon';
                        lock.style.fontSize = '12px';
                        lock.style.color = '#ef4444';
                        header.querySelector('.ui-accordion-title')?.appendChild(lock);
                    }
                }
            } else {
                subtitleAccordion.classList.remove('pro-locked-accordion');
                subtitleAccordion.style.opacity = '1';
                if (header) {
                    header.style.cursor = 'pointer';
                    header.querySelector('.pro-lock-icon')?.remove();
                }
            }
        }

        const subtitleToggle = document.getElementById('chkLegenda');
        if (subtitleToggle) {
            if (isFree) {
                subtitleToggle.disabled = true;
                subtitleToggle.checked = false;
            } else {
                subtitleToggle.disabled = false;
            }
        }

        // --- 5. Logo Pessoal ---
        // Removido o bloqueio para permitir gerenciamento live do usuário.

        // --- 6. Cenas Automáticas ---
        const scenesTab = document.querySelector('.bg-type-tab[data-value="video_with_captions"]');
        if (scenesTab) {
            if (isFree) {
                scenesTab.classList.add('pro-locked-tab');
                scenesTab.title = 'Cenas Automáticas disponível apenas com créditos';
                scenesTab.style.opacity = '0.5';
                scenesTab.style.cursor = 'not-allowed';
            } else {
                scenesTab.classList.remove('pro-locked-tab');
                scenesTab.style.opacity = '1';
                scenesTab.style.cursor = 'pointer';
            }
        }
    }
};

// Initialize GateKeeper & Security on load
document.addEventListener('DOMContentLoaded', async () => {
    // Run security guards first
    if (window.checkSecurityGuards) await window.checkSecurityGuards();
    
    if (window.GateKeeper) window.GateKeeper.refresh();
});

console.log("🛠️ [PRO] Script pro-main.js carregado v1.2 - Trace Logic.");

// Helper for alignment
window.setTextAlignment = (type, align) => {
    const input = document.getElementById(type + 'Align');
    if (!input) return;
    input.value = align;

    // Update UI buttons
    const alignPrefix = type === 'phoneText' ? 'phoneText' : type;
    ['left', 'center', 'right'].forEach(b => {
        const btn = document.getElementById(`${alignPrefix}Align_${b}`);
        if (btn) {
            if (b === align) btn.classList.add('active');
            else btn.classList.remove('active');
        }
    });

    if (window.refreshPreview) window.refreshPreview();
};

/**
 * Selects a stamp from the grid
 */
window.selectStamp = async function (id) {
    // Check if allowed (Free only first one)
    const allStamps = Array.from(document.querySelectorAll('.stamp-option'));
    const index = allStamps.findIndex(s => s.dataset.id === id);
    if (!GateKeeper.canUseStamp(id, index)) return;

    console.log(`[PRO] Selecionando carimbo: ${id}`);
    stampSettings.stampId = id;
    stampSettings.visible = true;

    const showStampInput = document.getElementById('showStamp');
    if (showStampInput) showStampInput.checked = true;

    const visibilityLabel = document.getElementById('stampVisibilityLabel');
    if (visibilityLabel) visibilityLabel.innerText = "Exibir";

    // Update UI active state
    document.querySelectorAll('.stamp-option').forEach(el => {
        el.classList.toggle('active', el.dataset.id === id);
    });

    // Fetch and prepare SVG
    try {
        const response = await fetch(`/images/carimbos/${id}.svg`);
        if (!response.ok) throw new Error("SVG not found");
        stampRawSvg = await response.text();
        await window.colorizeStamp();
        window.selectedCanvasItem = 'stamp';
    } catch (e) {
        console.error("[PRO] Erro ao carregar carimbo:", e);
    }
};

/**
 * Applies color to the raw SVG and creates an Image object
 */
window.colorizeStamp = async function () {
    if (!stampRawSvg) return;

    const colorInput = document.getElementById('stampColor');
    const color = colorInput ? colorInput.value : '#ffffff';
    stampSettings.color = color;

    // Basic SVG color replacement (replacing fill values)
    let coloredSvg = stampRawSvg.replace(/fill="[^"]*"/g, `fill="${color}"`);
    coloredSvg = coloredSvg.replace(/fill:[^;"]*/g, `fill:${color}`);

    const blob = new Blob([coloredSvg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);

    return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
            stampImage = img;
            URL.revokeObjectURL(url);
            if (window.refreshPreview) window.refreshPreview();
            resolve();
        };
        img.src = url;
    });
};
window.addEventListener('error', (e) => {
    const errorMsg = `❌ [JS ERROR] ${e.message} em ${e.filename}:${e.lineno}`;
    console.error(errorMsg);
    if (window.updateLog) window.updateLog(errorMsg, true);
    // alert(errorMsg); // Alerta visual para o usuário se o console estiver fechado
});

window.DEFAULT_FORMATS = {
    'h': { // Horizontal (16:9)
        'texts': {
            'hitTextFontSize': 21,
            'hitTextYSlider': 45,
            'musicNameFontSize': 30,
            'musicNameYSlider': 50,
            'phoneTextFontSize': 14,
            'phoneTextYSlider': 56,
            'composersFontSize': 15,
            'composersYSlider': 86,
            'avatarBorderWidth': 3,
            'avatarNameMargin': 1.0
        },
        'logo': {
            'logoScale': 6,
            'logoRadius': 50,
            'logoX': 10,
            'logoY': 15,
            'logoOpacity': 100,
            'logoEntrance': 'none',
            'logoBorderWidth': 0,
            'logoShadowBlur': 0,
            'logoFloat': true,
            'showLogo': true
        },
        'captions': {
            'captionFontSize': 38,
            'captionLineSpacingSlider': 123,
            'captionWordSpacingSlider': 100,
            'captionsYSlider': 74,
            'captionBold': true,
            'activeWordPadding': 8,
            'activeWordFontSize': 106,
            'activeWordAnimSpeed': 0.0,
            'activeWordEntrance': 'pop',
            'activeWordBgColor': '#000000',
             'activeWordFontColor': '#ffffff',
             'captionColor': '#A09DC7'
        },
        'waveform': {
            'waveformTimeFontSize': 12,
            'waveformXSlider': 33,
            'waveformYSlider': 83,
            'waveformWidth': 34,
            'waveformHeight': 51,
            'waveformBgColor': '#C3BFFF',
            'showWaveformTimeLabels': true,
            'showWaveformSpectrum': true
        },
        'stamps': {
            'showStamp': false,
            'stampScale': 15,
            'stampColor': '#ffffff',
            'stampX': 50,
            'stampY': 34,
            'stampRotation': 0,
            'stampOpacity': 100,
            'stampAnimation': 'none',
            'stampAnimationSpeed': 1.0,
            'stampShadowBlur': 0,
            'stampShadowColor': '#000000'
        }
    },
    'v': { // Vertical (9:16)
        'texts': {
            'hitTextFontSize': 35,
            'hitTextYSlider': 55,
            'musicNameFontSize': 71,
            'musicNameYSlider': 61,
            'phoneTextFontSize': 30,
            'phoneTextYSlider': 65,
            'composersFontSize': 28,
            'composersYSlider': 89
        },
        'logo': {
            'logoScale': 22,
            'logoRadius': 50,
            'logoX': 50,
            'logoY': 12,
            'logoOpacity': 100,
            'logoEntrance': 'none',
            'logoBorderWidth': 20,
            'logoBorderStyle': 'dashed',
            'logoBorderOpacity': 50,
            'logoShadowBlur': 30,
            'logoFloat': true,
            'logoFloatIntensity': 0.3,
            'showLogo': true
        },
        'captions': {
            'showCaptions': true,
            'captionFontSize': 28,
            'captionLineSpacingSlider': 135,
            'captionWordSpacingSlider': 260,
            'captionsYSlider': 74,
            'captionBold': true,
            'captionFontFamily': 'Outfit',
            'captionDisplayFormat': 'phrases',
            'activeWordPadding': 8,
            'activeWordFontSize': 106,
            'activeWordAnimSpeed': 0.0,
            'activeWordEntrance': 'pop',
            'activeWordBgColor': '#000000',
             'activeWordFontColor': '#ffffff',
             'captionColor': '#A09DC7'
        },
        'waveform': {
            'showWaveform': true,
            'waveformStyle': 'bar',
            'waveformProgressColor': '#5046E6',
            'waveformBgColor': '#C3BFFF',
            'waveformTimeProgressColor': '#5046E6',
            'waveformTimeDurationColor': '#7C3AED',
            'waveformTimeFontSize': 27,
            'waveformXSlider': 12,
            'waveformYSlider': 91,
            'waveformWidth': 73,
            'waveformHeight': 51,
            'showWaveformTimeLabels': true,
            'showWaveformSpectrum': true
        },
        'stamps': {
            'showStamp': false,
            'stampScale': 30,
            'stampColor': '#ffffff',
            'stampX': 50,
            'stampY': 34,
            'stampRotation': 0,
            'stampOpacity': 100,
            'stampAnimation': 'none',
            'stampAnimationSpeed': 1.0,
            'stampShadowBlur': 0,
            'stampShadowColor': '#000000'
        },
        'design': {
            'captions': {
                'shadow': { x: 0, y: 10, blur: 10, color: '#000000', opacity: 80 },
                'stroke': { width: 0, color: '#000000', opacity: 100, rounded: true }
            },
            'activeWord': {
                'shadow': { x: 1, y: 4, blur: 0, color: '#ffffff', opacity: 100 },
                'stroke': { width: 19, color: '#7c3aed', opacity: 100, style: 'solid', rounded: true }
            }
        }
    },
    'q': { // Square (1:1)
        'texts': {
            'hitTextFontSize': 30,
            'hitTextYSlider': 53,
            'musicNameFontSize': 35,
            'musicNameYSlider': 58,
            'phoneTextFontSize': 25,
            'phoneTextYSlider': 63,
            'composersFontSize': 24,
            'composersYSlider': 38
        },
        'logo': {
            'logoScale': 12,
            'logoX': 50,
            'logoY': 18
        },
        'captions': {
            'captionFontSize': 38,
            'captionLineSpacingSlider': 123,
            'captionWordSpacingSlider': 100,
            'captionsYSlider': 74,
            'captionBold': true,
            'activeWordPadding': 8,
            'activeWordFontSize': 106,
            'activeWordAnimSpeed': 0.0,
            'activeWordEntrance': 'pop',
            'activeWordBgColor': '#000000',
            'activeWordFontColor': '#ffffff',
            'captionColor': '#A09DC7'
        },
        'waveform': {
            'waveformTimeFontSize': 14,
            'waveformXSlider': 10,
            'waveformYSlider': 90,
            'waveformWidth': 80,
            'waveformHeight': 45,
            'waveformBgColor': '#C3BFFF'
        },
        'stamps': {
            'showStamp': false,
            'stampScale': 20,
            'stampColor': '#ffffff',
            'stampX': 50,
            'stampY': 34,
            'stampRotation': 0,
            'stampOpacity': 100,
            'stampAnimation': 'none',
            'stampAnimationSpeed': 1.0,
            'stampShadowBlur': 0,
            'stampShadowColor': '#000000'
        }
    }
};

// State managed locally for the test page context
window.loadedImages = window.loadedImages || [];
const loadedImages = window.loadedImages;
window.audioBuffer = null;
let audioBuffer = window.audioBuffer;
let isPlaying = false;
let audioCtx = null;
let audioSource = null;
let previewStartTime = 0;
let currentRes = { w: 1080, h: 1920 };
let draggingItem = null;
window.selectedCanvasItem = null; // Track focused/selected element on canvas
let isDraggingBg = false;
let dragBgStartX = 0;
let dragBgStartY = 0;
let dragBgStartOffsetX = 0;
let dragBgStartOffsetY = 0;
let dragOffsetX = 0;
let dragOffsetY = 0;
let textRegions = []; // Store hit-test regions for dragging
window.videoHistory = window.videoHistory || {}; // Format: { "1080x1920": [ { blob, url, timestamp, thumb, id } ] }

// History functions moved to hitmaker.blade.php to bypass cache issues
function fetchHistoryFromServer() {
    if (window.fetchHistoryFromServer) window.fetchHistoryFromServer();
}


// Scene Context (Synced with UI/persistence)
let sceneStartIdx = 1;
let sceneEndIdx = 12;

// Playback & Volume State
let currentPlaybackTime = 0;
window.currentPlaybackTime = currentPlaybackTime;
let playbackOffset = 0;
let gainNode = null;
let isMuted = false;
let currentVolume = 1.0;
let analyser = null; // Audio Analyser for reactive waveform
let dataArray = null; // Buffer for frequency data
let audioSpectrumMap = []; // Pre-analyzed RMS levels for export (60fps)
// let automatedCaptions = []; // REMOVED: using captionsState now
let captionsState = {
    phrases: [],
    words: [],
    full: []
};
window.captionsState = captionsState; // Expose globally
let currentEditorMode = 'phrases'; // Default editor mode

// Logo State
let logoImage = null;
let logoSettings = {
    logoX: 50,
    logoY: 15,
    logoScale: 20,
    opacity: 1.0,
    radius: 0,
    visible: true,
    entrance: 'zoom_in',
    exit: 'none',
    float: true,
    floatIntensity: 1.0,
    borderWidth: 0,
    borderColor: '#ffffff',
    borderOpacity: 1.0,
    borderStyle: 'solid',
    shadowBlur: 0,
    shadowColor: '#000000',
    shadowX: 0,
    shadowY: 4,
    shadowOpacity: 50
};
window.logoSettings = logoSettings; // Expose globally

// Stamp State
let stampImage = null; // Processed SVG image
let stampRawSvg = null; // Raw SVG text to re-colorize
let stampSettings = {
    visible: false,
    stampId: null, // e.g. 'carimbo1'
    x: 50,
    y: 34,
    scale: 15,
    rotation: 0,
    animation: 'none',
    animationSpeed: 1.0,
    color: '#ffffff',
    opacity: 1.0,
    shadowBlur: 0,
    shadowColor: '#000000',
    shadowX: 0,
    shadowY: 0,
    shadowOpacity: 50
};
window.stampSettings = stampSettings; // Expose globally

// Ensure gradientStops is initialized early
if (!window.gradientStops) {
    window.gradientStops = [
        { color: '#5046E6', pos: 0 },
        { color: '#7C3AED', pos: 100 }
    ];
}

// Alert before closing/refreshing the page to prevent data loss (Free Version)

const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
const textInput = document.getElementById('textInput');
const socialFormat = document.getElementById('socialFormat');
const logEl = document.getElementById('log');

// New Rendering Inputs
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

function updateLog(msg, isError = false) {
    const time = new Date().toLocaleTimeString();

    if (msg.includes("Descarregando quadros") || msg.includes("Processando vídeo:") || msg.includes("Encoder finalizando")) {
        const lastDiv = logEl.lastElementChild;
        if (lastDiv && (lastDiv.innerText.includes("Descarregando quadros") || lastDiv.innerText.includes("Processando vídeo:") || lastDiv.innerText.includes("Encoder finalizando"))) {
            lastDiv.innerHTML = `[${time}] ${isError ? '<span style="color:red">ERROR:</span> ' : ''}${msg}`;
            return;
        }
    }

    const div = document.createElement('div');
    div.innerHTML = `[${time}] ${isError ? '<span style="color:red">ERROR:</span> ' : ''}${msg}`;
    logEl.appendChild(div);
    logEl.scrollTop = logEl.scrollHeight;
}

function setMediaControlsEnabled(enabled) {
    const controls = [
        'mainPlayPauseBtn',
        'previewSeekBar',
        'muteBtn',
        'volumeSlider'
    ];
    
    const bar = document.getElementById('mediaControlBar');
    if (bar) {
        if (!enabled) {
            bar.classList.add('controls-disabled');
        } else {
            bar.classList.remove('controls-disabled');
        }
    }

    controls.forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            el.disabled = !enabled;
            el.style.pointerEvents = enabled ? 'auto' : 'none';
        }
    });
}

/**
 * Custom SweetAlert 2 wrapper
 * @param {string} msg 
 * @param {string} type - 'success', 'error', 'warning', 'info'
 * @param {string|HTMLElement} focusTarget - Selector or Element to focus after close
 */
window.showSwal = function (msg, type = 'warning', focusTarget = null) {
    Swal.fire({
        text: msg,
        icon: type,
        confirmButtonText: 'Entendi'
    }).then(() => {
        if (focusTarget) {
            const el = typeof focusTarget === 'string' ? document.querySelector(focusTarget) : focusTarget;
            if (el) {
                // If the element is inside an accordion, open it
                const accordion = el.closest('.ui-accordion-card');
                if (accordion && !accordion.classList.contains('open')) {
                    // Close other accordions for clarity
                    document.querySelectorAll('.ui-accordion-card').forEach(c => c.classList.remove('open'));
                    accordion.classList.add('open');
                }
                // Use scrollIntoView with center alignment for reliability
                el.scrollIntoView({
                    behavior: 'smooth',
                    block: 'center'
                });

                // Focus the element (requires tabindex="-1" if not an input/button)
                el.focus();

                // Add a visual highlight effect
                el.classList.add('hm-validation-highlight');
                setTimeout(() => {
                    el.classList.remove('hm-validation-highlight');
                }, 3000);
            }
        }
    });
};

/**
 * Persuasive Upgrade Modal tailored for Free Quota Limits
 * @param {string} msg 
 */
window.showUpgradeModal = function (msg) {
    Swal.fire({
        title: '<strong style="color: #ea580c; font-weight: 800; font-family: Outfit;">Desbloqueie o Nível PRO! 🚀</strong>',
        html: `
            <div style="text-align: left; font-family: 'Outfit', sans-serif; color: #334155; margin-top: 10px;">
                <p style="font-size: 16px; font-weight: 500; margin-bottom: 20px; line-height: 1.5;">
                    ${msg}
                </p>
                <div style="background: linear-gradient(135deg, #fff7ed 0%, #ffedd5 100%); padding: 18px; border-radius: 12px; border: 1px solid #fdba74; margin-bottom: 5px; box-shadow: 0 4px 6px -1px rgba(234, 88, 12, 0.05);">
                    <h5 style="color: #c2410c; margin-bottom: 15px; font-weight: 800; font-size: 15px; text-transform: uppercase; letter-spacing: 0.5px;"><i class="fas fa-star" style="color: #fbbf24; margin-right: 5px;"></i> Vantagens Premium</h5>
                    <ul style="list-style: none; padding: 0; margin: 0; font-size: 14px; line-height: 1.7;">
                        <li style="margin-bottom: 8px; display: flex;"><i class="fas fa-check-circle" style="color: #ea580c; margin-right: 10px; margin-top: 4px;"></i> <span><strong>Resolução Máxima</strong> <br><small style="opacity: 0.8;">Seus vídeos nítidos em qualquer tela</small></span></li>
                        <li style="margin-bottom: 8px; display: flex;"><i class="fas fa-check-circle" style="color: #ea580c; margin-right: 10px; margin-top: 4px;"></i> <span><strong>Sem Marca D'água</strong> <br><small style="opacity: 0.8;">Apresentação 100% profissional e limpa</small></span></li>
                        <li style="margin-bottom: 8px; display: flex;"><i class="fas fa-check-circle" style="color: #ea580c; margin-right: 10px; margin-top: 4px;"></i> <span><strong>Legendas & Efeitos VIP</strong> <br><small style="opacity: 0.8;">Animações e estilos de mostrador exclusivos</small></span></li>
                        <li style="display: flex;"><i class="fas fa-check-circle" style="color: #ea580c; margin-right: 10px; margin-top: 4px;"></i> <span><strong>Acesso Prioritário</strong> <br><small style="opacity: 0.8;">Motor PRO de exportação Ultra-Rápida</small></span></li>
                    </ul>
                </div>
            </div>
        `,
        iconHtml: '<div style="background: linear-gradient(135deg, #f59e0b, #ea580c); width: 80px; height: 80px; border-radius: 50%; display: flex; align-items: center; justify-content: center; box-shadow: 0 10px 15px -3px rgba(234, 88, 12, 0.3); margin: 0 auto; border: 4px solid #fff;"><i class="fas fa-crown" style="color: white; font-size: 35px;"></i></div>',
        showCloseButton: true,
        showCancelButton: true,
        focusConfirm: false,
        confirmButtonText: '<i class="fas fa-gem" style="margin-right: 6px;"></i> Quero Comprar Créditos',
        cancelButtonText: 'Agora não',
        buttonsStyling: false,
        customClass: {
            icon: 'border-0 mt-2 mb-2',
            popup: 'rounded-4',
            confirmButton: 'btn btn-warning rounded-pill px-4 py-3 me-2 font-outfit shadow text-white',
            cancelButton: 'btn btn-light rounded-pill px-4 py-3 text-muted font-outfit border mt-2 mt-sm-0',
            title: 'mt-3 mb-0'
        }
    }).then((result) => {
        if (result.isConfirmed) {
            if (typeof window.openBuyCreditsModal === 'function') {
                window.openBuyCreditsModal();
            } else {
                window.location.href = '/planos';
            }
        }
    });
};

window.refreshPreview = refreshPreview;
window.stepFont = function (id, val) {
    const el = document.getElementById(id);
    if (!el) return;
    el.value = parseInt(el.value) + val;
    el.dispatchEvent(new Event('input'));
};

let liveBgAnimId = null;
let lastLiveBgTime = performance.now();
window.liveBgTime = 0;

function startLiveBgLoop() {
    if (liveBgAnimId) return; // already running
    lastLiveBgTime = performance.now();

    const loop = (timestamp) => {
        const bgType = document.getElementById('templateBgType')?.value || 'static';
        const animId = document.getElementById('templateBgAnimationId')?.value || 'static';
        const wavesEnabled = document.getElementById('templateBgSmoothMove')?.checked || false;

        const isBgAnimated = (bgType === 'color' && animId !== 'static') || (bgType === 'static' && wavesEnabled);
        const isStampAnimated = stampSettings && stampSettings.visible && stampSettings.animation && stampSettings.animation !== 'none';

        const isAnimated = isBgAnimated || isStampAnimated;

        if (isPlaying || !isAnimated) {
            liveBgAnimId = null;
            return;
        }

        const delta = (timestamp - lastLiveBgTime) / 1000;
        window.liveBgTime += delta;
        lastLiveBgTime = timestamp;

        refreshPreview(true);
        liveBgAnimId = requestAnimationFrame(loop);
    };
    liveBgAnimId = requestAnimationFrame(loop);
}

/**
 * Collects and prepares image data for rendering based on the current mode and time segment.
 */
function getRenderImages(currentMode, segmentStart, segmentEnd) {
    let images = loadedImages;

    if (currentMode === 'video_with_captions' && window.autoScenesData && window.autoScenesData.length > 0) {
        window.sceneImagesCache = window.sceneImagesCache || {};

        images = window.autoScenesData
            .filter(scene => {
                const s = parseFloat(scene.startTime || scene.start_time || scene.start || 0);
                const e = parseFloat(scene.endTime || scene.end_time || scene.end || 0);
                return e > segmentStart && s < segmentEnd;
            })
            .map((scene) => {
                const s = parseFloat(scene.startTime || scene.start_time || scene.start || 0);
                const e = parseFloat(scene.endTime || scene.end_time || scene.end || 0);
                const dur = e - s;

                const absIdx = window.autoScenesData.indexOf(scene) + 1;
                const imgData = window.sceneImagesData?.[absIdx];

                let imgObj = null;
                if (imgData) {
                    if (window.sceneImagesCache[imgData]) {
                        imgObj = window.sceneImagesCache[imgData];
                    } else {
                        imgObj = new Image();
                        imgObj.onload = () => {
                            if (window.refreshPreview) window.refreshPreview();
                        };
                        imgObj.src = imgData;
                        window.sceneImagesCache[imgData] = imgObj;
                    }
                }

                return {
                    img: imgObj,
                    duration: dur,
                    startTime: s,
                    endTime: e,
                    transition: scene.transition || 'fade',
                    style: scene.style || null
                };
            });
    } else if (currentMode === 'image' && window.selectedImagesData && window.selectedImagesData.length > 0) {
        // Use window.loadedImages directly to avoid any module-scoping or stalemate issues
        const currentLoaded = window.loadedImages || [];

        images = window.selectedImagesData.map((item, idx) => {
            // Priority 1: Match by _renderUid (Bulletproof)
            let found = null;
            if (item.file && item.file._renderUid) {
                found = currentLoaded.find(l => l.originalFile && l.originalFile._renderUid === item.file._renderUid);
            }

            // Priority 2: Direct File reference OR name+size metadata matching
            if (!found) {
                found = currentLoaded.find(l => {
                    if (l.originalFile && item.file) {
                        if (l.originalFile === item.file) return true;
                        // Fallback to name/size comparison (metadata matching)
                        return l.originalFile.name === item.file.name && l.originalFile.size === item.file.size;
                    }
                    return false;
                });
            }

            // Priority 3: Exact URL matching (primarily for restored state/templates)
            if (!found && item.url) {
                found = currentLoaded.find(l => l.src === item.url);
            }

            // Enhanced Diagnostic Logging
            if (found) {
                console.log(`✅ [PreviewSync] Match found for image ${idx}. file: ${item.file?.name}`);
            } else {
                console.warn(`❌ [PreviewSync] No match for image ${idx}. cacheSize: ${currentLoaded.length}, fileName: ${item.file?.name}`);
            }

            return {
                img: found || null,
                duration: parseFloat(item.duration || 5),
                transition: item.transition || 'fade',
                style: item.style || null
            };
        });
    }
    return images;
}

/**
 * Updates the UI and state for caption vertical positioning
 * @param {number|string} val - The percentage (5-95) or relative value (0-1)
 * @param {boolean} isRelative - True if val is 0.0-1.0 format
 */
window.updateCaptionsYUI = function (val, isRelative = false) {
    const slider = document.getElementById('captionsYSlider');
    const hidden = document.getElementById('captionsY');
    const valSpan = document.getElementById('captionsYVal');

    if (!slider || !hidden || !valSpan) return;

    let relativeY = isRelative ? parseFloat(val) : parseFloat(val) / 100;

    // Snapping logic (consistent with dragging)
    const snapPoint = 0.5;
    const threshold = 10 / (canvas.height || 1080);

    if (Math.abs(relativeY - snapPoint) < threshold) {
        relativeY = snapPoint;
    }

    const percent = Math.round(relativeY * 100);
    const isCentered = Math.abs(relativeY - snapPoint) < 0.001;

    // Update elements
    slider.value = percent;
    const finalRelY = relativeY.toFixed(3);
    hidden.value = finalRelY;

    // Update secondary hidden field if exists (legacy)
    const legacyHidden = document.getElementById('captionY');
    if (legacyHidden) legacyHidden.value = finalRelY;

    valSpan.innerText = percent + '%' + (isCentered ? ' (CENTRO)' : '');
    valSpan.style.color = isCentered ? '#3b82f6' : '#64748b';

    if (typeof refreshPreview === 'function') refreshPreview();
};

let _previewRefreshPending = false;

function refreshPreview(isLiveBg = false) {
    if (isLiveBg !== true) {
        startLiveBgLoop();
    }
    
    if (_previewRefreshPending) return;
    _previewRefreshPending = true;
    
    requestAnimationFrame(() => {
        _internalRefreshPreview(isLiveBg);
        _previewRefreshPending = false;
    });
}

function _internalRefreshPreview(isLiveBg = false) {
    const val = socialFormat.value;
    const res = resolutions[val];
    if (!res) return;

    // Layout and Toggle Visibility
    const gridEl = document.getElementById('mainGrid');
    const btnToggle = document.getElementById('btnToggleExpand');

    if (gridEl && btnToggle) {
        if (val.startsWith('v_')) {
            // Hide expansion button for 9:16 formats
            btnToggle.style.display = 'none';

            // Always force collapse for 9:16
            gridEl.classList.remove('layout-expanded', 'layout-square', 'layout-portrait');
            btnToggle.classList.remove('active');
            btnToggle.querySelector('i').className = 'fas fa-expand';
            btnToggle.querySelector('span').textContent = 'Expandir';
        } else {
            // Show expansion button for other formats
            btnToggle.style.display = 'flex';

            // However, we MUST sync the aspect-ratio helper classes if it's currently expanded
            if (gridEl.classList.contains('layout-expanded')) {
                if (val.startsWith('q_')) {
                    gridEl.classList.add('layout-square');
                    gridEl.classList.remove('layout-portrait');
                } else if (val === 'portrait_45') {
                    gridEl.classList.add('layout-portrait');
                    gridEl.classList.remove('layout-square');
                } else {
                    gridEl.classList.remove('layout-square', 'layout-portrait');
                }
            } else {
                // If not expanded, ensure no helper classes are lingering
                gridEl.classList.remove('layout-square', 'layout-portrait');
            }
        }
    }

    currentRes = res;
    updateUIForResolution();

    // Update Thumbnail Aspect Ratio CSS Var
    const aspectVar = `${res.w} / ${res.h}`;
    document.documentElement.style.setProperty('--export-aspect-ratio', aspectVar);

    // High-DPI Preview logic
    const MIN_PREVIEW_WIDTH = 1080;
    const scale = res.w < MIN_PREVIEW_WIDTH ? MIN_PREVIEW_WIDTH / res.w : 1;

    canvas.width = res.w * scale;
    canvas.height = res.h * scale;

    // Update Labels
    const resLabel = document.getElementById('currentResLabel');
    if (resLabel) resLabel.innerText = `${res.w}×${res.h}`;

    const textData = collectTextData();
    const { logo: preparedLogoSettings, stamp: preparedStampSettings } = prepareRenderStates(textData);

    const activeTab = document.querySelector('.bg-type-tab.active');
    const currentMode = activeTab ? activeTab.dataset.value : (document.querySelector('input[name="backgroundType"]:checked')?.value || 'image');

    // Safety Margin visible only during movement/hover
    const showSafetyMargin = !!(window.hoveredItem || draggingItem);

    // Dynamic range based on current mode
    const range = window.modeRanges?.[currentMode] || { start: 0, end: audioBuffer?.duration || 10 };
    const segmentStart = range.start || 0;
    const segmentEnd = range.end || audioBuffer?.duration || 10;
    const segmentDuration = segmentEnd - segmentStart;

    const previewTime = isPlaying ? window.currentPlaybackTime : window.currentPlaybackTime || 0.1;

    // Unified Image selection
    const previewImages = getRenderImages(currentMode, segmentStart, segmentEnd);

    // Template Background Data
    const templateConfigData = collectTemplateConfigData();

    const result = renderFrame(ctx, canvas, previewTime, previewImages, segmentDuration, textData, {
        isExport: false,
        currentMode: currentMode,
        templateConfig: templateConfigData,
        liveBgTime: window.liveBgTime,
        logoImage: logoImage,
        logoSettings: {
            ...preparedLogoSettings,
            x: preparedLogoSettings.logoX / 100,
            y: preparedLogoSettings.logoY / 100,
            scale: preparedLogoSettings.logoScale / 100
        },
        stamp: {
            ...preparedStampSettings,
            x: preparedStampSettings.x / 100,
            y: preparedStampSettings.y / 100,
            scale: preparedStampSettings.scale / 100
        },
        audioData: dataArray,
        audioProfile: audioSpectrumMap,
        audioStart: segmentStart,
        forceShowCaptions: !isPlaying, // Show captions for styling when paused
        showSafetyMargin: showSafetyMargin
    });

    // Update safety margin alert UI and toggle export button
    const alertEl = document.getElementById('marginAlert');
    const startBtn = document.getElementById('startBtn');

    if (alertEl) alertEl.style.display = result.hasViolation ? 'block' : 'none';
    if (startBtn) {
        startBtn.disabled = result.hasViolation;
        startBtn.style.opacity = result.hasViolation ? '0.5' : '1';
        startBtn.style.cursor = result.hasViolation ? 'not-allowed' : 'pointer';
        startBtn.title = result.hasViolation ? 'Corrija a margem de equilíbrio para exportar' : '';
    }

    // Capture text regions for hit-testing (only when not playing)
    if (!isPlaying && result && result.regions) {
        textRegions = result.regions;
    }
}

/**
 * Syncs the UI with the current resolution (history select, etc.)
 */
function updateUIForResolution() {
    const val = socialFormat.value;
    const res = resolutions[val];
    if (res && typeof updateResolutionSelect === 'function') {
        const resKey = getResKey(res.w, res.h);
        updateResolutionSelect(resKey);
    }
}

// Manual Preview Expansion Toggle
document.addEventListener('DOMContentLoaded', () => {
    loadHistoryFromLocal();
    fetchHistoryFromServer();

    const btnToggle = document.getElementById('btnToggleExpand');
    const gridEl = document.getElementById('mainGrid');

    if (btnToggle && gridEl) {
        btnToggle.addEventListener('click', () => {
            const isExpanded = gridEl.classList.toggle('layout-expanded');

            if (isExpanded) {
                btnToggle.classList.add('active');
                btnToggle.querySelector('i').className = 'fas fa-compress';
                btnToggle.querySelector('span').textContent = 'Recolher';

                // Re-apply aspect ratio restrictions if needed
                const val = document.getElementById('socialFormat').value;
                if (val.startsWith('q_')) {
                    gridEl.classList.add('layout-square');
                } else if (val === 'portrait_45') {
                    gridEl.classList.add('layout-portrait');
                }
            } else {
                btnToggle.classList.remove('active');
                btnToggle.querySelector('i').className = 'fas fa-expand';
                btnToggle.querySelector('span').textContent = 'Expandir';

                // Remove restrictions when collapsed
                gridEl.classList.remove('layout-square');
                gridEl.classList.remove('layout-portrait');
            }
        });
    }
});


// Helper to prepare states for rendering (selection, hover, drag)
function prepareRenderStates(textData) {
    // 1. Text Items
    Object.keys(textData).forEach(k => {
        const item = textData[k];
        if (item && typeof item === 'object') {
            const regionId = k === 'phone' ? 'phoneText' : k;
            item.isHovered = (window.hoveredItem === regionId) && !draggingItem;
            item.isSelected = (window.selectedCanvasItem === regionId);
            item.isDragging = (draggingItem === regionId);
        }
    });

    // 2. Logo & Stamp Combined
    return {
        logo: {
            ...logoSettings,
            isHovered: (window.hoveredItem === 'logo') && !draggingItem,
            isSelected: (window.selectedCanvasItem === 'logo'),
            isDragging: (draggingItem === 'logo')
        },
        stamp: {
            ...stampSettings,
            image: stampImage,
            shadow: window.textDesignState?.stamp?.shadow,
            isHovered: (window.hoveredItem === 'stamp') && !draggingItem,
            isSelected: (window.selectedCanvasItem === 'stamp'),
            isDragging: (draggingItem === 'stamp')
        }
    };
}

function collectTextData() {
    // If we have automated captions AND the text matches the source (i.e. not manually edited significantly)
    // we use the automated ones to preserve timestamps.
    const currentRawText = textInput ? textInput.value : '';
    const linesFromTextarea = currentRawText.split('\n').filter(l => l.trim());

    // Simplified decoupling: pick the data based on the selected format
    const format = document.querySelector('input[name="captionDisplayFormat"]:checked')?.value || 'phrases';
    const currentData = captionsState[format] || [];

    // Simple verification: if line count matches stored state, use it to preserve timestamps/words
    let finalCaptions = linesFromTextarea;
    if (currentData.length > 0 && linesFromTextarea.length === currentData.length) {
        finalCaptions = currentData;
    }

    const activeBgTab = document.querySelector('.bg-type-tab.active')?.dataset.value;
    const zoomSelector = activeBgTab === 'video_with_captions' ? 'input[name="sceneZoomInEffect"]:checked' : 'input[name="zoomInEffect"]:checked';

    // Ensure global text design state exists
    if (!window.textDesignState) {
        window.textDesignState = {
            captions: { shadow: { x: 0, y: 10, blur: 10, color: '#000000', opacity: 80 }, stroke: { width: 0, color: '#000000', opacity: 100, rounded: true } },
            hitText: { shadow: { x: 0, y: 4, blur: 0, color: '#000000', opacity: 50 }, stroke: { width: 3, color: '#000000', opacity: 100 } },
            musicName: { shadow: { x: 0, y: 4, blur: 0, color: '#000000', opacity: 50 }, stroke: { width: 3, color: '#000000', opacity: 100 } },
            phoneText: { shadow: { x: 0, y: 4, blur: 0, color: '#000000', opacity: 50 }, stroke: { width: 3, color: '#000000', opacity: 100 } },
            composers: { shadow: { x: 0, y: 4, blur: 0, color: '#000000', opacity: 50 }, stroke: { width: 3, color: '#000000', opacity: 100 } },
            activeWord: { shadow: { x: 1, y: 4, blur: 0, color: '#ffffff', opacity: 100 }, stroke: { width: 19, color: '#7c3aed', opacity: 100, style: 'solid', rounded: true } },
            logo: { shadow: { x: 0, y: 4, blur: 0, color: '#000000', opacity: 50 }, stroke: { width: 0, color: '#ffffff', opacity: 100 } },
            avatar: { shadow: { x: 0, y: 4, blur: 15, color: '#000000', opacity: 50 }, stroke: { width: 3, color: '#ffffff', opacity: 100 } },
            stamp: { shadow: { x: 0, y: 4, blur: 0, color: '#000000', opacity: 50 }, stroke: { width: 0, color: '#ffffff', opacity: 100 } }
        };
    } else {
        // Ensure all objects exist
        ['logo', 'avatar', 'activeWord', 'stamp'].forEach(key => {
            if (!window.textDesignState[key]) {
                window.textDesignState[key] = {
                    shadow: { x: 0, y: 4, blur: (key === 'avatar' ? 15 : 0), color: '#000000', opacity: 50 },
                    stroke: { width: (key === 'logo' || key === 'stamp' ? 0 : 3), color: (key === 'activeWord' ? '#ffeb3b' : '#ffffff'), opacity: 100, style: 'solid', rounded: true }
                };
            }
        });
    }

    // 1. Calculate the earliest caption start time (First Speech)
    let firstCaptionStartTime = null;
    if (window.captionsState) {
        // Check all potential formats to find the very first timestamp
        const formats = ['phrases', 'words', 'full'];
        formats.forEach(f => {
            const data = window.captionsState[f];
            if (Array.isArray(data)) {
                data.forEach(item => {
                    const start = item.start !== undefined ? item.start : (item.s !== undefined ? item.s : null);
                    if (start !== null && (firstCaptionStartTime === null || start < firstCaptionStartTime)) {
                        firstCaptionStartTime = start;
                    }
                    // Also check nested words if they exist
                    const nested = item.words || item.w || [];
                    nested.forEach(w => {
                        const ws = w.start !== undefined ? w.start : (w.s !== undefined ? w.s : null);
                        if (ws !== null && (firstCaptionStartTime === null || ws < firstCaptionStartTime)) {
                            firstCaptionStartTime = ws;
                        }
                    });
                });
            }
        });
    }

    return {
        zoomInEnabled: document.querySelector(zoomSelector)?.value === 'enabled',
        firstCaptionStartTime: firstCaptionStartTime,
        captions: {
            lines: finalCaptions,
            fontSize: parseInt(document.getElementById('captionFontSize')?.value || 35),
            fontFamily: document.getElementById('captionFontFamily')?.value || 'Outfit',
            color: document.getElementById('captionColor')?.value || '#ffffff',
            bold: document.getElementById('captionBold')?.checked ?? true,
            textCase: document.getElementById('captionTextCase')?.value || 'normal',
            format: document.querySelector('input[name="captionDisplayFormat"]:checked')?.value || 'phrases',
            y: parseFloat(document.getElementById('captionsY')?.value || 0.82),
            lineSpacing: parseFloat(document.getElementById('captionLineSpacing')?.value || 1.35),
            wordSpacing: parseFloat(document.getElementById('captionWordSpacing')?.value || 1.0),
            visible: document.getElementById('showCaptions')?.checked ?? true,
            stroke: window.textDesignState?.captions?.stroke,
            shadow: window.textDesignState?.captions?.shadow,
            shadowColor: window.textDesignState?.captions?.shadow?.color || '#000000', // Backward compatibility if needed
            activeWord: {
                color: document.getElementById('activeWordFontColor')?.value || '#ffeb3b',
                bg: document.getElementById('activeWordBgColor')?.value || '#000000',
                fontSizeMultiplier: (parseFloat(document.getElementById('activeWordFontSize')?.value) || 106) / 100,
                entrance: document.getElementById('activeWordEntrance')?.value || 'pop',
                animSpeed: (parseFloat(document.getElementById('activeWordAnimSpeed')?.value) || 30) / 100,
                padding: parseInt(document.getElementById('activeWordPadding')?.value || 8),
                stroke: window.textDesignState?.activeWord?.stroke,
                shadow: window.textDesignState?.activeWord?.shadow
            }
        },
        global: {
            duration: parseFloat(document.getElementById('textVisibilityDuration')?.value || 0),
            entrance: document.getElementById('entranceAnimation')?.value || 'slide_zoom_right',
            exit: document.getElementById('exitAnimation')?.value || 'fade',
            font: document.getElementById('textFont')?.value || 'Outfit'
        },
        hitText: {
            text: hitTextInput?.value || "Esse é o seu hit!",
            visible: showHitText?.checked ?? true,
            fontSize: parseInt(document.getElementById('hitTextFontSize')?.value || 50),
            y: parseFloat(document.getElementById('hitTextY')?.value || 0.61),
            align: document.getElementById('hitTextAlign')?.value || 'center',
            color: document.getElementById('hitTextColor')?.value || '#d97706',
            permanent: document.getElementById('hitTextPermanent')?.checked ?? false,
            shadow: window.textDesignState?.hitText?.shadow,
            stroke: window.textDesignState?.hitText?.stroke
        },
        musicName: {
            text: musicNameInput?.value || "",
            visible: showMusicName?.checked ?? true,
            fontSize: parseInt(document.getElementById('musicNameFontSize')?.value || 60),
            y: parseFloat(document.getElementById('musicNameY')?.value || 0.66),
            align: document.getElementById('musicNameAlign')?.value || 'center',
            color: document.getElementById('musicNameColor')?.value || '#ffffff',
            permanent: document.getElementById('musicNamePermanent')?.checked ?? false,
            shadow: window.textDesignState?.musicName?.shadow,
            stroke: window.textDesignState?.musicName?.stroke
        },
        phone: {
            visible: showPhoneText?.checked ?? true,
            fontSize: parseInt(document.getElementById('phoneTextFontSize')?.value || 40),
            y: parseFloat(document.getElementById('phoneTextY')?.value || 0.71),
            align: document.getElementById('phoneTextAlign')?.value || 'center',
            prefix: phoneTextPrefix?.innerText || 'Chama no PV',
            code: countryCodeEl?.innerText || '+55',
            number: telefoneInput?.value || '',
            color: document.getElementById('phoneColor')?.value || '#ffffff',
            permanent: document.getElementById('phonePermanent')?.checked ?? false,
            shadow: window.textDesignState?.phoneText?.shadow,
            stroke: window.textDesignState?.phoneText?.stroke
        },
        composers: {
            visible: showComposersText?.checked ?? true,
            fontSize: parseInt(document.getElementById('composersFontSize')?.value || 35),
            y: parseFloat(document.getElementById('composersY')?.value || 0.84),
            align: document.getElementById('composersAlign')?.value || 'center',
            color: document.getElementById('composersColor')?.value || '#ffffff',
            shadow: window.textDesignState?.composers?.shadow,
            stroke: window.textDesignState?.composers?.stroke,
            // Advanced options handling should be implemented further down if required but we inject stroke/shadow here
            permanent: document.getElementById('composersPermanent')?.checked ?? false,
            items: Array.from(document.querySelectorAll('.composer-item')).map(item => {
                const nameInput = item.querySelector('.composer-name-input');
                const avatarPrev = item.querySelector('.avatar-preview');
                return {
                    name: nameInput ? nameInput.value : '',
                    avatar: (avatarPrev && avatarPrev.src && avatarPrev.src.length > 0) ? avatarPrev.src : null
                };
            }),
            style: {
                borderColor: document.getElementById('avatarBorderColor')?.value || '#ffffff',
                borderWidth: parseInt(document.getElementById('avatarBorderWidth')?.value || 3),
                shadowColor: document.getElementById('avatarShadowColor')?.value || '#000000',
                shadowBlur: parseInt(document.getElementById('avatarShadowBlur')?.value || 15),
                avatarNameMargin: parseFloat(document.getElementById('avatarNameMargin')?.value || 1.0),
                avatarSizeMultiplier: parseFloat(document.getElementById('avatarSizeMultiplier')?.value || 1.0),
                avatarRadius: parseInt(document.getElementById('avatarRadius')?.value || 50),
                showAvatars: document.getElementById('showComposerAvatars')?.checked ?? true,
                stroke: window.textDesignState?.avatar?.stroke
            }
        },
        waveform: {
            visible: document.getElementById('showWaveform')?.checked ?? true,
            progressColor: document.getElementById('waveformProgressColor')?.value || '#5046E6',
            bgColor: document.getElementById('waveformBgColor')?.value || '#C3BFFF',
            style: document.getElementById('waveformStyle')?.value || 'bar',
            x: parseFloat(document.getElementById('waveformX')?.value || 0.03),
            y: parseFloat(document.getElementById('waveformY')?.value || 0.92),
            width: parseFloat(document.getElementById('waveformWidth')?.value || 94) / 100,
            height: parseInt(document.getElementById('waveformHeight')?.value || 40),
            showTimeLabels: document.getElementById('showWaveformTimeLabels')?.checked ?? true,
            showSpectrum: document.getElementById('showWaveformSpectrum')?.checked ?? true,
            timeFontSize: parseInt(document.getElementById('waveformTimeFontSize')?.value || 14),
            timeProgressColor: document.getElementById('waveformTimeProgressColor')?.value || '#5046E6',
            timeDurationColor: document.getElementById('waveformTimeDurationColor')?.value || '#7C3AED'
        },
        stamps: (stampSettings && stampSettings.visible) ? [
            {
                ...stampSettings,
                image: stampImage,
                x: stampSettings.x / 100,
                y: stampSettings.y / 100,
                scale: stampSettings.scale / 100,
                shadow: window.textDesignState?.stamp?.shadow
            }
        ] : [],
        logo: {
            ...logoSettings,
            x: (logoSettings.logoX || 50) / 100,
            y: (logoSettings.logoY || 15) / 100,
            scale: (logoSettings.logoScale || 20) / 100
        }
    };
}

function collectTemplateConfigData() {
    const currentMode = document.querySelector('input[name="backgroundType"]:checked')?.value || 'image';
    if (currentMode !== 'templates') return null;

    const bgType = document.getElementById('templateBgType')?.value || 'static';
    const gradData = window.getGradientData ? window.getGradientData() : null;

    let bgImg = null;
    if (bgType === 'static') {
        let imgUrl = window.templateConfig?.background?.url;

        // Fallback for first load or when custom image is removed
        if (!imgUrl) {
            const activeItem = document.querySelector('.gallery-item-pro.active') || document.querySelector('.gallery-item-pro');
            imgUrl = activeItem?.dataset.url;

            if (imgUrl) {
                if (!window.templateConfig) window.templateConfig = { background: {} };
                window.templateConfig.background.url = imgUrl;
            }
        }

        if (imgUrl) {
            window.__bgCache = window.__bgCache || [];
            bgImg = window.__bgCache.find(l => l.src === imgUrl) || null;
            if (!bgImg) {
                bgImg = new Image();
                bgImg.onload = () => {
                    if (window.refreshPreview && typeof isPlaying !== 'undefined' && !isPlaying) {
                        window.refreshPreview();
                    }
                };
                bgImg.src = imgUrl;
                // Add to a segregated cache so we don't recreate it every frame and we don't pollute the Slideshow gallery
                window.__bgCache.push(bgImg);
            }
        }
    }

    // Base background config from window.templateConfig or defaults
    const bgConfig = window.templateConfig?.background || {};
    const bgAdjusts = bgConfig.adjusts || {};

    return {
        type: bgType,
        image: bgImg,
        canvasColor: document.getElementById('templateBgCanvasColor')?.value || '#0b1220',
        staticScale: document.getElementById('templateBgStaticScale') ? parseFloat(document.getElementById('templateBgStaticScale').value) : (bgConfig.scale !== undefined ? bgConfig.scale * 100 : 110),
        offsetX: document.getElementById('templateBgOffsetX') ? parseFloat(document.getElementById('templateBgOffsetX').value) : (bgConfig.offsetX || 0),
        offsetY: document.getElementById('templateBgOffsetY') ? parseFloat(document.getElementById('templateBgOffsetY').value) : (bgConfig.offsetY || 0),
        rotation: document.getElementById('templateBgRotation') ? parseFloat(document.getElementById('templateBgRotation').value) : (bgConfig.rotation || 0),
        gradient: gradData,
        adjusts: {
            exposure: document.getElementById('templateBgExposure') ? parseFloat(document.getElementById('templateBgExposure').value) : (bgAdjusts.exposure || 0),
            contrast: document.getElementById('templateBgContrast') ? parseFloat(document.getElementById('templateBgContrast').value) : (bgAdjusts.contrast || 0),
            saturation: document.getElementById('templateBgSaturation') ? parseFloat(document.getElementById('templateBgSaturation').value) : (bgAdjusts.saturation || 0),
            temp: document.getElementById('templateBgTemp') ? parseFloat(document.getElementById('templateBgTemp').value) : (bgAdjusts.temp || 0),
            tint: document.getElementById('templateBgTint') ? parseFloat(document.getElementById('templateBgTint').value) : (bgAdjusts.tint || 0),
            highlights: document.getElementById('templateBgHighlights') ? parseFloat(document.getElementById('templateBgHighlights').value) : (bgAdjusts.highlights || 0),
            shadows: document.getElementById('templateBgShadows') ? parseFloat(document.getElementById('templateBgShadows').value) : (bgAdjusts.shadows || 0)
        },
        animation: {
            waves: document.getElementById('templateBgSmoothMove')?.checked || false,
            intensity: parseFloat(document.getElementById('templateBgSmoothIntensity')?.value || 1.0)
        },
        flipX: !!bgConfig.flipX,
        flipY: !!bgConfig.flipY
    };
}

// --------------------------------------------------
// DRAG AND DROP LOGIC
// --------------------------------------------------

canvas.addEventListener('mousedown', handlePointerDown);
canvas.addEventListener('touchstart', (e) => handlePointerDown(e.touches[0]));

window.addEventListener('mousemove', handlePointerMove);
window.addEventListener('touchmove', (e) => handlePointerMove(e.touches[0]), { passive: false });

window.addEventListener('mouseup', handlePointerUp);
window.addEventListener('touchend', handlePointerUp);
canvas.addEventListener('dblclick', handleDoubleClick);
canvas.addEventListener('mouseleave', () => {
    if (window.hoveredItem) {
        window.hoveredItem = null;
        if (window.refreshPreview) window.refreshPreview();
    }
});

function handlePointerDown(e) {
    if (isPlaying) return;
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (canvas.width / rect.width);
    const y = (e.clientY - rect.top) * (canvas.height / rect.height);

    let hitFound = null;

    // Hit test against regions
    for (const region of textRegions) {
        if (x >= region.x && x <= region.x + region.w && y >= region.y && y <= region.y + region.h) {
            draggingItem = region.id;
            hitFound = draggingItem;

            let currentRelY = 0.5;
            let currentRelX = 0.5;

            if (draggingItem === 'logo') {
                currentRelY = (logoSettings.logoY || 50) / 100;
                currentRelX = (logoSettings.logoX || 50) / 100;
            } else if (draggingItem === 'stamp') {
                currentRelY = (stampSettings.y || 15) / 100;
                currentRelX = (stampSettings.x || 50) / 100;
            } else {
                const inputY = document.getElementById(draggingItem + 'Y');
                if (inputY) currentRelY = parseFloat(inputY.value);
                const inputX = document.getElementById(draggingItem + 'X');
                if (inputX) currentRelX = parseFloat(inputX.value);
            }

            dragOffsetY = y - (currentRelY * canvas.height);
            dragOffsetX = (draggingItem === 'logo' || draggingItem === 'waveform' || draggingItem === 'stamp') ? (x - (currentRelX * canvas.width)) : 0;

            canvas.style.cursor = 'grabbing';
            break;
        }
    }

    // Hit test fallback against Background
    if (!draggingItem) {
        const activeTab = document.querySelector('.bg-type-tab.active')?.dataset?.value;
        const currentMode = activeTab || document.querySelector('input[name="backgroundType"]:checked')?.value || 'image';
        const bgType = document.getElementById('templateBgType')?.value || 'static';
        const isDisplayFormatOpen = document.querySelector('.accordion-display-format')?.classList.contains('open');

        if (currentMode === 'templates' && bgType === 'static' && isDisplayFormatOpen) {
            isDraggingBg = true;
            dragBgStartX = x;
            dragBgStartY = y;
            dragBgStartOffsetX = parseFloat(document.getElementById('templateBgOffsetX')?.value || 0);
            dragBgStartOffsetY = parseFloat(document.getElementById('templateBgOffsetY')?.value || 0);
            document.getElementById('dragOverlay').style.display = 'block';
            canvas.style.cursor = 'grabbing';
        }
    }

    // Hit test Stamp (Fallback if no region hit)
    if (!draggingItem && stampSettings.visible && stampImage) {
        const sW = stampImage.width;
        const sH = stampImage.height;
        const aspect = sW / sH;
        const pWidth = (stampSettings.scale / 100) * canvas.width;
        const pHeight = pWidth / aspect;
        const pX = (stampSettings.x / 100) * canvas.width;
        const pY = (stampSettings.y / 100) * canvas.height;

        if (x >= pX - pWidth / 2 && x <= pX + pWidth / 2 && y >= pY - pHeight / 2 && y <= pY + pHeight / 2) {
            draggingItem = 'stamp';
            dragOffsetX = x - (stampSettings.x / 100) * canvas.width;
            dragOffsetY = y - (stampSettings.y / 100) * canvas.height;
            window.selectedCanvasItem = 'stamp';

            // Open strings accordion
            document.querySelectorAll('.ui-accordion-card').forEach(c => c.classList.remove('open'));
            const stampAccordion = document.querySelector('.accordion-stamps');
            if (stampAccordion) stampAccordion.classList.add('open');

            canvas.style.cursor = 'grabbing';
        }
    }

    // Update Selection and reset Hover
    window.selectedCanvasItem = draggingItem;
    window.hoveredItem = null;

    if (window.refreshPreview) window.refreshPreview();
}

function handleDoubleClick(e) {
    if (isPlaying) {
        console.warn("⚠️ [PRO] Double-click ignored because isPlaying is true");
        return;
    }
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (canvas.width / rect.width);
    const y = (e.clientY - rect.top) * (canvas.height / rect.height);

    console.log(`🔍 [PRO] Double-click at (${Math.round(x)}, ${Math.round(y)}). Regions count: ${textRegions.length}`);

    let targetRegion = null;

    // Hit test against regions
    for (const region of textRegions) {
        if (x >= region.x && x <= region.x + region.w && y >= region.y && y <= region.y + region.h) {
            targetRegion = region;
            console.log("✅ [PRO] Found region:", region.id, region);
            break;
        }
    }

    if (!targetRegion) return;

    const id = targetRegion.id;
    console.log(`🎯 [PRO] Double-click detected on: ${id}`);

    window.selectedCanvasItem = id;
    window.hoveredItem = null;

    let accordionClass = '';
    let focusId = '';

    // Mapping Region ID to Sidebar UI
    switch (id) {
        case 'hitText':
            accordionClass = '.accordion-textos';
            focusId = 'hitTextInput';
            break;
        case 'musicName':
            accordionClass = '.accordion-textos';
            focusId = 'musicNameInput';
            break;
        case 'phoneText':
            accordionClass = '.accordion-textos';
            focusId = 'phoneTextPrefix';
            break;
        case 'composers':
            accordionClass = '.accordion-textos';
            focusId = 'btnAddComposer';
            break;
        case 'logo':
            accordionClass = '.accordion-logo';
            focusId = 'logoInput';
            break;
        case 'captions':
            accordionClass = '.accordion-legendas';
            const genBtn = document.getElementById('generateSubtitlesBtn');
            focusId = (genBtn && genBtn.offsetParent !== null) ? 'generateSubtitlesBtn' : 'editCaptionsBtn';
            break;
        case 'waveform':
            accordionClass = '.accordion-waveform';
            focusId = 'waveformStyle';
            break;
        case 'stamp':
            accordionClass = '.accordion-stamps';
            focusId = 'stampRotation'; // Focus on rotation as a primary control
            break;
    }

    if (accordionClass) {
        const accordion = document.querySelector(accordionClass);
        if (accordion) {
            // Open if closed
            if (!accordion.classList.contains('open')) {
                const header = accordion.querySelector('.ui-accordion-header');
                if (header) window.toggleAccordion(header);
            }

            // Focus and Scroll
            setTimeout(() => {
                const targetEl = document.getElementById(focusId);
                if (targetEl) {
                    targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    targetEl.focus();

                    // Visual feedback on focus
                    targetEl.style.transition = 'box-shadow 0.3s';
                    targetEl.style.boxShadow = '0 0 0 4px rgba(217, 119, 6, 0.4)';
                    setTimeout(() => targetEl.style.boxShadow = '', 1500);
                }
            }, 300);
        }
    }

    if (window.refreshPreview) window.refreshPreview();
}

function handlePointerMove(e) {
    if (isPlaying) return;

    // Only prevent default if we are actually dragging something
    if (draggingItem || isDraggingBg) {
        e.preventDefault?.();
    }

    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (canvas.width / rect.width);
    const y = (e.clientY - rect.top) * (canvas.height / rect.height);

    if (draggingItem) {
        if (draggingItem === 'logo') {
            // --- LOGO DRAGGING ---
            let targetX = x - dragOffsetX;
            let targetY = y - dragOffsetY;

            let newRelX = targetX / canvas.width;
            let newRelY = targetY / canvas.height;

            // Smart Snap to Center
            const thresholdX = 20 / canvas.width;
            const thresholdY = 20 / canvas.height;
            const centerX = 0.5;
            const centerY = 0.5;

            if (Math.abs(newRelX - centerX) < thresholdX) newRelX = centerX;
            if (Math.abs(newRelY - centerY) < thresholdY) newRelY = centerY;

            logoSettings.logoX = newRelX * 100;
            logoSettings.logoY = newRelY * 100;

            // Sync with UI Sliders
            const sx = document.getElementById('logoX');
            if (sx) {
                sx.value = Math.round(newRelX * 100);
                const valX = document.getElementById('logoXVal');
                if (valX) {
                    const isCentered = newRelX === 0.5;
                    valX.innerText = (Math.round(newRelX * 100) + '%') + (isCentered ? ' (CENTRO)' : '');
                    valX.style.color = isCentered ? '#3b82f6' : '#d97706';
                }
            }
            const sy = document.getElementById('logoY');
            if (sy) {
                sy.value = Math.round(newRelY * 100);
                const valY = document.getElementById('logoYVal');
                if (valY) {
                    const isCentered = newRelY === 0.5;
                    valY.innerText = (Math.round(newRelY * 100) + '%') + (isCentered ? ' (CENTRO)' : '');
                    valY.style.color = isCentered ? '#3b82f6' : '#d97706';
                }
            }
        } else if (draggingItem === 'stamp') {
            // --- STAMP DRAGGING ---
            let targetX = x - dragOffsetX;
            let targetY = y - dragOffsetY;

            let newRelX = targetX / canvas.width;
            let newRelY = targetY / canvas.height;

            // Smart Snap to Center
            const thresholdX = 15 / canvas.width;
            const thresholdY = 15 / canvas.height;
            const centerX = 0.5;
            const centerY = 0.5;

            if (Math.abs(newRelX - centerX) < thresholdX) newRelX = centerX;
            if (Math.abs(newRelY - centerY) < thresholdY) newRelY = centerY;

            stampSettings.x = newRelX * 100;
            stampSettings.y = newRelY * 100;

            // Sync with hidden inputs for persistence
            const sx = document.getElementById('stampX');
            if (sx) sx.value = Math.round(newRelX * 100);
            const sy = document.getElementById('stampY');
            if (sy) sy.value = Math.round(newRelY * 100);
        } else {
            // --- TEXT ITEM DRAGGING ---
            // Find item bounds to prevent overflow
            const relevantRegions = textRegions.filter(r => r.id === draggingItem);
            let minDiffY = 0, maxDiffY = 0;

            if (relevantRegions.length > 0) {
                const input = document.getElementById(draggingItem + 'Y');
                const currentAnchorY = parseFloat(input?.value || 0.5) * canvas.height;

                let minY = Infinity, maxY = -Infinity;
                relevantRegions.forEach(r => {
                    minY = Math.min(minY, r.y);
                    maxY = Math.max(maxY, r.y + r.h);
                });

                minDiffY = minY - currentAnchorY;
                maxDiffY = maxY - currentAnchorY;
            }

            // Use offset to calculate target Y
            let targetY = y - dragOffsetY;
            // Constrain to canvas boundaries
            targetY = Math.max(-minDiffY, Math.min(canvas.height - maxDiffY, targetY));
            let relativeY = Math.max(0, Math.min(1, targetY / canvas.height));

            const inputY = document.getElementById(draggingItem + 'Y');
            if (inputY) {
                // Smart snapping for Vertical Center
                const threshold = 15 / canvas.height;
                let snapPoint = 0.5;

                // SPECIAL: For composers, the "perfect center" involves the whole group height
                if (draggingItem === 'composers' && relevantRegions.length > 0) {
                    const groupRect = relevantRegions[0];
                    const showAvatars = document.getElementById('showComposerAvatars')?.checked !== false;
                    const refS = Math.min(canvas.width, canvas.height);
                    const avatarS = refS * 0.12;
                    const groupHeightRel = (groupRect.h / canvas.height);

                    let topOffsetRel;
                    if (showAvatars) {
                        topOffsetRel = (avatarS * 1.5 / canvas.height);
                    } else {
                        topOffsetRel = (groupHeightRel / 2);
                    }
                    snapPoint = 0.5 + topOffsetRel - (groupHeightRel / 2);
                }

                if (Math.abs(relativeY - snapPoint) < threshold) {
                    relativeY = snapPoint;
                }

                if (draggingItem === 'captions') {
                    if (window.updateCaptionsYUI) window.updateCaptionsYUI(relativeY, true);
                } else {
                    inputY.value = relativeY.toFixed(3);
                    const sliderY = document.getElementById(draggingItem + 'YSlider');
                    if (sliderY) sliderY.value = Math.round(relativeY * 100);

                    const valSpanY = document.getElementById(draggingItem + 'YVal');
                    if (valSpanY) {
                        const isCentered = Math.abs(relativeY - snapPoint) < 0.001;
                        valSpanY.innerText = Math.round(relativeY * 100) + '%' + (isCentered ? ' (CENTRO)' : '');
                        valSpanY.style.color = isCentered ? '#3b82f6' : '#64748b';
                    }
                }
            }

            // Handle X dragging if supported (waveform)
            const inputX = document.getElementById(draggingItem + 'X');
            if (inputX) {
                let targetX = x - dragOffsetX;
                let relativeX = Math.max(0, Math.min(1, targetX / canvas.width));

                // Smart Snapping for Waveform
                const threshold = 15 / canvas.width;
                const wInput = document.getElementById('waveformWidth');
                const currentWidth = parseFloat(wInput ? wInput.value : 94) / 100;
                const snapCenterX = (1 - currentWidth) / 2;

                if (Math.abs(relativeX - snapCenterX) < threshold) relativeX = snapCenterX;

                inputX.value = relativeX.toFixed(3);

                // Sync UI elements for X
                const sliderX = document.getElementById(draggingItem + 'XSlider');
                if (sliderX) sliderX.value = Math.round(relativeX * 100);

                const valSpanX = document.getElementById(draggingItem + 'XVal');
                if (valSpanX) {
                    const currW = parseFloat(wInput ? wInput.value : 94) / 100;
                    const snapX = (1 - currW) / 2;
                    const isCentered = Math.abs(relativeX - snapX) < 0.001;
                    valSpanX.innerText = Math.round(relativeX * 100) + '%' + (isCentered ? ' (CENTRO)' : '');
                    valSpanX.style.color = isCentered ? '#3b82f6' : '#64748b';
                }
            }

            if (draggingItem === 'waveform') {
                const threshold = 15 / canvas.height;
                const centerY = 0.5;
                let currentRelY = parseFloat(inputY.value);
                if (Math.abs(currentRelY - centerY) < threshold) {
                    currentRelY = centerY;
                    inputY.value = currentRelY.toFixed(3);
                    const sliderY = document.getElementById(draggingItem + 'YSlider');
                    if (sliderY) sliderY.value = Math.round(currentRelY * 100);
                    const valSpanY = document.getElementById(draggingItem + 'YVal');
                    if (valSpanY) {
                        valSpanY.innerText = Math.round(currentRelY * 100) + '% (CENTRO)';
                        valSpanY.style.color = '#3b82f6';
                    }
                }
            }
        }
        refreshPreview();
    } else if (isDraggingBg) {
        // --- BACKGROUND DRAGGING ---
        const deltaX = x - dragBgStartX;
        const deltaY = y - dragBgStartY;

        const percentDeltaX = (deltaX / canvas.width) * 100;
        const percentDeltaY = (deltaY / canvas.height) * 100;

        const newOffsetX = dragBgStartOffsetX + percentDeltaX;
        const newOffsetY = dragBgStartOffsetY + percentDeltaY;

        const inputOffsetX = document.getElementById('templateBgOffsetX');
        const inputOffsetY = document.getElementById('templateBgOffsetY');

        if (inputOffsetX) {
            inputOffsetX.value = Math.round(newOffsetX);
            const valX = document.getElementById('templateBgOffsetXValue');
            if (valX) valX.innerText = inputOffsetX.value;
        }
        if (inputOffsetY) {
            inputOffsetY.value = Math.round(newOffsetY);
            const valY = document.getElementById('templateBgOffsetYValue');
            if (valY) valY.innerText = inputOffsetY.value;
        }

        if (!window.templateConfig) window.templateConfig = { background: {} };
        if (!window.templateConfig.background) window.templateConfig.background = {};
        window.templateConfig.background.offsetX = Math.round(newOffsetX);
        window.templateConfig.background.offsetY = Math.round(newOffsetY);

        refreshPreview();
    } else {
        // --- HOVER DETECTION (NO DRAGGING) ---
        let foundHoverId = null;
        for (const region of textRegions) {
            if (x >= region.x && x <= region.x + region.w && y >= region.y && y <= region.y + region.h) {
                foundHoverId = region.id;
                break;
            }
        }

        // Fallback for logo hover if it's not in textRegions for some reason
        if (!foundHoverId && logoImage && logoSettings.visible !== false) {
            const currentScale = (logoSettings.logoScale || 20) / 100;
            const w = canvas.width * currentScale;
            const h = (logoImage.height / logoImage.width) * w;
            const lx = (logoSettings.logoX / 100) * canvas.width;
            const ly = (logoSettings.logoY / 100) * canvas.height;
            const dx = lx - w / 2;
            const dy = ly - h / 2;
            const padding = 10;
            if (x >= dx - padding && x <= dx + w + padding && y >= dy - padding && y <= dy + h + padding) {
                foundHoverId = 'logo';
            }
        }

        if (foundHoverId !== window.hoveredItem) {
            window.hoveredItem = foundHoverId;
            canvas.style.cursor = foundHoverId ? 'pointer' : 'default';
            window.refreshPreview();
        }
    }
}

function handlePointerUp() {
    draggingItem = null;
    document.getElementById('dragOverlay').style.display = 'none';
    if (isDraggingBg) {
        isDraggingBg = false;
        document.getElementById('dragOverlay').style.display = 'none';
    }
    canvas.style.cursor = 'default';
    window.hoveredItem = null;
    
    // Crucial: refresh after resetting draggingItem to ensure final validation check
    // and to hide the safety margin border if it was only shown during drag
    if (window.refreshPreview) window.refreshPreview();
}


// --------------------------------------------------
// EVENT LISTENERS
// --------------------------------------------------

window.formatStateCache = {};
let previousFormatBasis = resolutions[socialFormat?.value]?.aspectRatio || socialFormat?.value;

socialFormat?.addEventListener('change', () => {
    const newFormatId = socialFormat.value;
    
    if (!GateKeeper.checkResolution(newFormatId)) {
        GateKeeper.notifyPro('Resoluções de Alta Qualidade');
        // Reset to a safe default if not allowed
        socialFormat.value = 'v_nhd';
        return;
    }

    const newFormatBasis = resolutions[newFormatId]?.aspectRatio || newFormatId;

    // 1. Save current state to cache using aspect ratio as key
    if (previousFormatBasis) {
        window.formatStateCache[previousFormatBasis] = collectFullFormatState();
    }

    // 2. Load from cache OR Apply Defaults
    if (window.formatStateCache[newFormatBasis]) {
        applyFullFormatState(window.formatStateCache[newFormatBasis]);
    } else {
        // First time in this aspect ratio: apply standard defaults
        applyInitialFormatting(['texts', 'logo', 'captions', 'waveform']);
    }

    previousFormatBasis = newFormatBasis;
    refreshPreview();
});

// Apply 9:16 Defaults on Load
document.addEventListener('DOMContentLoaded', () => {
    applyInitialFormatting(['texts', 'logo', 'captions', 'waveform']);
});
if (document.readyState === 'complete' || document.readyState === 'interactive') {
    applyInitialFormatting(['texts', 'logo', 'captions', 'waveform']);
}

function collectFullFormatState() {
    const state = {
        ids: {},
        design: JSON.parse(JSON.stringify(window.textDesignState || {}))
    };

    // Collect all inputs that applyInitialFormatting targets
    const sections = ['texts', 'logo', 'captions', 'waveform', 'stamps']; // Matching DEFAULT_FORMATS categories
    Object.values(window.DEFAULT_FORMATS).forEach(fmt => {
        sections.forEach(sec => {
            if (fmt[sec]) {
                Object.keys(fmt[sec]).forEach(id => {
                    const el = document.getElementById(id);
                    if (el) {
                        state.ids[id] = el.type === 'checkbox' ? el.checked : el.value;
                    }
                });
            }
        });
    });

    return state;
}

function applyFullFormatState(state) {
    if (!state) return;

    // Restore raw input values
    Object.keys(state.ids).forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            if (el.type === 'checkbox') {
                el.checked = state.ids[id];
            } else {
                let val = state.ids[id];
                // Migration: If activeWordFontSize is a small decimal (old format), convert to integer
                if (id === 'activeWordFontSize' && val < 10) {
                    val = Math.round(val * 100);
                }
                el.value = val;
            }
            el.dispatchEvent(new Event('input', { bubbles: true }));
            el.dispatchEvent(new Event('change', { bubbles: true }));

            // Sync spans
            const span = document.getElementById(id + 'Val');
            if (span) {
                // We'll let applyInitialFormatting logic or refreshPreview handle span updates if needed, 
                // but let's be explicit for common ones
                updateValueSpan(id, el.value);
            }
        }
    });

    // Restore Design State (Shadow/Stroke)
    if (state.design) {
        window.textDesignState = JSON.parse(JSON.stringify(state.design));
    }
}

function updateValueSpan(id, value) {
    const span = document.getElementById(id + 'Val');
    if (!span) return;
    let unit = '';
    let displayValue = value;

    if (id.toLowerCase().includes('fontsize') || id.toLowerCase().includes('borderwidth') || id.toLowerCase().includes('shadowblur') || id === 'waveformHeight' || id === 'activeWordFontSize') {
        unit = 'px';
    } else if (id === 'captionLineSpacingSlider' || id === 'captionWordSpacingSlider') {
        displayValue = (value / 100).toFixed(2);
        unit = '';
    } else if (id.toLowerCase().includes('slider') || id === 'logoScale' || id === 'logoRadius' || id === 'logoX' || id === 'logoY' || id === 'logoOpacity' || id === 'logoBorderOpacity' || id === 'waveformWidth') {
        unit = '%';
    } else if (id === 'avatarNameMargin' || id === 'logoFloatIntensity') {
        unit = 'x';
    } else if (id === 'activeWordAnimSpeed') {
        unit = 's';
    }
    span.innerText = displayValue + unit;
}

// Phone Initialization
initPhone('telefone');
telefoneInput?.addEventListener('countryChange', refreshPreview);

// Helper to load Google Fonts dynamically
function loadGoogleFont(fontName) {
    if (!fontName) return;

    // Web safe fonts or already loaded
    if (['Arial', 'Impact', 'Comic Sans MS', 'Times New Roman', 'Georgia', 'Outfit'].includes(fontName)) {
        if (typeof refreshPreview === 'function') refreshPreview();
        return;
    }

    const fontId = 'google-font-' + fontName.replace(/\s+/g, '-').toLowerCase();

    const triggerRefresh = () => {
        const refresh = window.refreshPreview || refreshPreview;
        if ('fonts' in document) {
            document.fonts.load(`16px "${fontName}"`).finally(() => {
                if (typeof refresh === 'function') refresh();
            });
        } else {
            if (typeof refresh === 'function') refresh();
        }
    };

    if (document.getElementById(fontId)) {
        triggerRefresh();
        return;
    }

    const link = document.createElement('link');
    link.id = fontId;
    link.rel = 'stylesheet';
    link.href = `https://fonts.googleapis.com/css2?family=${fontName.replace(/\s+/g, '+')}:wght@400;700&display=swap`;

    link.onload = () => {
        setTimeout(triggerRefresh, 50);
    };

    link.onerror = () => {
        // Fallback if the strict weight query fails
        link.href = `https://fonts.googleapis.com/css2?family=${fontName.replace(/\s+/g, '+')}&display=swap`;
        link.onload = triggerRefresh;
    };

    document.head.appendChild(link);
}

// Preload all Google Fonts in background to ensure zero-latency font switching
function preloadGoogleFonts() {
    const googleFonts = [
        'Outfit', 'Roboto', 'Open Sans', 'Montserrat', 'Poppins', 'Lato', 'Raleway', 'Nunito',
        'Ubuntu', 'Rubik', 'Work Sans', 'Quicksand', 'Barlow', 'Exo 2', 'Josefin Sans',
        'Cabin', 'Comfortaa', 'Oswald', 'Bebas Neue', 'Anton', 'Archivo Black', 'Righteous',
        'Russo One', 'Teko', 'Fredoka One', 'Bangers', 'Permanent Marker', 'Playfair Display',
        'Merriweather', 'Abril Fatface', 'Cinzel', 'Bitter', 'PT Sans', 'Lobster',
        'Pacifico', 'Dancing Script'
    ];

    // Construct one single giant URL to fetch all fonts in one hit
    const families = googleFonts.map(font => `family=${font.replace(/\s+/g, '+')}:wght@400;700`).join('&');
    const url = `https://fonts.googleapis.com/css2?${families}&display=swap`;

    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = url;
    document.head.appendChild(link);
    console.log('[PRO] Background font preloading initiated.');
}

// Listeners for real-time preview updates
[
    hitTextInput, showHitText, document.getElementById('hitTextFontSize'),
    musicNameInput, showMusicName, document.getElementById('musicNameFontSize'),
    phoneTextPrefix, showPhoneText, document.getElementById('phoneTextFontSize'),
    telefoneInput,
    compositoresInput, showComposersText, document.getElementById('composersFontSize'),
    textInput,
    document.getElementById('textVisibilityDuration'),
    document.getElementById('entranceAnimation'),
    document.getElementById('exitAnimation'),
    document.getElementById('textFont'),
    document.getElementById('socialFormat'),
    document.getElementById('audioInput'),
    document.getElementById('captionWordSpacingSlider'),
    document.getElementById('hitTextColor'),
    document.getElementById('musicNameColor'),
    document.getElementById('phoneColor'),
    document.getElementById('composersColor'),
    document.getElementById('avatarBorderColor'),
    document.getElementById('avatarBorderWidth'),
    document.getElementById('avatarShadowColor'),
    document.getElementById('avatarShadowBlur'),
    document.getElementById('avatarNameMargin'),
    document.getElementById('avatarSizeMultiplier'),
    document.getElementById('composersYSlider'),
    document.getElementById('hitTextYSlider'),
    document.getElementById('musicNameYSlider'),
    document.getElementById('phoneTextYSlider'),
    document.getElementById('showComposerAvatars'),
    document.getElementById('templateBgExposure'),
    document.getElementById('templateBgContrast'),
    document.getElementById('templateBgSaturation'),
    document.getElementById('templateBgTemp'),
    document.getElementById('templateBgTint'),
    document.getElementById('templateBgHighlights'),
    document.getElementById('templateBgShadows'),
    document.getElementById('templateBgSmoothIntensity'),
    document.getElementById('templateBgSmoothMove'),
    document.getElementById('templateBgOffsetX'),
    document.getElementById('templateBgOffsetY'),
    document.getElementById('templateBgRotation')
].forEach(el => {
    if (el) {
        const eventType = (el.type === 'checkbox' || el.tagName === 'SELECT') ? 'change' : 'input';
        el.addEventListener(eventType, () => {
            if (el.id === 'textFont') loadGoogleFont(el.value);

            if (el.id === 'templateBgSmoothMove' && el.checked) {
                if (typeof startLiveBgLoop === 'function') {
                    startLiveBgLoop();
                }
            }

            // Update value visualizer if exists
            const valSpan = document.getElementById(el.id + 'Val');
            if (valSpan) valSpan.innerText = el.value;
            refreshPreview();
        });
    }
});

// Preload fonts ONCE outside the loop for performance
preloadGoogleFonts();

// Composer List Logic
const btnAddComposer = document.getElementById('btnAddComposer');
const composerList = document.getElementById('composerList');

function createComposerItem(initialData = null) {
    const currentCount = document.querySelectorAll('.composer-item').length;
    if (!GateKeeper.canAddComposer(currentCount)) return;

    if (!composerList) return;
    const item = document.createElement('div');
    item.className = 'composer-item';

    const defaultAvatar = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23cbd5e1'%3E%3Cpath d='M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 3c1.66 0 3 1.34 3 3s-1.34 3-3 3-3-1.34-3-3 1.34-3 3-3zm0 14.2c-2.5 0-4.71-1.28-6-3.22.03-1.99 4-3.08 6-3.08s5.97 1.09 6 3.08c-1.29 1.94-3.5 3.22-6 3.22z'/%3E%3C/svg%3E";
    
    const photo = initialData?.photo || defaultAvatar;
    const name = initialData?.name || "Nome Artístico";

    item.innerHTML = `
        <div class="composer-drag-handle">
            <i class="fas fa-grip-vertical" style="opacity: 0.5;"></i>
        </div>
        <div class="avatar-upload-wrapper">
            <img src="${photo}" class="avatar-preview" style="cursor: default !important; pointer-events: none; border: none; background: #eaeff5;">
            <div class="avatar-action-btn avatar-paste-btn" title="Colar Imagem" style="background: #e67e22; left: -8px; bottom: 0;">
                <i class="fas fa-clipboard"></i>
            </div>
            <div class="avatar-action-btn avatar-camera-btn" title="Escolher Imagem" style="background: #e67e22; right: -8px; bottom: 0;">
                <i class="fas fa-camera"></i>
            </div>
            <input type="file" class="avatar-input d-none" accept="image/*" style="display: none !important; visibility: hidden; width: 0; height: 0;">
        </div>
        <div style="flex: 1;">
            <input type="text" class="form-control custom-input composer-name-input" placeholder="Nome Artístico" value="${name}" 
                style="border: 1.5px solid #edf2f7 !important; border-radius: 12px !important; padding: 12px 18px !important; font-size: 15px !important; font-weight: 600 !important; height: 50px;">
        </div>
        <button type="button" class="btn-remove-composer" title="Remover" style="margin-left: auto;">
            <i class="fas fa-trash-alt"></i>
        </button>
    `;

    // ... (rest of the internal logic remains same)
    const input = item.querySelector('.avatar-input');
    const preview = item.querySelector('.avatar-preview');
    const cameraBtn = item.querySelector('.avatar-camera-btn');
    const pasteBtn = item.querySelector('.avatar-paste-btn');

    cameraBtn.addEventListener('click', () => {
        input.click();
    });

    pasteBtn.addEventListener('click', async () => {
        try {
            const clipboardItems = await navigator.clipboard.read();
            for (const clipboardItem of clipboardItems) {
                const imageTypes = clipboardItem.types.filter(type => type.startsWith('image/'));
                if (imageTypes.length > 0) {
                    const blob = await clipboardItem.getType(imageTypes[0]);
                    const reader = new FileReader();
                    reader.onload = (re) => {
                        if (window.openAvatarCropModal) {
                            window.openAvatarCropModal(re.target.result, (croppedUrl) => {
                                preview.src = croppedUrl;
                                window.refreshPreview ? window.refreshPreview() : refreshPreview();
                            });
                        } else {
                            preview.src = re.target.result;
                            window.refreshPreview ? window.refreshPreview() : refreshPreview();
                        }
                    };
                    reader.readAsDataURL(blob);
                    return;
                }
            }
            if (window.Swal) {
                Swal.fire({
                    icon: 'warning',
                    title: 'Nenhuma Imagem Encontrada',
                    text: 'Nenhuma imagem foi encontrada na sua área de transferência. Tire um print ou copie uma imagem antes de usar este botão.'
                });
            } else {
                alert('Nenhuma imagem encontrada na área de transferência. Copie uma imagem primeiro.');
            }
        } catch (err) {
            console.error('Falha ao ler da área de transferência:', err);
            if (window.Swal) {
                Swal.fire({
                    icon: 'error',
                    title: 'Falha de Permissão',
                    text: 'Não foi possível acessar a área de transferência. Verifique se o navegador possui permissões.'
                });
            } else {
                alert('Não foi possível acessar a área de transferência do sistema.');
            }
        }
    });

    input.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (re) => {
                if (window.openAvatarCropModal) {
                    window.openAvatarCropModal(re.target.result, (croppedUrl) => {
                        preview.src = croppedUrl;
                        window.refreshPreview ? window.refreshPreview() : refreshPreview();
                    });
                } else {
                    preview.src = re.target.result;
                    window.refreshPreview ? window.refreshPreview() : refreshPreview();
                }
                // Reset so the same file can be chosen again
                input.value = '';
            };
            reader.readAsDataURL(file);
        }
    });

    item.querySelector('.composer-name-input').addEventListener('input', () => window.refreshPreview ? window.refreshPreview() : refreshPreview());
    item.querySelector('.btn-remove-composer').addEventListener('click', () => {
        item.remove();
        window.refreshPreview ? window.refreshPreview() : refreshPreview();
    });

    if (typeof Sortable !== 'undefined' && composerList && !composerList.dataset.sortableInitialized) {
        new Sortable(composerList, {
            handle: '.composer-drag-handle',
            animation: 150,
            ghostClass: 'sortable-ghost',
            onEnd: function () {
                window.refreshPreview ? window.refreshPreview() : refreshPreview();
            }
        });
        composerList.dataset.sortableInitialized = 'true';
    }

    composerList.appendChild(item);
    window.refreshPreview ? window.refreshPreview() : refreshPreview();
}

btnAddComposer?.addEventListener('click', () => createComposerItem());

window.addEventListener('load', () => {
    if (composerList && composerList.children.length === 0) {
        const initialData = (window.hmUserPhoto || window.hmUserArtName) 
            ? { photo: window.hmUserPhoto, name: window.hmUserArtName } 
            : null;
        createComposerItem(initialData);
    }

    // Initial label check for Composer Avatars toggle
    // Avatars toggle logic
    const toggleAvatars = document.getElementById('showComposerAvatars');
    const labelAvatars = document.querySelector('label[for="showComposerAvatars"]');
    if (toggleAvatars && labelAvatars) {
        labelAvatars.innerText = toggleAvatars.checked ? "Ocultar Fotos" : "Mostrar Fotos";
        toggleAvatars.addEventListener('change', (e) => {
            labelAvatars.innerText = e.target.checked ? "Ocultar Fotos" : "Mostrar Fotos";
            refreshPreview();
        });
    }

    // New Captions UI Listeners
    document.getElementById('captionFontFamily')?.addEventListener('change', (e) => {
        if (typeof loadGoogleFont === 'function') loadGoogleFont(e.target.value);
        refreshPreview();
    });
    document.getElementById('captionColor')?.addEventListener('input', refreshPreview);
    document.getElementById('captionBold')?.addEventListener('change', refreshPreview);
    document.getElementById('captionTextCase')?.addEventListener('change', refreshPreview);
    document.querySelectorAll('input[name="captionDisplayFormat"]').forEach(rad => {
        rad.addEventListener('change', () => {
            const format = document.querySelector('input[name="captionDisplayFormat"]:checked')?.value;
            // v1.270: Automatically trigger normalization when switching to Full mode
            if (format === 'full') {
                window.normalizeLetraCompleta?.(true); // silent=true to avoid double Swal
            }

            refreshPreview();
        });
    });

    // Active Word Style Listeners
    ['activeWordBorderColor', 'activeWordBgColor', 'activeWordFontColor', 'activeWordShadowColor', 'activeWordBorderStyle', 'activeWordEntrance', 'activeWordPadding'].forEach(id => {
        document.getElementById(id)?.addEventListener('input', refreshPreview);
        document.getElementById(id)?.addEventListener('change', refreshPreview);
    });

    ['activeWordBorderWidth', 'activeWordFontSize', 'activeWordAnimSpeed', 'activeWordPadding'].forEach(id => {
        document.getElementById(id)?.addEventListener('input', (e) => {
            const valSpan = document.getElementById(id + 'Val');
            if (valSpan) {
                if (id === 'activeWordFontSize') valSpan.innerText = e.target.value + 'px';
                else if (id === 'activeWordAnimSpeed') valSpan.innerText = e.target.value + 's';
                else valSpan.innerText = e.target.value;
            }
            refreshPreview();
        });
    });

    const captionFontSizeSlider = document.getElementById('captionFontSize');
    if (captionFontSizeSlider) {
        captionFontSizeSlider.addEventListener('input', (e) => {
            document.getElementById('captionFontSizeVal').innerText = e.target.value + 'px';
            refreshPreview();
        });
    }

    // Capture Visibility Toggle
    const showCaptionsToggle = document.getElementById('showCaptions');
    const captionVisibilityLabel = document.getElementById('captionVisibilityLabel');
    const templateToggleBtn = document.getElementById('templateToggleCaptionsBtn');

    function updateCaptionVisibilityUI(isVisible) {
        if (captionVisibilityLabel) {
            captionVisibilityLabel.innerText = isVisible ? "Exibir" : "Ocultar";
        }
        if (templateToggleBtn) {
            templateToggleBtn.innerHTML = isVisible ? '<i class="fas fa-eye"></i> <span>Exibir</span>' : '<i class="fas fa-eye-slash"></i> <span>Ocultar</span>';
        }
        if (showCaptionsToggle) {
            showCaptionsToggle.checked = isVisible;
        }
        refreshPreview();
    }

    if (showCaptionsToggle) {
        showCaptionsToggle.addEventListener('change', (e) => {
            updateCaptionVisibilityUI(e.target.checked);
        });
    }

    if (showComposersText) {
        showComposersText.addEventListener('change', function() {
            const label = document.getElementById('composersVisibilityLabel');
            if (label) label.innerText = this.checked ? 'Exibir' : 'Ocultar';
        });
    }

    if (templateToggleBtn) {
        templateToggleBtn.addEventListener('click', () => {
            const isVisible = showCaptionsToggle ? showCaptionsToggle.checked : true;
            updateCaptionVisibilityUI(!isVisible);
        });
    }

    const captionsYSlider = document.getElementById('captionsYSlider');
    if (captionsYSlider) {
        captionsYSlider.addEventListener('input', (e) => {
            if (window.updateCaptionsYUI) {
                window.updateCaptionsYUI(e.target.value);
            }
        });
    }

    // Dynamic Labels for Permanent Toggles (Fixar)
    const permanentToggles = [
        { id: 'hitTextPermanent', labelId: 'hitTextPermanentLabel' },
        { id: 'musicNamePermanent', labelId: 'musicNamePermanentLabel' },
        { id: 'phonePermanent', labelId: 'phonePermanentLabel' },
        { id: 'composersPermanent', labelId: 'composersPermanentLabel' }
    ];

    permanentToggles.forEach(toggleInfo => {
        const toggle = document.getElementById(toggleInfo.id);
        const label = document.getElementById(toggleInfo.labelId);
        if (toggle && label) {
            // Initial state
            label.innerText = toggle.checked ? "Fixar" : "Ocultar";

            toggle.addEventListener('change', (e) => {
                label.innerText = e.target.checked ? "Fixar" : "Ocultar";
                refreshPreview();
            });
        }
    });

    // --- ADVANCED CAPTIONS EDITOR PRO (Fases 5-8) ---
    const modal = document.getElementById('captionsEditorModal');
    const editorContent = document.getElementById('editorContent');
    const editorAudioRef = document.getElementById('editorAudioRef');

    // Open Modal
    const openCaptionEditor = () => {
        const hasData = captionsState.phrases.length > 0 || captionsState.words.length > 0 || captionsState.full.length > 0;
        if (!hasData) return showSwal("Nenhuma legenda gerada para editar!", "info");

        // Setup Audio reference
        const audioInput = document.getElementById('audioInput');
        if (audioInput?.files?.[0]) {
            editorAudioRef.src = URL.createObjectURL(audioInput.files[0]);
        }

        modal.style.display = 'block';

        // Match editor mode with dashboard format
        const dashboardFormat = document.querySelector('input[name="captionDisplayFormat"]:checked')?.value || 'phrases';
        currentEditorMode = dashboardFormat;

        modal.querySelectorAll('.tab-item').forEach(t => t.classList.remove('active'));
        modal.querySelector(`[data-mode="${currentEditorMode}"]`)?.classList.add('active');

        renderEditorItems();
    };

    document.getElementById('editCaptionsBtn')?.addEventListener('click', openCaptionEditor);
    document.getElementById('templateEditCaptionsBtn')?.addEventListener('click', openCaptionEditor);

    // Close Modal
    modal.querySelector('.close-editor')?.addEventListener('click', () => {
        modal.style.display = 'none';
        editorAudioRef.pause();
        editorAudioRef.src = '';
    });

    // Tab Switching
    modal.querySelectorAll('.tab-item').forEach(tab => {
        tab.addEventListener('click', () => {
            modal.querySelectorAll('.tab-item').forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            currentEditorMode = tab.dataset.mode;
            renderEditorItems();
        });
    });

    function renderEditorItems() {
        editorContent.innerHTML = '';
        const data = captionsState[currentEditorMode] || [];

        if (currentEditorMode === 'phrases') {
            const header = document.createElement('div');
            header.className = 'd-flex justify-content-between align-items-center mb-3 px-2';
            header.innerHTML = `
                <strong style="font-size: 13px; color: #1e293b;">Lista de Frases</strong>
                <button class="btn btn-sm" style="background: #f0f9ff; color: #0369a1; border: 1px solid #bae6fd; font-size: 11px; font-weight: 600;" onclick="window.syncFirstPhrase()">
                    <i class="fas fa-sync-alt mr-1"></i> Sincronizar Início
                </button>
            `;
            editorContent.appendChild(header);

            data.forEach((cap, idx) => {
                const start = parseFloat(cap.startTime) || 0;
                const end = parseFloat(cap.endTime) || 0;

                const item = document.createElement('div');
                item.className = 'caption-edit-item';
                item.innerHTML = `
                    <div class="edit-field-group">
                        <label class="edit-label">Início (s)</label>
                        <input type="text" class="edit-input start-time" value="${start.toFixed(3)}" data-idx="${idx}">
                    </div>
                    <div class="edit-field-group">
                        <label class="edit-label">Fim (s)</label>
                        <input type="text" class="edit-input end-time" value="${end.toFixed(3)}" data-idx="${idx}">
                    </div>
                    <div class="edit-field-group">
                        <label class="edit-label">Verso / Linha</label>
                        <input type="text" class="edit-input phrase-text" value="${cap.text || ''}" data-idx="${idx}">
                    </div>
                `;
                editorContent.appendChild(item);
            });
        }
        else if (currentEditorMode === 'words') {
            data.forEach((cap, fIdx) => {
                const phraseSection = document.createElement('div');
                phraseSection.className = 'mb-4';

                const phraseStart = parseFloat(cap.startTime) || 0;
                const phraseEnd = parseFloat(cap.endTime) || 0;

                phraseSection.innerHTML = `<div class="d-flex align-items-center gap-2 mb-2">
                    <strong style="font-size: 11px; color: #64748b; text-transform: uppercase;">Frase ${fIdx + 1}</strong>
                    <button class="btn btn-sm py-0 px-2" style="font-size: 10px; background: #fffbeb; color: #b45309; border: 1px solid #fde68a;" onclick="window.playSegment(${phraseStart}, ${phraseEnd})">Ouvir</button>
                </div>`;

                const wordsGrid = document.createElement('div');
                wordsGrid.className = 'words-grid';

                (cap.words || []).forEach((word, wIdx) => {
                    const wStart = parseFloat(word.start) || 0;
                    const wEnd = parseFloat(word.end) || 0;

                    const wCard = document.createElement('div');
                    wCard.className = 'word-card';
                    wCard.innerHTML = `
                        <input type="text" class="edit-input word-text" value="${word.text || ''}" data-fidx="${fIdx}" data-widx="${wIdx}">
                        <div class="d-flex gap-1 mt-2">
                            <input type="text" class="edit-input py-1 px-1 text-center word-start" style="font-size: 9px;" value="${wStart.toFixed(2)}" data-fidx="${fIdx}" data-widx="${wIdx}">
                            <input type="text" class="edit-input py-1 px-1 text-center word-end" style="font-size: 9px;" value="${wEnd.toFixed(2)}" data-fidx="${fIdx}" data-widx="${wIdx}">
                        </div>
                        <button class="word-play-btn" onclick="window.playSegment(${wStart}, ${wEnd})">Ouvir</button>
                    `;
                    wordsGrid.appendChild(wCard);
                });

                phraseSection.appendChild(wordsGrid);
                editorContent.appendChild(phraseSection);
            });
        }
        else if (currentEditorMode === 'full') {
            // Join everything into a single line first
            const fullTextContent = data.map(c => c.text).join(' ');

            // Apply line break before EACH uppercase letter (except at the very start)
            const structuredText = fullTextContent.split('').map((char, i) => {
                if (i > 0 && char === char.toUpperCase() && char !== ' ' && /[A-Z]/.test(char)) {
                    return '\n' + char;
                }
                return char;
            }).join('').replace(/\s*\n\s*/g, '\n').trim();

            const item = document.createElement('div');
            item.style.height = '100%';
            item.innerHTML = `
                <div class="edit-field-group" style="height: 100%;">
                    <label class="edit-label d-flex align-items-center justify-content-between">
                        <span>Estrutura de Letra Inteira</span>
                        <i class="fas fa-copy" style="cursor: pointer; font-size: 14px;" title="Copiar Letra" onclick="window.copyLyricsToClipboard(this)"></i>
                    </label>
                    <textarea class="edit-input full-text-editor" style="height: 400px; font-family: monospace; line-height: 1.6;">${structuredText}</textarea>
                </div>
            `;
            editorContent.appendChild(item);
        }
    }

    // Helper for copying lyrics
    window.copyLyricsToClipboard = (icon) => {
        const textarea = document.querySelector('.full-text-editor');
        if (!textarea) return;

        navigator.clipboard.writeText(textarea.value).then(() => {
            if (icon) {
                const originalClass = icon.className;
                icon.className = 'fas fa-check text-success';
                setTimeout(() => {
                    icon.className = originalClass;
                }, 2000);
            }
        });
    };


    // Helper for playing specific audio bits
    window.playSegment = (start, end) => {
        editorAudioRef.currentTime = start;
        editorAudioRef.play();
        const checkEnd = () => {
            if (editorAudioRef.currentTime >= end) {
                editorAudioRef.pause();
                editorAudioRef.removeEventListener('timeupdate', checkEnd);
            }
        };
        editorAudioRef.addEventListener('timeupdate', checkEnd);
    };

    // Sync First Phrase Helper
    window.syncFirstPhrase = async () => {
        const { value: startTime } = await Swal.fire({
            title: 'Sincronizar Início',
            text: 'Defina o tempo de início da primeira frase (ex: 14). Todas as outras serão deslocadas proporcionalmente.',
            input: 'number',
            inputAttributes: { step: '0.1' },
            inputValue: 14,
            showCancelButton: true,
            confirmButtonText: 'Sincronizar'
        });

        if (startTime !== undefined && startTime !== null) {
            const data = captionsState[currentEditorMode] || [];
            const offset = parseFloat(startTime) - (data[0]?.startTime || 0);
            data.forEach(cap => {
                cap.startTime = Math.max(0, cap.startTime + offset);
                cap.endTime = Math.max(0, cap.endTime + offset);
                (cap.words || []).forEach(w => {
                    w.start = Math.max(0, (w.start || 0) + offset);
                    w.end = Math.max(0, (w.end || 0) + offset);
                });
            });
            renderEditorItems();
            Swal.fire({ icon: 'success', title: 'Sincronizado!', text: `Legendas deslocadas em ${offset.toFixed(2)}s.`, timer: 1500, showConfirmButton: false });
        }
    };

    // Normalization Logic (Corrects line breaks for Letra Completa mode)
    window.normalizeLetraCompleta = (silent = false) => {
        const sourceData = (captionsState.phrases && captionsState.phrases.length > 0) ? captionsState.phrases : captionsState.words;
        if (!sourceData || sourceData.length === 0) {
            if (!silent) showSwal("Gerar as legendas primeiro para poder normatizar!", "info");
            return;
        }

        // Join everything into a single line first
        const fullTextContent = sourceData.map(c => c.text).join(' ');

        // Apply line break before EACH uppercase letter (except at the very start)
        // This is the core "normatização" rule to structure text into verses
        const structuredText = fullTextContent.split('').map((char, i) => {
            if (i > 0 && char === char.toUpperCase() && char !== ' ' && /[A-Z]/.test(char)) {
                return '\n' + char;
            }
            return char;
        }).join('').replace(/\s*\n\s*/g, '\n').trim();

        const newLines = structuredText.split('\n').filter(l => l.trim());
        const totalDuration = audioBuffer?.duration || 10;

        const allSourceWords = sourceData.flatMap(c => c.words || []);
        let currentWordIndex = 0;

        // Populate captionsState.full with normalized lines, preserving word timestamps for Active Style!
        captionsState.full = newLines.map((line, i) => {
            const lineWordsCount = line.split(/\s+/).filter(w => w.trim().length > 0).length;
            const lineWords = allSourceWords.slice(currentWordIndex, currentWordIndex + lineWordsCount);
            currentWordIndex += lineWordsCount;

            let startTime = (i / newLines.length) * totalDuration;
            let endTime = ((i + 1) / newLines.length) * totalDuration;

            // If we successfully mapped words, use their exact timestamps!
            if (lineWords.length > 0) {
                startTime = lineWords[0].start;
                endTime = lineWords[lineWords.length - 1].end;
            }

            return {
                text: line,
                startTime: startTime,
                endTime: endTime,
                words: lineWords
            };
        });

        // Sync main textInput for engine compatibility
        textInput.value = captionsState.full.map(c => c.text).join('\n');

        // Force switch to 'full' (Letra Completa) mode in the UI if not already selected
        const radioFull = document.querySelector('input[name="captionDisplayFormat"][value="full"]');
        if (radioFull && !radioFull.checked) {
            radioFull.checked = true;
            radioFull.dispatchEvent(new Event('change'));
        }

        // Ensure editor button is visible since we now have valid caption state
        const editBtnWrapper = document.getElementById('editBtnWrapper');
        if (editBtnWrapper) {
            const genBtnWrapper = document.getElementById('generateBtnWrapper');
            if (genBtnWrapper) genBtnWrapper.className = 'col-6';
            editBtnWrapper.className = 'col-6';
            editBtnWrapper.style.display = 'block';
        }

        refreshPreview();

        if (!silent) {
            Swal.fire({
                icon: 'success',
                title: 'Normatizado!',
                text: 'As legendas foram organizadas por versos.',
                timer: 2000,
                showConfirmButton: false,
                toast: true,
                position: 'top-end'
            });
        }
    };

    /**
     * Synchronizes individual words with the edited text to preserve animations.
     * Redistributes the phrase duration among the new words if the text changed.
     */
    function syncWordsWithText(captionObj) {
        const newWordsTexts = captionObj.text.split(/\s+/).filter(w => w.trim().length > 0);
        const oldWords = captionObj.words || [];

        // If the number of words is the same, we simply update the text but keep the timing
        if (newWordsTexts.length === oldWords.length) {
            captionObj.words = oldWords.map((oldW, i) => ({
                ...oldW,
                text: newWordsTexts[i]
            }));
            return;
        }

        // If the number of words changed, we must redistribute the duration
        const duration = captionObj.endTime - captionObj.startTime;
        const wordDuration = duration / newWordsTexts.length;

        captionObj.words = newWordsTexts.map((wordText, i) => ({
            text: wordText,
            start: captionObj.startTime + (i * wordDuration),
            end: captionObj.startTime + ((i + 1) * wordDuration)
        }));
    }

    // Save Logic
    document.getElementById('saveCaptionsBtn')?.addEventListener('click', () => {
        if (currentEditorMode === 'phrases') {
            const items = editorContent.querySelectorAll('.caption-edit-item');
            captionsState.phrases = Array.from(items).map(item => {
                const idx = item.querySelector('.phrase-text').dataset.idx;
                return {
                    startTime: parseFloat(item.querySelector('.start-time').value),
                    endTime: parseFloat(item.querySelector('.end-time').value),
                    text: item.querySelector('.phrase-text').value,
                    words: captionsState.phrases[idx]?.words || [] // Preserve existing words
                };
            });
        } else if (currentEditorMode === 'words') {
            // Update words first
            const wordInputs = editorContent.querySelectorAll('.word-text');
            wordInputs.forEach(input => {
                const fIdx = input.dataset.fidx;
                const wIdx = input.dataset.widx;
                const parent = input.closest('.word-card');
                if (captionsState.words[fIdx] && captionsState.words[fIdx].words[wIdx]) {
                    captionsState.words[fIdx].words[wIdx].text = input.value;
                    captionsState.words[fIdx].words[wIdx].start = parseFloat(parent.querySelector('.word-start').value);
                    captionsState.words[fIdx].words[wIdx].end = parseFloat(parent.querySelector('.word-end').value);

                    // Update combined phrase text
                    captionsState.words[fIdx].text = captionsState.words[fIdx].words.map(w => w.text).join(' ');
                }
            });
        } else if (currentEditorMode === 'full') {
            const editorEl = editorContent.querySelector('.full-text-editor');
            if (editorEl) {
                const fullText = editorEl.value;
                const newLines = fullText.split('\n').filter(l => l.trim());

                if (newLines.length !== captionsState.full.length) {
                    const totalDuration = audioBuffer?.duration || 10;
                    captionsState.full = newLines.map((line, i) => {
                        const obj = {
                            text: line,
                            startTime: (i / newLines.length) * totalDuration,
                            endTime: ((i + 1) / newLines.length) * totalDuration,
                            words: []
                        };
                        syncWordsWithText(obj);
                        return obj;
                    });
                } else {
                    newLines.forEach((line, i) => {
                        captionsState.full[i].text = line;
                        syncWordsWithText(captionsState.full[i]);
                    });
                }
            }
        }

        // Final sync for all modes to ensure words are updated
        captionsState[currentEditorMode].forEach(syncWordsWithText);

        textInput.value = captionsState[currentEditorMode].map(c => c.text).join('\n');

        // Update Dashboard radio button to match saved mode
        const radio = document.querySelector(`input[name="captionDisplayFormat"][value="${currentEditorMode}"]`);
        if (radio) radio.checked = true;

        // modal.style.display = 'none'; // User wants to remain on the same tab
        editorAudioRef.pause();
        refreshPreview();

        // Sync with Auto Scenes by dispatching the event the Blade listens to
        document.dispatchEvent(new CustomEvent('subtitlesLoaded', {
            detail: captionsState[currentEditorMode]
        }));

        Swal.fire({
            icon: 'success',
            title: 'Salvo!',
            text: 'Legendas atualizadas no vídeo.',
            timer: 1500,
            showConfirmButton: false,
            toast: true,
            position: 'top-end'
        });
    });

    // Restore Original
    document.getElementById('restoreOriginalBtn')?.addEventListener('click', async () => {
        const result = await Swal.fire({
            title: 'Restaurar Original?',
            text: 'Isso irá descartar todas as suas alterações manuais nas legendas.',
            icon: 'warning',
            showCancelButton: true,
            cancelButtonText: 'Cancelar'
        });

        if (result.isConfirmed) {
            // Restore from the actual audio file again or stored backup if we had one
            // Simplest way: trigger the transcription
            captionsState = { phrases: [], words: [], full: [] };
            textInput.value = '';

            const edBtnWrapper = document.getElementById('editBtnWrapper');
            if (edBtnWrapper) {
                edBtnWrapper.style.display = 'none';
                edBtnWrapper.className = 'col-6'; // keep as 6 for next time but hidden
            }
            const genBtnWrapper = document.getElementById('generateBtnWrapper');
            if (genBtnWrapper) genBtnWrapper.className = 'col-12';

            modal.style.display = 'none';
            Swal.fire('Restaurado!', 'Clique em "Gerar legenda" para processar novamente.', 'success');
            refreshPreview();
        }
    });

    // Closure on background click
    window.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.style.display = 'none';
            editorAudioRef.pause();
        }
    });

    // ASR Listeners
    document.addEventListener('subtitlesLoaded', (e) => {
        const data = e.detail;

        // Populate all states initially
        captionsState.phrases = JSON.parse(JSON.stringify(data));
        captionsState.words = JSON.parse(JSON.stringify(data));
        captionsState.full = JSON.parse(JSON.stringify(data));

        if (textInput) {
            textInput.value = captionsState.phrases.map(c => c.text).join('\n');
            // Toggle buttons: Split 50% each after finished
            const genBtnWrapper = document.getElementById('generateBtnWrapper');
            if (genBtnWrapper) genBtnWrapper.className = 'col-6';

            const edBtnWrapper = document.getElementById('editBtnWrapper');
            if (edBtnWrapper) {
                edBtnWrapper.className = 'col-6';
                edBtnWrapper.style.display = 'block';
            }

            // Show Template Specific Controls
            const templateControls = document.getElementById('templateCaptionControls');
            if (templateControls) templateControls.style.display = 'block';

            const templateEditBtn = document.getElementById('templateEditCaptionsBtn');
            if (templateEditBtn) templateEditBtn.style.display = 'flex';

            const templateToggleBtn = document.getElementById('templateToggleCaptionsBtn');
            if (templateToggleBtn) templateToggleBtn.style.display = 'flex';

            // Show Main Caption Controls
            const mainCaptionControls = document.getElementById('mainCaptionControls');
            if (mainCaptionControls) mainCaptionControls.style.display = 'block';

            const mainCaptionControlsHr = document.getElementById('mainCaptionControlsHr');
            if (mainCaptionControlsHr) mainCaptionControlsHr.style.display = 'block';

            // Hide placeholder text
            const captionPlaceholderText = document.getElementById('captionPlaceholderText');
            if (captionPlaceholderText) captionPlaceholderText.style.display = 'none';


            Swal.fire({
                title: 'Sucesso!',
                text: 'Legendas geradas com sucesso. Verifique e ajuste se necessário.',
                icon: 'success'
            });

            window.refreshPreview ? window.refreshPreview() : refreshPreview();
        }
    });

    const handleGenerateSubtitles = async (btnElement) => {
        if (window.GateKeeper?.isFree) {
            window.GateKeeper.notifyPro('Legendas do Vídeo');
            return;
        }

        const audioFile = document.getElementById('audioInput')?.files?.[0];
        if (!audioFile) {
            return showSwal("Você primeiro precisa importar um áudio para processar a legenda.", "warning", "#audioInput");
        }

        const originalContent = btnElement.innerHTML;
        const originalBackground = btnElement.style.background;
        try {
            btnElement.disabled = true;
            btnElement.style.background = '#a7d7c1'; // Light green for processing state
            btnElement.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processando legenda...';

            await startSpeechRecognition(null, 0, audioFile);
        } catch (err) {
            console.error("ASR Error:", err);
            showSwal("Erro na transcrição: " + err.message, "error");
        } finally {
            btnElement.disabled = false;
            btnElement.style.background = originalBackground; // Restore original
            btnElement.innerHTML = originalContent;
        }
    };

    document.getElementById('generateSubtitlesBtn')?.addEventListener('click', function () {
        handleGenerateSubtitles(this);
    });

    document.getElementById('templateGenerateCaptionsBtn')?.addEventListener('click', function () {
        handleGenerateSubtitles(this);
    });

    // Invalidate if user types manually (active mode only)
    textInput?.addEventListener('input', () => {
        const format = document.querySelector('input[name="captionDisplayFormat"]:checked')?.value || 'phrases';
        const linesFromTextarea = textInput.value.split('\n').filter(l => l.trim());
        const currentData = captionsState[format] || [];

        if (currentData.length > 0 && linesFromTextarea.length !== currentData.length) {
            captionsState[format] = [];
        }
    });

    // Monitor format changes in main UI to update textarea
    document.querySelectorAll('input[name="captionDisplayFormat"]').forEach(rad => {
        rad.addEventListener('change', (e) => {
            const mode = e.target.value;
            const data = captionsState[mode] || [];
            if (data.length > 0) {
                textInput.value = data.map(c => c.text).join('\n');
            }
            refreshPreview();
        });
    });
});

/**
 * Logo Management Listeners
 */
document.getElementById('logoInput')?.addEventListener('change', function (e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function (event) {
        const img = new Image();
        img.onload = function () {
            logoImage = img;
            const previewImg = document.getElementById('logoPreviewImg');
            if (previewImg) previewImg.src = event.target.result;

            const previewArea = document.getElementById('logoPreviewArea');
            if (previewArea) previewArea.style.display = 'block';

            // Update file name display
            const fileNameDisplay = document.getElementById('logoFileNameDisplay');
            if (fileNameDisplay) fileNameDisplay.innerText = file.name;

            // Auto-open accordion and close others
            const logoAccordion = document.querySelector('.card-logo') || document.querySelector('.accordion-logo');
            if (logoAccordion && !logoAccordion.classList.contains('open')) {
                document.querySelectorAll('.ui-accordion-card').forEach(c => c.classList.remove('open'));
                logoAccordion.classList.add('open');
            }

            window.refreshPreview ? window.refreshPreview() : refreshPreview();
        };
        img.src = event.target.result;
    };
    reader.readAsDataURL(file);
});

document.getElementById('removeLogoBtn')?.addEventListener('click', function () {
    logoImage = null;
    const input = document.getElementById('logoInput');
    if (input) input.value = '';
    const area = document.getElementById('logoPreviewArea');
    if (area) area.style.display = 'none';

    const display = document.getElementById('logoFileNameDisplay');
    if (display) display.innerText = 'Nenhum arquivo escolhido';

    window.refreshPreview ? window.refreshPreview() : refreshPreview();
});

document.getElementById('logoScale')?.addEventListener('input', function (e) {
    logoSettings.logoScale = parseInt(this.value);
    const valEl = document.getElementById('logoScaleVal');
    if (valEl) valEl.innerText = this.value + '%';
    window.refreshPreview ? window.refreshPreview() : refreshPreview();
});

document.getElementById('logoX')?.addEventListener('input', function (e) {
    let val = parseInt(this.value);
    // Manual Snap
    if (Math.abs(val - 50) < 2) {
        val = 50;
        this.value = 50;
    }
    logoSettings.logoX = val;
    const v = document.getElementById('logoXVal');
    if (v) {
        v.innerText = val + '%' + (val === 50 ? ' (CENTRO)' : '');
        v.style.color = val === 50 ? '#3b82f6' : '#d97706';
    }
    window.refreshPreview ? window.refreshPreview() : refreshPreview();
});

document.getElementById('logoY')?.addEventListener('input', function (e) {
    let val = parseInt(this.value);
    // Manual Snap
    if (Math.abs(val - 50) < 2) {
        val = 50;
        this.value = 50;
    }
    logoSettings.logoY = val;
    const v = document.getElementById('logoYVal');
    if (v) {
        v.innerText = val + '%' + (val === 50 ? ' (CENTRO)' : '');
        v.style.color = val === 50 ? '#3b82f6' : '#d97706';
    }
    window.refreshPreview ? window.refreshPreview() : refreshPreview();
});

document.getElementById('logoBorderWidth')?.addEventListener('input', function (e) {
    logoSettings.borderWidth = parseInt(this.value);
    window.refreshPreview ? window.refreshPreview() : refreshPreview();
});

document.getElementById('logoBorderColor')?.addEventListener('input', function (e) {
    logoSettings.borderColor = this.value;
    window.refreshPreview ? window.refreshPreview() : refreshPreview();
});

document.getElementById('logoBorderStyle')?.addEventListener('input', function (e) {
    logoSettings.borderStyle = this.value;
    window.refreshPreview ? window.refreshPreview() : refreshPreview();
});
document.getElementById('logoBorderStyle')?.addEventListener('change', function (e) {
    logoSettings.borderStyle = this.value;
    window.refreshPreview ? window.refreshPreview() : refreshPreview();
});

document.getElementById('logoBorderOpacity')?.addEventListener('input', function (e) {
    logoSettings.borderOpacity = parseInt(this.value) / 100;
    window.refreshPreview ? window.refreshPreview() : refreshPreview();
});

document.getElementById('logoShadowBlur')?.addEventListener('input', function (e) {
    logoSettings.shadowBlur = parseInt(this.value);
    window.refreshPreview ? window.refreshPreview() : refreshPreview();
});

document.getElementById('logoShadowColor')?.addEventListener('input', function (e) {
    logoSettings.shadowColor = this.value;
    window.refreshPreview ? window.refreshPreview() : refreshPreview();
});

document.getElementById('logoRadius')?.addEventListener('input', function (e) {
    if (window.logoSettings) window.logoSettings.radius = parseInt(e.target.value);
    const valEl = document.getElementById('logoRadiusVal');
    if (valEl) valEl.innerText = e.target.value + '%';
    if (window.refreshPreview) window.refreshPreview();
});

document.getElementById('avatarRadius')?.addEventListener('input', function (e) {
    const valEl = document.getElementById('avatarRadiusVal');
    if (valEl) valEl.innerText = e.target.value + '%';
    if (window.refreshPreview) window.refreshPreview();
});

document.getElementById('logoOpacity')?.addEventListener('input', function (e) {
    logoSettings.opacity = parseInt(this.value) / 100;
    const valEl = document.getElementById('logoOpacityVal');
    if (valEl) valEl.innerText = this.value + '%';
    window.refreshPreview ? window.refreshPreview() : refreshPreview();
});

document.getElementById('logoEntrance')?.addEventListener('change', function (e) {
    logoSettings.entrance = this.value;
    window.refreshPreview ? window.refreshPreview() : refreshPreview();
});

document.getElementById('logoExit')?.addEventListener('change', function (e) {
    logoSettings.exit = this.value;
    window.refreshPreview ? window.refreshPreview() : refreshPreview();
});

document.getElementById('logoFloat')?.addEventListener('change', function (e) {
    logoSettings.float = this.checked;
    const controls = document.getElementById('logoFloatControls');
    if (controls) controls.style.opacity = this.checked ? '1' : '0.4';
    window.refreshPreview ? window.refreshPreview() : refreshPreview();
});

document.getElementById('logoFloatIntensity')?.addEventListener('input', function (e) {
    logoSettings.floatIntensity = parseFloat(this.value);
    const valEl = document.getElementById('logoFloatIntensityVal');
    if (valEl) valEl.innerText = this.value + 'x';
    window.refreshPreview ? window.refreshPreview() : refreshPreview();
});
document.getElementById('showLogo')?.addEventListener('change', function (e) {
    logoSettings.visible = this.checked;
    const label = document.getElementById('logoVisibilityLabel');
    if (label) label.innerText = this.checked ? 'Exibir' : 'Ocultar';
    window.refreshPreview ? window.refreshPreview() : refreshPreview();
});

document.getElementById('showStamp')?.addEventListener('change', function (e) {
    stampSettings.visible = this.checked;
    const label = document.getElementById('stampVisibilityLabel');
    if (label) label.innerText = this.checked ? 'Exibir' : 'Ocultar';
    window.refreshPreview ? window.refreshPreview() : refreshPreview();
});

document.getElementById('stampScale')?.addEventListener('input', function (e) {
    stampSettings.scale = parseInt(this.value);
    const valEl = document.getElementById('stampScaleVal');
    if (valEl) valEl.innerText = this.value + '%';
    window.refreshPreview ? window.refreshPreview() : refreshPreview();
});

document.getElementById('stampColor')?.addEventListener('input', function (e) {
    window.colorizeStamp();
});

document.getElementById('stampShadowBlur')?.addEventListener('input', function (e) {
    stampSettings.shadowBlur = parseInt(this.value);
    const textShadow = window.textDesignState?.stamp?.shadow;
    if (textShadow) textShadow.blur = stampSettings.shadowBlur;
    window.refreshPreview ? window.refreshPreview() : refreshPreview();
});

document.getElementById('stampShadowColor')?.addEventListener('input', function (e) {
    stampSettings.shadowColor = this.value;
    const textShadow = window.textDesignState?.stamp?.shadow;
    if (textShadow) textShadow.color = stampSettings.shadowColor;
    window.refreshPreview ? window.refreshPreview() : refreshPreview();
});

document.getElementById('stampX')?.addEventListener('input', function (e) {
    let val = parseInt(this.value);
    // Manual Snap
    if (Math.abs(val - 50) < 2) {
        val = 50;
        this.value = 50;
    }
    stampSettings.x = val;
    const v = document.getElementById('stampXVal');
    if (v) {
        v.innerText = val + '%' + (val === 50 ? ' (CENTRO)' : '');
        v.style.color = val === 50 ? '#3b82f6' : '#d97706';
    }
    window.refreshPreview ? window.refreshPreview() : refreshPreview();
});

document.getElementById('stampY')?.addEventListener('input', function (e) {
    let val = parseInt(this.value);
    // Manual Snap
    if (Math.abs(val - 50) < 2) {
        val = 50;
        this.value = 50;
    }
    stampSettings.y = val;
    const v = document.getElementById('stampYVal');
    if (v) {
        v.innerText = val + '%' + (val === 50 ? ' (CENTRO)' : '');
        v.style.color = val === 50 ? '#3b82f6' : '#d97706';
    }
    window.refreshPreview ? window.refreshPreview() : refreshPreview();
});


document.getElementById('stampShadowX')?.addEventListener('input', function (e) {
    const textShadow = window.textDesignState?.stamp?.shadow;
    if (textShadow) textShadow.x = parseInt(this.value);
    window.refreshPreview ? window.refreshPreview() : refreshPreview();
});

document.getElementById('stampShadowY')?.addEventListener('input', function (e) {
    const textShadow = window.textDesignState?.stamp?.shadow;
    if (textShadow) textShadow.y = parseInt(this.value);
    window.refreshPreview ? window.refreshPreview() : refreshPreview();
});

document.getElementById('stampShadowOpacity')?.addEventListener('input', function (e) {
    const textShadow = window.textDesignState?.stamp?.shadow;
    if (textShadow) textShadow.opacity = parseInt(this.value);
    window.refreshPreview ? window.refreshPreview() : refreshPreview();
});

/**
 * Accordion Toggle Logic
 */
window.toggleAccordion = function (header) {
    const card = header.closest('.ui-accordion-card');
    if (!card) return;

    const isOpen = card.classList.contains('open');

    // Exclusive mode: Close all other accordions first
    if (!isOpen) {
        document.querySelectorAll('.ui-accordion-card').forEach(c => {
            c.classList.remove('open');
        });

        // Auto-select on canvas if it maps to a section
        if (card.classList.contains('accordion-textos')) window.selectedCanvasItem = 'hitText';
        else if (card.classList.contains('accordion-logo')) window.selectedCanvasItem = 'logo';
        else if (card.classList.contains('accordion-legendas')) window.selectedCanvasItem = 'captions';
        else if (card.classList.contains('accordion-waveform')) window.selectedCanvasItem = 'waveform';
        else window.selectedCanvasItem = null;
    } else {
        // Closing the active accordion should probably clear canvas focus too
        window.selectedCanvasItem = null;
    }

    // Toggle the clicked one
    card.classList.toggle('open');
    if (window.refreshPreview) window.refreshPreview();
};

// Global deselection when clicking outside or losing window focus
window.addEventListener('blur', () => {
    window.selectedCanvasItem = null;
    window.hoveredItem = null;
    if (window.refreshPreview) window.refreshPreview();
});

document.addEventListener('mousedown', (e) => {
    // If clicking outside canvas and outside sidebar inputs, clear selection
    if (!canvas.contains(e.target) && !e.target.closest('.pro-controls-grid') && !e.target.closest('.ui-accordion-header')) {
        if (window.selectedCanvasItem) {
            window.selectedCanvasItem = null;
            if (window.refreshPreview) window.refreshPreview();
        }
    }
});

// Unified image loading listener with safe attachment and retries
function attachImageInputListener() {
    const input = document.getElementById('imageInput');
    if (input) {
        console.log("✅ [PRO] imageInput found, attaching unified listener.");
        input.addEventListener('change', async (e) => {
            console.log(`📂 [PRO] imageInput change detected. Number of files: ${e.target.files.length}`);
            
            if (!GateKeeper.checkSlideshowLimit(e.target.files.length)) {
                e.target.value = '';
                return;
            }

            const files = Array.from(e.target.files);
            for (const file of files) {
                try {
                    // Assign a unique render ID to the file object for bulletproof mapping
                    file._renderUid = Date.now() + Math.random();

                    console.log(`⏳ [PRO] Loading image: ${file.name} (UID: ${file._renderUid})...`);
                    const img = new Image();

                    // CRITICAL: Set onload BEFORE src to handle fast blob loads correctly
                    const loadPromise = new Promise((res, rej) => {
                        img.onload = () => {
                            console.log(`✅ [PRO] Image element loaded: ${file.name}`);
                            res();
                        };
                        img.onerror = (err) => {
                            console.error(`❌ [PRO] Failed to load image element: ${file.name}`);
                            rej(err);
                        };
                    });

                    img.src = URL.createObjectURL(file);
                    img.originalFile = file;

                    await loadPromise;

                    // Push to renderer cache (global)
                    window.loadedImages.push(img);
                    console.log(`🖼️ [PRO] Image added to engine: ${file.name}. Cache size: ${window.loadedImages.length}`);

                    // Push to Blade UI/Gallery
                    if (typeof window.addImageToGallery === 'function') {
                        console.log(`📤 [PRO] Calling window.addImageToGallery for: ${file.name}`);
                        window.addImageToGallery(file);
                    } else {
                        console.warn("⚠️ [PRO] window.addImageToGallery NOT FOUND!");
                    }
                } catch (err) {
                    console.error(`❌ [PRO] Fatal error processing image ${file.name}:`, err);
                }
            }
            // Final UI text update
            const nameEl = document.getElementById('imageInputName');
            if (nameEl) {
                nameEl.innerText = window.loadedImages.length > 0 ? window.loadedImages.length + ' arquivos selecionados' : 'Nenhum arquivo escolhido';
            }
            updateLog(`${window.loadedImages.length} imagens carregadas na memória.`);
            refreshPreview();
        });
    } else {
        console.warn("⚠️ [PRO] imageInput NOT FOUND, retrying in 500ms... (This is normal if script loads fast)");
        setTimeout(attachImageInputListener, 500);
    }
}

// Initial attachment
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', attachImageInputListener);
} else {
    attachImageInputListener();
}

// Inject a pasted blob as if the user selected it — calls the same gallery/timeline update as file upload
async function loadImageBlob(blob, label) {
    const file = new File([blob], label || 'colado.png', { type: blob.type || 'image/png' });
    file._renderUid = Date.now() + Math.random();

    console.log(`⏳ [PRO] Pasting image: ${file.name} (UID: ${file._renderUid})...`);
    const img = new Image();

    const loadPromise = new Promise((res, rej) => {
        img.onload = () => {
            console.log(`✅ [PRO] Pasted image loaded: ${file.name}`);
            res();
        };
        img.onerror = rej;
    });

    img.src = URL.createObjectURL(blob);
    img.originalFile = file;

    await loadPromise;

    // Add to loadedImages (global)
    window.loadedImages.push(img);

    const nameEl = document.getElementById('imageInputName');
    if (nameEl) nameEl.innerText = window.loadedImages.length + ' arquivos selecionados';

    // Add to the blade gallery (selectedImagesData) with carousel + timeline update
    if (typeof window.addImageToGallery === 'function') {
        window.addImageToGallery(file);
    }
    updateLog(`Imagem colada. Total: ${loadedImages.length}`);
    if (typeof refreshPreview === 'function') refreshPreview();
}


// Returns true only when accordion is open AND Slideshow de Mídia tab is active
function isDisplayFormatOpen() {
    const accordionOpen = document.querySelector('.accordion-display-format')?.classList.contains('open') ?? false;
    if (!accordionOpen) return false;
    const activeTab = document.querySelector('.bg-type-tab.active');
    return !activeTab || activeTab.dataset.value === 'image';
}

// Global paste listener — captures Ctrl+V / Cmd+V anywhere on the page
document.addEventListener('paste', async (e) => {
    // Only activate when "Formato de Exibição" accordion is open
    if (!isDisplayFormatOpen()) return;

    // Ignore if user is typing in a text input / textarea
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    const items = Array.from(e.clipboardData?.items || []);
    const imageItem = items.find(item => item.type.startsWith('image/'));
    if (!imageItem) return;

    e.preventDefault();
    const blob = imageItem.getAsFile();
    if (!blob) return;

    await loadImageBlob(blob, 'colado.png');
    Swal.fire({
        icon: 'success',
        title: 'Imagem colada!',
        text: `A imagem da área de transferência foi adicionada ao slideshow. Total: ${loadedImages.length} imagem(ns).`,
        confirmButtonText: 'Ótimo',
        timer: 3000,
        timerProgressBar: true
    });
});

// Paste background image (Estilos Criativos) from clipboard
window.pasteBgImageFromClipboard = async function () {
    function applyBgBlob(blob) {
        const reader = new FileReader();
        reader.onload = (re) => {
            if (window.templateConfig) window.templateConfig.background = window.templateConfig.background || {};
            if (window.templateConfig) window.templateConfig.background.url = re.target.result;
            const previewDiv = document.getElementById('templateBgStaticPreview');
            const previewImg = document.getElementById('templateBgStaticImg');
            if (previewDiv && previewImg) { previewImg.src = re.target.result; previewDiv.style.display = 'block'; }
            document.querySelectorAll('.gallery-item-pro').forEach(i => i.style.borderColor = 'transparent');
            const nameEl = document.getElementById('templateBgStaticFileName');
            if (nameEl) nameEl.innerText = 'Imagem colada da área de transferência';
            if (typeof refreshPreview === 'function') refreshPreview();
        };
        reader.readAsDataURL(blob);
    }
    try {
        const clipboardItems = await navigator.clipboard.read();
        let found = false;
        for (const clipItem of clipboardItems) {
            const imgType = clipItem.types.find(t => t.startsWith('image/'));
            if (imgType) { applyBgBlob(await clipItem.getType(imgType)); found = true; break; }
        }
        if (!found) Swal.fire({ icon: 'warning', title: 'Nenhuma imagem', text: 'Não há imagem na área de transferência.', timer: 2500 });
    } catch (err) {
        Swal.fire({ icon: 'info', title: 'Use Ctrl+V', text: 'Pressione Ctrl+V na página para colar o fundo.' });
    }
};

// Global Ctrl+V paste for bg image when Estilos Criativos tab is visible
(function () {
    const isEstilosCriativos = () => {
        const acc = document.querySelector('.accordion-display-format');
        if (!acc?.classList.contains('open')) return false;
        const activeTab = document.querySelector('.bg-type-tab.active');
        return activeTab && activeTab.dataset.value === 'templates';
    };
    document.addEventListener('paste', async (e) => {
        if (!isEstilosCriativos()) return;
        if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
        const item = Array.from(e.clipboardData?.items || []).find(it => it.type.startsWith('image/'));
        if (!item) return;
        e.preventDefault();
        const blob = item.getAsFile();
        if (!blob) return;
        window.pasteBgImageFromClipboard.__applyBlob = window.pasteBgImageFromClipboard.__applyBlob;
        // Reuse via direct FileReader
        const reader = new FileReader();
        reader.onload = (re) => {
            if (window.templateConfig) { window.templateConfig.background = window.templateConfig.background || {}; window.templateConfig.background.url = re.target.result; }
            const pDiv = document.getElementById('templateBgStaticPreview');
            const pImg = document.getElementById('templateBgStaticImg');
            if (pDiv && pImg) { pImg.src = re.target.result; pDiv.style.display = 'block'; }
            document.querySelectorAll('.gallery-item-pro').forEach(i => i.style.borderColor = 'transparent');
            const nameEl = document.getElementById('templateBgStaticFileName');
            if (nameEl) nameEl.innerText = 'Imagem colada da área de transferência';
            if (typeof refreshPreview === 'function') refreshPreview();
        };
        reader.readAsDataURL(blob);
    });
})();
// Exposed function for the "Colar Imagem" button
window.pasteImageFromClipboard = async function () {
    const limit = window.hmFreeSlideshowLimit || 6;
    if (window.GateKeeper?.isFree && (window.selectedImagesData?.length || 0) >= limit) {
        const customMsg = `O recurso Slideshow de Mídias tem um limite de ${limit} mídias na versão padrão. Para importar um número ilimitado de mídias é necessário efetuar a aquisição de qualquer um dos pacotes de créditos;`;
        window.GateKeeper.notifyPro('Slideshow', customMsg);
        return;
    }

    if (!isDisplayFormatOpen()) {
        Swal.fire({ icon: 'info', title: 'Abra o Formato de Exibição', text: 'A seção "Formato de Exibição" precisa estar aberta para colar imagens.' });
        return;
    }
    try {
        const clipboardItems = await navigator.clipboard.read();
        let found = false;
        for (const clipItem of clipboardItems) {
            const imageType = clipItem.types.find(t => t.startsWith('image/'));
            if (imageType) {
                const blob = await clipItem.getType(imageType);
                await loadImageBlob(blob, 'colado.png');
                found = true;
                Swal.fire({
                    icon: 'success',
                    title: 'Imagem colada!',
                    text: `Imagem adicionada ao slideshow. Total: ${loadedImages.length} imagem(ns).`,
                    confirmButtonText: 'Ótimo',
                    timer: 3000,
                    timerProgressBar: true
                });
                break;
            }
        }
        if (!found) {
            Swal.fire({ icon: 'warning', title: 'Nenhuma imagem encontrada', text: 'Não há imagem na área de transferência. Copie uma imagem e tente novamente.' });
        }
    } catch (err) {
        Swal.fire({ icon: 'info', title: 'Use Ctrl+V / Cmd+V', text: 'Clique fora dos campos de texto e pressione Ctrl+V (ou Cmd+V no Mac) para colar a imagem diretamente.' });
    }
};



document.getElementById('audioInput').addEventListener('change', async (e) => {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    updateLog("Decodificando áudio...");
    const arrayBuffer = await e.target.files[0].arrayBuffer();
    window.audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
    audioBuffer = window.audioBuffer;

    // Pre-analyze Audio for Waveform Reactivity (RMS/Peaks for 60fps)
    updateLog("Analisando picos de áudio...");
    audioSpectrumMap = preAnalyzeAudio(audioBuffer);

    updateLog(`Áudio pronto: ${window.audioBuffer.duration.toFixed(1)}s.`);
    window.audioDuration = audioBuffer.duration;

    // Trigger auto-scenes re-render if function exists
    if (typeof window.checkAndRenderAutoScenes === 'function') {
        window.checkAndRenderAutoScenes();
    }

    // Initialize segment ranges for all modes to full duration
    window.modeRanges = window.modeRanges || {};
    ['image', 'video_with_captions', 'templates'].forEach(m => {
        window.modeRanges[m] = {
            start: 0,
            end: audioBuffer.duration
        };
    });

    window.currentPlaybackTime = 0;
    updatePlaybackControls();
    if (window.updateAudioTrimInputs) window.updateAudioTrimInputs(audioBuffer.duration);
    refreshPreview();
});

function preAnalyzeAudio(buffer) {
    const fps = 60;
    const duration = buffer.duration;
    const samplesPerFrame = Math.floor(buffer.sampleRate / fps);
    const channelData = buffer.getChannelData(0); // Use first channel
    const map = [];

    for (let i = 0; i < Math.ceil(duration * fps); i++) {
        const start = i * samplesPerFrame;
        const end = Math.min(start + samplesPerFrame, channelData.length);

        // Capture peak amplitude for this frame
        let peak = 0;
        for (let s = start; s < end; s++) {
            const val = Math.abs(channelData[s]);
            if (val > peak) peak = val;
        }

        // Normalize peak to 0-255 range for consistency with AnalyserNode
        // Multiplier 255 * 1.2 to ensure good visibility for quieter tracks
        map.push(Math.min(255, Math.floor(peak * 255 * 1.5)));
    }
    return map;
}

const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.round(seconds % 60);
    if (secs === 60) return `${mins + 1}:00`;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
};

function updatePlaybackControls() {
    const playBtn = document.getElementById('mainPlayPauseBtn');
    if (playBtn) {
        playBtn.innerHTML = isPlaying ? '<i class="fas fa-pause"></i>' : '<i class="fas fa-play"></i>';
    }

    if (audioBuffer) {
        let currentMode = document.querySelector('input[name="backgroundType"]:checked')?.value || 'image';

        // Map display tabs to internal mode names if necessary
        const activeTab = document.querySelector('.display-format-tabs .bg-type-tab.active')?.getAttribute('data-value');
        if (activeTab) currentMode = activeTab;

        const range = window.modeRanges?.[currentMode] || { start: 0, end: audioBuffer.duration };

        let segmentStart = range.start || 0;
        let segmentEnd = range.end || audioBuffer.duration;

        if (currentMode === 'video_with_captions') {
            const scenes = window.autoScenesData || [];
            const selectedScenes = scenes.filter((sub, idx) => {
                const sceneNum = idx + 1;
                const start = window.sceneStartIdx || sceneStartIdx;
                const end = window.sceneEndIdx || sceneEndIdx;
                return sceneNum >= start && sceneNum <= end;
            });
            if (selectedScenes.length > 0) {
                segmentStart = selectedScenes[0].startTime;
                segmentEnd = selectedScenes[selectedScenes.length - 1].endTime;
            }
        } else if (currentMode === 'templates') {
            // Templates use the same range as 'image' mode
            const imgRange = window.modeRanges?.['image'] || { start: 0, end: audioBuffer.duration };
            segmentStart = imgRange.start || 0;
            segmentEnd = imgRange.end || audioBuffer.duration;
        }

        const segmentDuration = segmentEnd - segmentStart;

        console.log(`[PreviewSync] Updating UI - Start: ${segmentStart}, End: ${segmentEnd}, Dur: ${segmentDuration}`);

        const totalTimeEl = document.getElementById('totalTime');
        const seekBar = document.getElementById('previewSeekBar');
        const currentTimeEl = document.getElementById('currentTime');

        if (totalTimeEl) totalTimeEl.innerText = formatTime(segmentDuration);
        if (seekBar) {
            seekBar.max = segmentDuration;
            if (window.currentPlaybackTime > segmentDuration) window.currentPlaybackTime = segmentDuration;
            seekBar.value = window.currentPlaybackTime;
        }
        if (currentTimeEl) currentTimeEl.innerText = formatTime(window.currentPlaybackTime);
    }
}
window.updatePlaybackControls = updatePlaybackControls;

window.pausePlaybackIfNeeded = function () {
    if (isPlaying) {
        togglePlayback();
    }
};

async function togglePlayback() {
    const currentMode = document.querySelector('input[name="backgroundType"]:checked')?.value || 'image';
    /* 
    const phoneInput = document.getElementById('telefone');
    if (!phoneInput || !phoneInput.value || phoneInput.value.trim() === '' || phoneInput.value.includes('(99) 99999-9999')) {
        return showSwal("O campo telefone é obrigatório e deve ser preenchido!", "warning", "#telefone");
    }
    */

    if (!audioBuffer) return showSwal("Por favor, selecione o arquivo de áudio primeiro!", "warning", "#audioInput");
    
    if (loadedImages.length === 0 && currentMode !== 'templates' && currentMode !== 'video_with_captions') {
        return showSwal('Por favor, selecione as imagens primeiro!', 'warning', '#imageInput');
    }

    isPlaying = !isPlaying;

    if (isPlaying) {
        if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        if (audioCtx.state === 'suspended') await audioCtx.resume();

        // Setup GainNode if not exists
        if (!gainNode) {
            gainNode = audioCtx.createGain();
            gainNode.connect(audioCtx.destination);
            gainNode.gain.value = isMuted ? 0 : currentVolume;
        }

        // Setup Analyser
        if (!analyser) {
            analyser = audioCtx.createAnalyser();
            analyser.fftSize = 256;
            dataArray = new Uint8Array(analyser.frequencyBinCount);
            // Connect gainNode to analyser so we can still hear but also analyze
            gainNode.connect(analyser);
        }

        audioSource = audioCtx.createBufferSource();
        audioSource.buffer = audioBuffer;
        audioSource.connect(gainNode);

        const range = window.modeRanges?.[currentMode] || { start: 0, end: audioBuffer.duration };
        const segmentStart = range.start || 0;
        const segmentEnd = range.end || audioBuffer.duration;
        const segmentDuration = segmentEnd - segmentStart;

        // Jump to correct position
        previewStartTime = audioCtx.currentTime - window.currentPlaybackTime;
        audioSource.start(0, segmentStart + window.currentPlaybackTime);

        // Apply WebAudio Fades dynamically based on current time
        // Use different IDs if in auto scenes tab
        const isAutoScenes = (currentMode === 'video_with_captions');
        const fadeIn = document.getElementById(isAutoScenes ? 'sceneFadeInCheck' : 'fadeInCheck')?.checked;
        const fadeOut = document.getElementById(isAutoScenes ? 'sceneFadeOutCheck' : 'fadeOutCheck')?.checked;
        const fadeDuration = 3.0; // 3 secs fade
        const targetVol = isMuted ? 0 : currentVolume;

        gainNode.gain.cancelScheduledValues(audioCtx.currentTime);
        gainNode.gain.setValueAtTime(targetVol, audioCtx.currentTime);

        if (!isMuted) {
            let timePlayed = window.currentPlaybackTime;

            if (fadeIn && timePlayed < fadeDuration) {
                const currentFadeVol = (timePlayed / fadeDuration) * targetVol;
                gainNode.gain.setValueAtTime(currentFadeVol, audioCtx.currentTime);
                gainNode.gain.linearRampToValueAtTime(targetVol, audioCtx.currentTime + (fadeDuration - timePlayed));
            }

            if (fadeOut) {
                const timeRemaining = segmentDuration - timePlayed;
                if (timeRemaining <= fadeDuration) {
                    const currentOutVol = (timeRemaining / fadeDuration) * targetVol; // linear interpolation
                    gainNode.gain.setValueAtTime(currentOutVol, audioCtx.currentTime);
                    if (timeRemaining > 0) gainNode.gain.linearRampToValueAtTime(0.01, audioCtx.currentTime + timeRemaining);
                } else {
                    gainNode.gain.setValueAtTime(targetVol, audioCtx.currentTime + (timeRemaining - fadeDuration));
                    gainNode.gain.linearRampToValueAtTime(0.01, audioCtx.currentTime + timeRemaining);
                }
            }
        }

        const loop = () => {
            if (!isPlaying) return;
            const time = audioCtx.currentTime - previewStartTime;
            window.currentPlaybackTime = time;

            // Extract Audio Data
            analyser.getByteFrequencyData(dataArray);
            // Shallow copy to avoid reference issues (or just pass)
            const audioData = new Uint8Array(dataArray);

            // Sync Seek Bar & Time
            const seekBar = document.getElementById('previewSeekBar');
            const timeText = document.getElementById('currentTime');
            if (seekBar) seekBar.value = time;
            if (timeText) timeText.innerText = formatTime(time);

            const textData = collectTextData();
            const preparedLogoSettings = prepareRenderStates(textData);

            const range = window.modeRanges?.[currentMode] || { start: 0, end: audioBuffer.duration };
            const segmentStart = range.start || 0;
            const segmentEnd = range.end || audioBuffer.duration;
            const segmentDuration = segmentEnd - segmentStart;

            // Unified Image selection during playback!
            const renderImages = getRenderImages(currentMode, segmentStart, segmentEnd);

            const templateConfigData = collectTemplateConfigData();

            const result = renderFrame(ctx, canvas, time, renderImages, segmentDuration, textData, {
                isExport: false,
                currentMode: currentMode,
                templateConfig: templateConfigData,
                logoImage: logoImage,
                logoSettings: {
                    ...preparedLogoSettings,
                    x: preparedLogoSettings.logoX / 100,
                    y: preparedLogoSettings.logoY / 100,
                    scale: preparedLogoSettings.logoScale / 100
                },
                audioData: audioData, // Pass frequency data
                audioProfile: audioSpectrumMap,
                audioStart: segmentStart,
                showSafetyMargin: !!(window.hoveredItem || draggingItem)
            });

            // Update safety margin alert UI during preview playback too
            const alertEl = document.getElementById('marginAlert');
            const startBtn = document.getElementById('startBtn');

            if (alertEl) alertEl.style.display = result.hasViolation ? 'block' : 'none';
            if (startBtn && !startBtn.disabled && result.hasViolation) {
                startBtn.disabled = true;
                startBtn.style.opacity = '0.5';
                startBtn.style.cursor = 'not-allowed';
            }

            if (result.active && time < segmentDuration) {
                requestAnimationFrame(loop);
            } else {
                isPlaying = false;
                if (time >= segmentDuration) window.currentPlaybackTime = 0; // Reset on end
                updatePlaybackControls();
                if (audioSource) try { audioSource.stop(); } catch (e) { }
                if (window.refreshPreview) window.refreshPreview();
            }
        };
        loop();
    } else {
        if (audioSource) try { audioSource.stop(); } catch (e) { }
        if (window.refreshPreview) window.refreshPreview();
    }
    updatePlaybackControls();
}

// Global Listeners for Media Bar
document.getElementById('mainPlayPauseBtn')?.addEventListener('click', togglePlayback);

// Stamp Listeners for new properties
document.getElementById('stampRotation')?.addEventListener('input', (e) => {
    stampSettings.rotation = parseFloat(e.target.value);
    refreshPreview();
});
document.getElementById('stampAnimation')?.addEventListener('change', (e) => {
    stampSettings.animation = e.target.value;
    refreshPreview();
});
document.getElementById('stampAnimationSpeed')?.addEventListener('input', (e) => {
    stampSettings.animationSpeed = parseFloat(e.target.value);
    refreshPreview();
});
document.getElementById('stampOpacity')?.addEventListener('input', (e) => {
    stampSettings.opacity = parseFloat(e.target.value) / 100;
    refreshPreview();
});

// Listener for background type changes to update UI ranges
document.querySelectorAll('input[name="backgroundType"]').forEach(radio => {
    radio.addEventListener('change', () => {
        updatePlaybackControls();
        refreshPreview();
    });
});

document.getElementById('previewSeekBar')?.addEventListener('input', (e) => {
    const wasPlaying = isPlaying;
    if (isPlaying) togglePlayback(); // Stop to seek

    const currentMode = document.querySelector('input[name="backgroundType"]:checked')?.value || 'image';
    const range = window.modeRanges?.[currentMode] || { start: 0, end: audioBuffer?.duration || 0 };
    const segmentStart = range.start || 0;
    const segmentEnd = range.end || audioBuffer?.duration || 0;
    const segmentDuration = segmentEnd - segmentStart;

    window.currentPlaybackTime = Math.min(parseFloat(e.target.value), segmentDuration);
    document.getElementById('currentTime').innerText = formatTime(window.currentPlaybackTime);

    // Quick render of the current frame
    refreshPreview();

    // If was playing, resume from new position
    if (wasPlaying) togglePlayback();
});

document.getElementById('volumeSlider')?.addEventListener('input', (e) => {
    currentVolume = parseFloat(e.target.value);
    if (gainNode && !isMuted) {
        gainNode.gain.setTargetAtTime(currentVolume, audioCtx.currentTime, 0.05);
    }
});

document.getElementById('muteBtn')?.addEventListener('click', () => {
    isMuted = !isMuted;
    const btn = document.getElementById('muteBtn');
    if (btn) {
        btn.innerHTML = isMuted ? '<i class="fas fa-volume-mute"></i>' : '<i class="fas fa-volume-up"></i>';
    }
    if (gainNode) {
        gainNode.gain.setTargetAtTime(isMuted ? 0 : currentVolume, audioCtx.currentTime, 0.05);
    }
});

document.getElementById('startBtn').onclick = async () => {
    const btn = document.getElementById('startBtn');
    if (!btn) return;

    console.log("🖱️ [PRO] Clique detectado no startBtn");
    
    const originalBtnHTML = btn.innerHTML;
    function setBtnLoading(loading) {
        if (loading) {
            btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> AGUARDE...';
            btn.disabled = true;
            btn.style.opacity = '0.7';
            btn.style.cursor = 'not-allowed';
        } else {
            btn.innerHTML = originalBtnHTML;
            btn.disabled = false;
            btn.style.opacity = '1';
            btn.style.cursor = 'pointer';
        }
    }

    setBtnLoading(true);

    const currentMode = document.querySelector('input[name="backgroundType"]:checked')?.value || 'image';
    console.log(`[PRO] Modo atual: ${currentMode}`);

    // VALIDATION: Shared with togglePlayback logic
    if (!audioBuffer) {
        setBtnLoading(false);
        return showSwal("Selecione o áudio!", "warning", "#audioUploadWrapper");
    }

    const phoneInput = document.getElementById('telefone');
    if (!phoneInput || !phoneInput.value || phoneInput.value.trim() === '' || phoneInput.value.includes('(99) 99999-9999')) {
        setBtnLoading(false);
        return showSwal("O campo telefone é obrigatório!", "warning", "#telefone");
    }

    if (currentMode === 'image' && loadedImages.length === 0 && (!window.selectedImagesData || window.selectedImagesData.length === 0)) {
        setBtnLoading(false);
        return showSwal("Selecione as imagens!", "warning", "#imageInput");
    }

    if (currentMode === 'video_with_captions') {
        const hasAnySceneImage = window.sceneImagesData && Object.values(window.sceneImagesData).some(img => img);
        if (!hasAnySceneImage) {
            setBtnLoading(false);
            return showSwal("Adicione pelo menos uma imagem às suas cenas!", "warning", ".show-scenes-grid-btn");
        }
    }

    // SERVER-SIDE PRE-FLIGHT QUOTA CHECK
    if (window.GateKeeper && window.GateKeeper.isFree) {
        try {
            const countResp = await fetch('/api/video/count?t=' + Date.now(), { 
                credentials: 'same-origin', 
                headers: { 'Accept': 'application/json', 'Cache-Control': 'no-cache' },
                cache: 'no-store'
            });
            if (countResp.ok) {
                const countData = await countResp.json();
                if (countData.total_count >= countData.free_limit) {
                    setBtnLoading(false);
                    if (typeof showUpgradeModal === 'function') {
                        showUpgradeModal(`Você atingiu o limite de ${countData.free_limit} vídeos gratuitos por mês. Adquira créditos para continuar criando!`);
                    } else {
                        showSwal(`Limite de ${countData.free_limit} vídeos gratuitos atingido.`, "warning");
                    }
                    return; // ABORT THE ENTIRE EXPORT PROCESS
                }
            }
        } catch(e) { 
            console.error("Could not verify free limit", e); 
        }
    }

    const overlay = document.getElementById('processingOverlay');
    const panelOverlay = document.getElementById('exportPanelOverlay');
    
    // We keep it disabled as the process actually starts now
    btn.disabled = true;

    if (overlay) overlay.style.display = 'flex';
    if (panelOverlay) panelOverlay.style.display = 'flex';
    setMediaControlsEnabled(false);
    const progressFill = document.getElementById('progressFill');
    const progressPercent = document.getElementById('progressPercent');

    // Reset progress UI on new generation
    if (progressFill) progressFill.style.width = '0%';
    if (progressPercent) progressPercent.innerText = '0%';
    const pText = document.getElementById('progressText');
    if (pText) pText.innerText = 'Exportando...';
    const logBox = document.getElementById('log');
    if (logBox) logBox.innerHTML = '';

    try {
        updateLog("🔍 Coletando dados para exportação...");
        const currentModeLog = `Modo: ${currentMode}`;
        updateLog(currentModeLog);

        updateLog("Iniciando Engine Top...");

        // Ensure exact resolution for export
        canvas.width = currentRes.w;
        canvas.height = currentRes.h;

        let exportImages = [];
        let audioStart = Math.round(window.modeRanges?.image?.start || 0);
        if (currentMode === 'video_with_captions') {
            const scenes = window.autoScenesData || [];
            const selectedScenes = scenes.filter((sub, idx) => {
                const sceneNum = idx + 1;
                const start = window.sceneStartIdx || sceneStartIdx;
                const end = window.sceneEndIdx || sceneEndIdx;
                return sceneNum >= start && sceneNum <= end;
            });

            if (selectedScenes.length > 0) {
                audioStart = selectedScenes[0].startTime;
                audioEnd = selectedScenes[selectedScenes.length - 1].endTime;
            }

            updateLog("🖼️ Convertendo imagens das cenas...");
            exportImages = await Promise.all(selectedScenes.map(async (sub, idx) => {
                const start = window.sceneStartIdx || sceneStartIdx;
                const sceneNum = start + idx;
                const imgData = window.sceneImagesData ? window.sceneImagesData[sceneNum] : null;

                let imgElement = null;
                if (imgData) {
                    imgElement = await new Promise((resolve) => {
                        const img = new Image();
                        img.onload = () => resolve(img);
                        img.onerror = () => resolve(null);
                        img.src = imgData;
                    });
                }

                return {
                    img: imgElement,
                    duration: (sub.endTime - sub.startTime) || 5,
                    transition: sub.transition || 'fade',
                    text: sub.text || ''
                };
            }));
        } else {
            const rawImagesData = (window.selectedImagesData && window.selectedImagesData.length > 0)
                ? window.selectedImagesData
                : loadedImages.map(img => ({ file: img.originalFile, url: img.src, img, duration: 5, transition: 'fade' }));

            exportImages = await Promise.all(rawImagesData.map(async (item) => {
                let imgEl = item.img || loadedImages.find(l => l.originalFile === item.file || l.src === item.url);
                
                // v4.28: Ensure String URLs are loaded into real HTMLImageElements
                // before passing to the export renderer, otherwise ctx.drawImage crashes!
                if (!imgEl && typeof item.url === 'string') {
                    imgEl = await new Promise((resolve) => {
                        const img = new Image();
                        img.crossOrigin = 'anonymous';
                        img.onload = () => resolve(img);
                        img.onerror = () => resolve(null);
                        img.src = item.url;
                    });
                }
                
                return {
                    img: imgEl || item.url, // fallback to url if incredibly fails
                    duration: item.duration || 5,
                    transition: item.transition || 'fade'
                };
            }));
            
            // Only keep successfully loaded images
            exportImages = exportImages.filter(i => i.img instanceof HTMLImageElement);
        }

        let audioEnd = window.modeRanges?.image?.end;
        // v4.21: If no explicit end is set, cap to the total duration of visual assets
        if (audioEnd === undefined || audioEnd === null) {
            const visualDuration = exportImages.reduce((acc, item) => acc + parseFloat(item.duration || (currentMode === 'templates' ? 0 : 5)), 0);
            
            // v4.22: In template mode without images, use full audio duration
            if (currentMode === 'templates' && visualDuration === 0) {
                audioEnd = audioBuffer.duration;
            } else {
                audioEnd = Math.min(Math.round(visualDuration), audioBuffer.duration);
            }
        } else {
            audioEnd = Math.round(audioEnd);
        }

        updateLog(`📦 Preparando assets: ${exportImages.filter(i => i.img).length} imagens...`);

        // Watermark Preloading (Standard Hitmaker studio watermarks)
        const watermarkLeft = window.GateKeeper.isFree ? await new Promise((resolve) => {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = () => resolve(img);
            img.onerror = () => resolve(null);
            img.src = 'images/acesse_compositor_top.svg';
        }) : null;
        const watermarkRight = window.GateKeeper.isFree ? await new Promise((resolve) => {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = () => resolve(img);
            img.onerror = () => resolve(null);
            img.src = 'images/logo-hitmakerstudio - white - large.svg';
        }) : null;

        console.log("🚀 [PRO] Iniciando exportVideo...");
        const { blob: videoBlob, thumbnail: thumb } = await exportVideo({
            canvas,
            audioBuffer,
            images: exportImages,
            textData: collectTextData(),
            templateConfig: collectTemplateConfigData(),
            currentMode: currentMode,
            logoImage: logoImage,
            logoSettings: logoSettings,
            watermarkLeft,
            watermarkRight,
            fps: 30, // Force 30fps for export stability
            audioSpectrumMap, // Pass pre-analyzed RMS data
            audioFadeIn: document.getElementById('fadeInCheck')?.checked,
            audioFadeOut: document.getElementById('fadeOutCheck')?.checked,
            audioStart,
            audioEnd,
            onProgress: (pct, elapsed) => {
                progressFill.style.width = pct + '%';
                
                // Format time as M:SS
                const formatTime = (s) => {
                    const mins = Math.floor(s / 60);
                    const secs = Math.floor(s % 60);
                    return `${mins}:${secs.toString().padStart(2, '0')}`;
                };
                
                const elapsedTime = elapsed ? formatTime(elapsed) : '0:00';
                progressPercent.innerText = elapsedTime;
            },
            onStatusChange: (statusMsg) => {
                const cleanMsg = statusMsg.replace('⏳ ', '');
                // Parar a animação e remover o ícone de todas as linhas anteriores com ampulheta
                if (logEl) {
                    logEl.querySelectorAll('.fa-hourglass-half').forEach(icon => {
                        icon.remove();
                    });
                }
                updateLog('<i class="fas fa-hourglass-half fa-spin" style="margin-right:5px"></i>' + cleanMsg);
            }
        });

        console.log("✅ [PRO] exportVideo concluído com sucesso!");
        const videoURL = URL.createObjectURL(videoBlob);

        // Save to History (Moved into autoSaveVideo success hook!)
        const resKey = getResKey(currentRes.w, currentRes.h);
        const localVideoData = {
            blob: videoBlob,
            url: videoURL,
            timestamp: new Date().toLocaleString('pt-BR').replace(',', ' às'),
            thumb: thumb,
            id: Date.now()
        };

        updateLog("Salvando vídeo temporariamente no backend...");

        // Auto-save to server (include resolution and thumbnail for backend sync tracking)
        // Pass the local UI data to add it to the gallery ONLY upon success!
        autoSaveVideo(videoBlob, resKey, thumb, localVideoData);

        document.getElementById('finalPreview').src = videoURL;
        document.getElementById('finalPreview').style.display = 'block';
        document.getElementById('c').style.display = 'none';
        document.getElementById('downloadArea').style.display = 'block';

        progressFill.style.width = '100%';
        progressPercent.innerText = '100%';

        document.getElementById('manualDownloadBtn').onclick = () => {
            const a = document.createElement('a');
            a.href = videoURL;
            a.download = `video-pro-${resKey}-${Date.now()}.mp4`;
            a.click();
        };

        // Auto-open the result modal
        if (typeof openVideoModal === 'function') {
             openVideoModal(videoURL);
        }

        updateLog("🎉 Vídeo gerado com sucesso!");
    } catch (err) {
        console.error("❌ [PRO] Erro catastrófico na geração:", err);
        updateLog(err.message, true);
    } finally {
        setBtnLoading(false);
        if (overlay) overlay.style.display = 'none';
        if (panelOverlay) panelOverlay.style.display = 'none';
        setMediaControlsEnabled(true);
        refreshPreview(); // Restore high-dpi preview
    }
};

// Gallery views toggle is still okay here as it is simple
window.toggleGalleryView = (type) => {
    const gallery = document.getElementById('videoGallery');
    const btnGrid = document.getElementById('btnGridView');
    const btnList = document.getElementById('btnListView');

    if (!gallery || !btnGrid || !btnList) return;

    if (type === 'list') {
        gallery.classList.add('list-view');
        btnGrid.classList.remove('active');
        btnList.classList.add('active');
    } else {
        gallery.classList.remove('list-view');
        btnList.classList.remove('active');
    }
};

window.deleteHistoryItem = (resKey, reverseIndex) => {
    if (!videoHistory[resKey]) return;
    const items = videoHistory[resKey];
    const realIndex = (items.length - 1) - reverseIndex;
    if (realIndex >= 0 && realIndex < items.length) {
        const deleted = items.splice(realIndex, 1)[0];
        if (deleted && deleted.url && deleted.url.startsWith('blob:')) {
            URL.revokeObjectURL(deleted.url);
        }
    }
    saveHistoryToLocal();
    renderGallery(resKey);
};


function switchToEditingMode() {
    const downloadArea = document.getElementById('downloadArea');
    const finalPreview = document.getElementById('finalPreview');
    const canvasEl = document.getElementById('c');
    const progressWrap = document.getElementById('progressWrap');
    const panelOverlay = document.getElementById('exportPanelOverlay');

    if (downloadArea) downloadArea.style.display = 'none';
    if (finalPreview) {
        finalPreview.style.display = 'none';
        finalPreview.src = '';
    }
    if (canvasEl) canvasEl.style.display = 'block';
    if (progressWrap) progressWrap.style.display = 'none';
    if (panelOverlay) panelOverlay.style.display = 'none';
    setMediaControlsEnabled(true);

    refreshPreview();
}

document.getElementById('continueEditingBtn')?.addEventListener('click', switchToEditingMode);

// Modal close on overlay click
document.getElementById('videoModal')?.addEventListener('click', (e) => {
    if (e.target === document.getElementById('videoModal')) closeVideoModal();
});

// Start
loadVideoCount();
updateResolutionSelect();
updatePlaybackControls();
refreshPreview();

// Waveform Controls
const showWaveformToggle = document.getElementById('showWaveform');
if (showWaveformToggle) {
    showWaveformToggle.addEventListener('change', () => {
        const label = document.getElementById('waveformVisibilityLabel');
        if (label) label.innerText = showWaveformToggle.checked ? 'Exibir' : 'Ocultar';
        refreshPreview();
    });
}

const showWaveformSpectrumToggle = document.getElementById('showWaveformSpectrum');
if (showWaveformSpectrumToggle) {
    showWaveformSpectrumToggle.addEventListener('change', () => {
        const label = document.getElementById('waveformSpectrumLabel');
        if (label) label.innerText = showWaveformSpectrumToggle.checked ? 'Exibir Ondas' : 'Ocultar Ondas';
        refreshPreview();
    });
}

['waveformProgressColor', 'waveformBgColor', 'waveformStyle'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
        el.addEventListener('change', (e) => {
            if (id === 'waveformStyle' && !GateKeeper.canUseMostrador(e.target.value)) {
                e.target.value = 'bar';
                refreshPreview();
                return;
            }
            refreshPreview();
        });
        el.addEventListener('input', refreshPreview);
    }
});

// New Waveform sliders and toggles
['waveformXSlider', 'waveformYSlider', 'waveformWidth', 'waveformHeight'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
        el.addEventListener('input', (e) => {
            const val = e.target.value;
            const baseId = id.replace('Slider', '');

            // Sync hidden inputs for draggable X/Y
            const hidden = document.getElementById(baseId);
            if (hidden && id.includes('Slider')) {
                hidden.value = (parseFloat(val) / 100).toFixed(3);
            }

            const valSpan = document.getElementById(baseId + 'Val');
            if (valSpan) {
                if (id === 'waveformHeight') valSpan.innerText = val;
                else {
                    const v = document.getElementById(baseId + 'Val');
                    if (v) v.innerText = val + '%';
                }
            }
            refreshPreview();
        });
    }
});

const showWaveformTimeLabelsToggle = document.getElementById('showWaveformTimeLabels');
if (showWaveformTimeLabelsToggle) {
    showWaveformTimeLabelsToggle.addEventListener('change', () => {
        const label = document.getElementById('waveformTimeLabelsLabel');
        if (label) label.innerText = showWaveformTimeLabelsToggle.checked ? 'Exibir Tempo' : 'Ocultar Tempo';
        refreshPreview();
    });
}

const waveformTimeFontSizeSlider = document.getElementById('waveformTimeFontSize');
if (waveformTimeFontSizeSlider) {
    waveformTimeFontSizeSlider.addEventListener('input', (e) => {
        const val = e.target.value;
        const valSpan = document.getElementById('waveformTimeFontSizeVal');
        if (valSpan) valSpan.innerText = val + 'px';
        refreshPreview();
    });
}

/* Exit Intent Logic */
let exitModalShown = false;

/* Desativado momentaneamente a pedido do usuário 
document.addEventListener("mouseleave", function (e) {
    // Detect if mouse leaves from the top edge
    if (e.clientY <= 0 && !exitModalShown) {
        showExitModal();
    }
}, false);
*/

function showExitModal() {
    const modal = document.getElementById('exitIntentModal');
    if (modal) {
        modal.style.display = 'flex';
        exitModalShown = true;
    }
}

window.closeExitModal = function () {
    const modal = document.getElementById('exitIntentModal');
    if (modal) {
        modal.style.display = 'none';
    }
};

// Close exit modal on overlay click
document.getElementById('exitIntentModal')?.addEventListener('click', (e) => {
    if (e.target === document.getElementById('exitIntentModal')) closeExitModal();
});

// Video Count logic
async function loadVideoCount() {
    try {
        const response = await fetch('/api/video/count', {
            method: 'GET',
            headers: { 'Accept': 'application/json' },
            credentials: 'same-origin'
        });
        if (response.ok) {
            const data = await response.json();
            if (data.success) {
                updateVideoCountBadge(data.total_count);
            }
        }
    } catch (e) {
        console.error("Error loading video count", e);
    }
}

async function incrementVideoCount() {
    // We replaced the redundant POST /api/video/increment logic 
    // because autoSaveVideo() already registers the generation via /api/video/store
    await loadVideoCount();
}

async function autoSaveVideo(blob, resKey, thumb, localVideoData) {
    try {
        const formData = new FormData();
        formData.append('video', blob, 'video.mp4');
        formData.append('music_name', document.getElementById('musicNameInput')?.value || '');
        formData.append('phone', document.getElementById('telefone')?.value || '');
        if (resKey) formData.append('resolution', resKey);
        if (thumb) formData.append('thumbnail', thumb);

        const response = await fetch('/api/video/store', {
            method: 'POST',
            headers: {
                'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.content || ''
            },
            body: formData,
            credentials: 'same-origin'
        });

        if (response.ok) {
            const data = await response.json();
            if (data.success) {
                console.log("Video auto-saved successfully", data.video_id);
                updateLog("✅ Cópia de segurança salva no servidor.");

                // Automatically update credits and plan
                if (data.credits !== undefined) {
                    window.updateUserCredits(data.credits);
                }
                
                // Update total count accurately after valid server save
                if (data.total_count !== undefined) {
                    updateVideoCountBadge(data.total_count);
                }

                // Wait for positive commitment to write to UI
                if (localVideoData && resKey) {
                    console.log(`🎬 [PRO] Adicionando vídeo ao histórico local para ${resKey}:`, localVideoData);
                    if (!window.videoHistory) window.videoHistory = {};
                    if (!window.videoHistory[resKey]) window.videoHistory[resKey] = [];
                    window.videoHistory[resKey].push(localVideoData);
                    if (window.saveHistoryToLocal) {
                        window.saveHistoryToLocal();
                        console.log("🎬 [PRO] saveHistoryToLocal chamado com sucesso.");
                    }

                    if (window.renderGallery) window.renderGallery(resKey);
                    const historySection = document.getElementById('historySection');
                    if (historySection) historySection.style.display = 'block';
                }
            } else {
                showSwal(data.error || "Operação recusada na nuvem. Verifique seu saldo.", "warning");
            }
        } else if (response.status === 402) {
            const data = await response.json();
            if (typeof showUpgradeModal === 'function') {
                showUpgradeModal(data.error || "Limite de conta atingido.");
            } else {
                showSwal(data.error || "Limite da conta atingido (402).", "warning");
            }
        }
    } catch (e) {
        console.error("Error auto-saving video", e);
    }
}

function updateVideoCountBadge(count) {
    const numberEl = document.getElementById('videoCountNumber');
    const badgeEl = document.getElementById('videoCountBadge');
    if (numberEl) numberEl.innerText = count;
    if (badgeEl) {
        badgeEl.style.display = 'flex';
        // Animação de pulso ao atualizar
        badgeEl.style.transform = 'scale(1.1)';
        setTimeout(() => { badgeEl.style.transform = 'scale(1)'; }, 300);
    }
}

window.incrementVideoCount = incrementVideoCount;

window.updateUserCredits = function(credits) {
    window.hmUserCredits = credits;
    window.hmUserPlan = credits > 0 ? 'paid' : 'free';
    
    // Update balance in UI
    const headerEl = document.getElementById('hmUserCreditsHeader');
    const dropdownEl = document.getElementById('hmUserCreditsDropdown');
    
    if (headerEl) headerEl.innerText = credits + ' Cr';
    if (dropdownEl) dropdownEl.innerText = credits;
    
    // Trigger GateKeeper refresh
    if (window.GateKeeper && typeof window.GateKeeper.refresh === 'function') {
        window.GateKeeper.refresh();
    }
};

// --- CREATIVE STYLES (TEMPLATES) INTEGRATION ---

// Initialize templateConfig on window if not present
if (!window.templateConfig) {
    window.templateConfig = {
        background: {
            mode: 'static', // 'static', 'color'
            url: '',
            color: '#0b1220',
            canvasColor: '#0b1220',
            scale: 1.1,
            adjusts: {
                exposure: 0,
                contrast: 0,
                saturation: 0,
                temp: 0,
                tint: 0,
                highlights: 0,
                shadows: 0
            },
            entryAnimation: 'none',
            smoothMove: false,
            smoothIntensity: 1.0
        },
        logo: {
            url: '',
            x: 0.5,
            y: 0.15,
            scale: 0.15,
            opacity: 1,
            entryAnimation: 'fade',
            smoothMove: false
        }
    };
}

document.addEventListener('DOMContentLoaded', () => {
    // 1. Background Type (Radio)
    document.querySelectorAll('input[name="templateBgType"]').forEach(rad => {
        rad.addEventListener('change', (e) => {
            const mode = e.target.value;
            window.templateConfig.background.mode = mode;

            // Toggle UI sections
            const staticControls = document.getElementById('templateBgStaticControls');
            const colorControls = document.getElementById('templateBgColorControls');

            if (staticControls) staticControls.style.display = (mode === 'static') ? 'block' : 'none';
            if (colorControls) colorControls.style.display = (mode === 'color') ? 'block' : 'none';

            refreshPreview();
        });
    });

    // 2. Solid Color & Canvas Color
    document.getElementById('templateBgColorInput')?.addEventListener('input', (e) => {
        window.templateConfig.background.color = e.target.value;
        refreshPreview();
    });
    document.getElementById('templateBgCanvasColor')?.addEventListener('input', (e) => {
        window.templateConfig.background.canvasColor = e.target.value;
        refreshPreview();
    });

    // 3. Gallery Selection
    document.querySelectorAll('.gallery-item-pro').forEach(item => {
        item.addEventListener('click', () => {
            const url = item.getAttribute('data-url');
            window.templateConfig.background.url = url;

            // Highlight selected
            document.querySelectorAll('.gallery-item-pro').forEach(i => i.style.borderColor = 'transparent');
            item.style.borderColor = '#d97706';

            // Hide custom file preview if exists
            const filePreview = document.getElementById('templateBgStaticPreview');
            if (filePreview) filePreview.style.display = 'none';

            refreshPreview();
        });
    });

    // 4. Custom File Upload
    document.getElementById('templateBgStaticInput')?.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (re) => {
                window.templateConfig.background.url = re.target.result;

                // Show preview
                const previewDiv = document.getElementById('templateBgStaticPreview');
                const previewImg = document.getElementById('templateBgStaticImg');
                if (previewDiv && previewImg) {
                    previewImg.src = re.target.result;
                    previewDiv.style.display = 'block';
                }

                // Clear gallery highlighting
                document.querySelectorAll('.gallery-item-pro').forEach(i => i.style.borderColor = 'transparent');

                refreshPreview();
            };
            reader.readAsDataURL(file);
        }
    });

    document.getElementById('templateBgStaticRemove')?.addEventListener('click', () => {
        window.templateConfig.background.url = '';
        document.getElementById('templateBgStaticInput').value = '';
        document.getElementById('templateBgStaticPreview').style.display = 'none';
        refreshPreview();
    });

    // 5. Sliders (Scale & Adjustments)
    const syncSlider = (id, targetPath) => {
        const el = document.getElementById(id);
        const valSpan = document.getElementById(id + 'Value');
        if (!el) return;

        el.addEventListener('input', (e) => {
            const val = parseFloat(e.target.value);
            if (valSpan) valSpan.innerText = (id === 'templateBgStaticScale') ? val + '%' : val;

            // Update deeply nested property
            const keys = targetPath.split('.');
            let obj = window.templateConfig;
            for (let i = 0; i < keys.length - 1; i++) obj = obj[keys[i]];
            obj[keys[keys.length - 1]] = (id === 'templateBgStaticScale') ? val / 100 : val;

            refreshPreview();
        });
    };

    syncSlider('templateBgStaticScale', 'background.scale');
    syncSlider('templateBgExposure', 'background.adjusts.exposure');
    syncSlider('templateBgContrast', 'background.adjusts.contrast');
    syncSlider('templateBgSaturation', 'background.adjusts.saturation');
    syncSlider('templateBgTemp', 'background.adjusts.temp');
    syncSlider('templateBgTint', 'background.adjusts.tint');
    syncSlider('templateBgHighlights', 'background.adjusts.highlights');
    syncSlider('templateBgShadows', 'background.adjusts.shadows');

    // 6. Resets
    document.getElementById('resetBgScale')?.addEventListener('click', () => {
        const slider = document.getElementById('templateBgStaticScale');
        if (slider) {
            slider.value = 110;
            document.getElementById('templateBgStaticScaleValue').innerText = '110%';
            window.templateConfig.background.scale = 1.1;
            refreshPreview();
        }
    });

    document.getElementById('resetBgAdjusts')?.addEventListener('click', () => {
        const adjusts = ['Exposure', 'Contrast', 'Saturation', 'Temp', 'Tint', 'Highlights', 'Shadows'];
        adjusts.forEach(adj => {
            const slider = document.getElementById('templateBg' + adj);
            if (slider) {
                slider.value = 0;
                document.getElementById('templateBg' + adj + 'Value').innerText = '0';
                window.templateConfig.background.adjusts[adj.toLowerCase()] = 0;
            }
        });
        refreshPreview();
    });

    // 7. Animations
    document.getElementById('templateBgEntryAnimation')?.addEventListener('change', (e) => {
        window.templateConfig.background.entryAnimation = e.target.value;
        refreshPreview();
    });

    document.getElementById('templateBgSmoothMove')?.addEventListener('change', (e) => {
        const checked = e.target.checked;
        window.templateConfig.background.smoothMove = checked;

        const container = document.getElementById('templateBgSmoothIntensityContainer');
        if (container) container.style.display = checked ? 'block' : 'none';

        refreshPreview();
    });

    document.getElementById('templateBgSmoothIntensity')?.addEventListener('input', (e) => {
        const val = parseFloat(e.target.value);
        document.getElementById('templateBgSmoothIntensityValue').innerText = val.toFixed(1);
        window.templateConfig.background.smoothIntensity = val;
        refreshPreview();
    });
});

/* --------------------------------------------------
   FORMATTING RESET LOGIC
   -------------------------------------------------- */

window.closeResetModal = function () {
    const modal = document.getElementById('resetFormattingModal');
    if (modal) modal.style.display = 'none';
};

window.toggleResetCheckbox = function (id) {
    const cb = document.getElementById(id);
    if (cb) cb.checked = !cb.checked;
};

window.handleApplyReset = function () {
    const sections = [];
    if (document.getElementById('reset_texts')?.checked) sections.push('texts');
    if (document.getElementById('reset_logo')?.checked) sections.push('logo');
    if (document.getElementById('reset_captions')?.checked) sections.push('captions');
    if (document.getElementById('reset_waveform')?.checked) sections.push('waveform');

    if (sections.length === 0) {
        if (typeof Swal !== 'undefined') {
            Swal.fire({ icon: 'warning', title: 'Atenção', text: 'Selecione ao menos uma seção para resetar.' });
        } else {
            alert('Selecione ao menos uma seção para resetar.');
        }
        return;
    }

    if (typeof Swal !== 'undefined') {
        Swal.fire({
            title: 'Confirmar redefinição?',
            text: "Todas as configurações de tamanho de fonte e posição de elementos no vídeo serão sobrescritas com as configurações iniciais. Deseja continuar?",
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Sim, aplicar!',
            cancelButtonText: 'Cancelar'
        }).then((result) => {
            if (result.isConfirmed) {
                applyInitialFormatting(sections);
                closeResetModal();
                Swal.fire({
                    icon: 'success',
                    title: 'Aplicado!',
                    text: 'As configurações iniciais foram restauradas.',
                    timer: 2000,
                    showConfirmButton: false
                });
            }
        });
    } else {
        if (confirm("Todas as configurações de tamanho de fonte e posição de elementos no vídeo serão sobrescritas com as configurações iniciais. Deseja continuar?")) {
            applyInitialFormatting(sections);
            closeResetModal();
        }
    }
};

function applyInitialFormatting(sections) {
    const formatValue = document.getElementById('socialFormat')?.value || 'v_fhd';
    const type = formatValue.startsWith('v_') ? 'v' : (formatValue.startsWith('q_') ? 'q' : 'h');
    const defaults = window.DEFAULT_FORMATS[type];

    if (!defaults) return;

    sections.forEach(section => {
        const sectionDefaults = defaults[section];
        if (sectionDefaults) {
            Object.keys(sectionDefaults).forEach(id => {
                let el = document.getElementById(id);

                // Support for radio buttons by name if ID not found
                if (!el) {
                    const radios = document.getElementsByName(id);
                    if (radios.length > 0) {
                        radios.forEach(r => {
                            r.checked = (r.value === String(sectionDefaults[id]));
                        });
                        // Dispatch event on the first one to trigger listeners
                        radios[0].dispatchEvent(new Event('change', { bubbles: true }));
                        return;
                    }
                }

                if (el) {
                    if (el.type === 'checkbox') {
                        el.checked = !!sectionDefaults[id];
                    } else {
                        el.value = sectionDefaults[id];
                    }

                    // Special UI logic for logoFloat checkbox
                    if (id === 'logoFloat') {
                        const controls = document.getElementById('logoFloatControls');
                        if (controls) controls.style.opacity = el.checked ? '1' : '0.4';
                    }

                    // Special UI logic for Waveform toggles
                    if (id === 'showWaveformTimeLabels') {
                        const lbl = document.getElementById('waveformTimeLabelsLabel');
                        if (lbl) lbl.innerText = el.checked ? 'Exibir Tempo' : 'Ocultar Tempo';
                    }
                    if (id === 'showWaveformSpectrum') {
                        const lbl = document.getElementById('waveformSpectrumLabel');
                        if (lbl) lbl.innerText = el.checked ? 'Exibir Ondas' : 'Ocultar Ondas';
                    }
                    if (id === 'showWaveform') {
                        const lbl = document.getElementById('waveformVisibilityLabel');
                        if (lbl) lbl.innerText = el.checked ? 'Exibir' : 'Ocultar';
                    }
                    if (id === 'showCaptions') {
                        const lbl = document.getElementById('captionVisibilityLabel');
                        if (lbl) lbl.innerText = el.checked ? 'Exibir' : 'Ocultar';
                    }
                    if (id === 'showComposersText') {
                        const lbl = document.getElementById('composersVisibilityLabel');
                        if (lbl) lbl.innerText = el.checked ? 'Exibir' : 'Ocultar';
                    }
                    if (id === 'showLogo') {
                        const lbl = document.getElementById('logoVisibilityLabel');
                        if (lbl) lbl.innerText = el.checked ? 'Exibir' : 'Ocultar';
                    }
                    if (id === 'showStamp') {
                        const lbl = document.getElementById('stampVisibilityLabel');
                        if (lbl) lbl.innerText = el.checked ? 'Exibir' : 'Ocultar';
                    }

                    el.dispatchEvent(new Event('input', { bubbles: true }));
                    el.dispatchEvent(new Event('change', { bubbles: true }));

                    // Update numeric value spans if they exist
                    updateValueSpan(id, el.value);
                }
            });
        }
    });

    // Handle 'design' section (Shadows/Strokes)
    const designDefaults = defaults['design'];
    if (designDefaults) {
        if (!window.textDesignState) window.textDesignState = {};
        Object.keys(designDefaults).forEach(target => {
            window.textDesignState[target] = JSON.parse(JSON.stringify(designDefaults[target]));
        });
    }

    if (window.refreshPreview) window.refreshPreview();
}

// Event Listeners for Reset Button
document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('btnOpenResetFormats')?.addEventListener('click', () => {
        const modal = document.getElementById('resetFormattingModal');
        if (modal) modal.style.display = 'flex';
    });
});

// For immediate binding if DOM is already ready
if (document.readyState === 'complete' || document.readyState === 'interactive') {
    document.getElementById('btnOpenResetFormats')?.addEventListener('click', () => {
        const modal = document.getElementById('resetFormattingModal');
        if (modal) modal.style.display = 'flex';
    });
}

/* ===== DESIGN POPOVER LOGIC (Shadow/Stroke) ===== */
window.activeDesignTargetId = null;

window.openDesignPopover = function (type, targetId, btnEl) {
    window.activeDesignTargetId = targetId;

    // Close any open popovers
    document.querySelectorAll('.design-popover').forEach(p => p.style.display = 'none');
    document.querySelectorAll('.btn-style-pill').forEach(b => b.classList.remove('active'));

    btnEl.classList.add('active');

    // Ensure state formatting
    if (!window.textDesignState) {
        window.textDesignState = {
            captions: { shadow: { x: 0, y: 10, blur: 10, color: '#000000', opacity: 80 }, stroke: { width: 0, color: '#000000', opacity: 100, style: 'solid', rounded: true } },
            hitText: { shadow: { x: 0, y: 4, blur: 0, color: '#000000', opacity: 50 }, stroke: { width: 3, color: '#000000', opacity: 100, style: 'solid', rounded: true } },
            musicName: { shadow: { x: 0, y: 4, blur: 0, color: '#000000', opacity: 50 }, stroke: { width: 3, color: '#000000', opacity: 100, style: 'solid', rounded: true } },
            phoneText: { shadow: { x: 0, y: 4, blur: 0, color: '#000000', opacity: 50 }, stroke: { width: 3, color: '#000000', opacity: 100, style: 'solid', rounded: true } },
            composers: { shadow: { x: 0, y: 4, blur: 0, color: '#000000', opacity: 50 }, stroke: { width: 3, color: '#000000', opacity: 100, style: 'solid', rounded: true } },
            activeWord: { shadow: { x: 1, y: 4, blur: 0, color: '#ca2b2c', opacity: 100 }, stroke: { width: 19, color: '#7c3aed', opacity: 100, style: 'solid', rounded: true } },
            logo: { shadow: { x: 0, y: 4, blur: 0, color: '#000000', opacity: 50 }, stroke: { width: 0, color: '#ffffff', opacity: 100, style: 'solid', rounded: true } },
            avatar: { shadow: { x: 0, y: 4, blur: 15, color: '#000000', opacity: 50 }, stroke: { width: 3, color: '#ffffff', opacity: 100, style: 'solid', rounded: true } },
            stamp: { shadow: { x: 0, y: 4, blur: 0, color: '#000000', opacity: 50 }, stroke: { width: 0, color: '#ffffff', opacity: 100, style: 'solid', rounded: true } }
        };
    } else {
        // Ensure all objects exist
        ['captions', 'hitText', 'musicName', 'phoneText', 'composers', 'logo', 'avatar', 'activeWord', 'stamp'].forEach(key => {
            if (!window.textDesignState[key]) {
                // Default values for new keys, or ensure existing ones have stroke/shadow
                window.textDesignState[key] = {
                    shadow: { x: 0, y: 4, blur: (key === 'avatar' ? 15 : 0), color: '#000000', opacity: 50 },
                    stroke: { width: (key === 'logo' || key === 'stamp' ? 0 : 3), color: (key === 'activeWord' ? '#ffeb3b' : '#ffffff'), opacity: 100, style: 'solid', rounded: true }
                };
            } else {
                if (!window.textDesignState[key].shadow) window.textDesignState[key].shadow = { x: (key === 'activeWord' ? 1 : 0), y: 4, blur: (key === 'avatar' ? 15 : 0), color: (key === 'activeWord' ? '#ca2b2c' : '#000000'), opacity: (key === 'activeWord' ? 100 : 50) };
                if (!window.textDesignState[key].stroke) window.textDesignState[key].stroke = { width: (key === 'activeWord' ? 19 : (key === 'logo' || key === 'stamp' ? 0 : 3)), color: (key === 'activeWord' ? '#7c3aed' : '#ffffff'), opacity: 100, style: 'solid', rounded: true };
            }
        });
    }

    // SPECIAL CASE: Sync logo target specifically with current logoSettings
    if (targetId === 'logo' && window.logoSettings && window.textDesignState.logo) {
        if (!window.textDesignState.logo.stroke) window.textDesignState.logo.stroke = {};
        if (!window.textDesignState.logo.shadow) window.textDesignState.logo.shadow = {};

        window.textDesignState.logo.stroke.width = window.logoSettings.borderWidth || 0;
        window.textDesignState.logo.stroke.color = window.logoSettings.borderColor || '#ffffff';
        window.textDesignState.logo.stroke.opacity = (window.logoSettings.borderOpacity !== undefined ? window.logoSettings.borderOpacity : 1) * 100;
        window.textDesignState.logo.stroke.style = window.logoSettings.borderStyle || 'solid';
        window.logoSettings.borderStyle = window.textDesignState.logo.stroke.style; // Ensure logoSettings is updated

        window.textDesignState.logo.shadow.blur = window.logoSettings.shadowBlur || 0;
        window.textDesignState.logo.shadow.color = window.logoSettings.shadowColor || '#000000';
        window.textDesignState.logo.shadow.x = window.logoSettings.shadowX || 0;
        window.textDesignState.logo.shadow.y = window.logoSettings.shadowY || 0;
        window.textDesignState.logo.shadow.opacity = window.logoSettings.shadowOpacity || 50;
    }

    // SPECIAL CASE: Sync stamp settings with current stampSettings state
    if (targetId === 'stamp' && window.stampSettings && window.textDesignState.stamp) {
        if (!window.textDesignState.stamp.shadow) {
            window.textDesignState.stamp.shadow = { x: 0, y: 4, blur: 0, color: '#000000', opacity: 50 };
        }
        
        // Sync all shadow properties if blur is > 0
        if (window.stampSettings.shadowBlur > 0) {
            window.textDesignState.stamp.shadow.blur = window.stampSettings.shadowBlur;
            window.textDesignState.stamp.shadow.color = window.stampSettings.shadowColor || '#000000';
            window.textDesignState.stamp.shadow.x = window.stampSettings.shadowX || 0;
            window.textDesignState.stamp.shadow.y = window.stampSettings.shadowY || 0;
            window.textDesignState.stamp.shadow.opacity = window.stampSettings.shadowOpacity || 50;
        }
    }

    const state = window.textDesignState[targetId][type];
    const popover = document.getElementById(`${type}Popover`);

    // Sync UI with state
    if (type === 'shadow') {
        const xEl = document.getElementById('dpShadowX');
        if (xEl) xEl.value = state.x;
        const xVal = document.getElementById('dpShadowXVal');
        if (xVal) xVal.innerText = state.x + 'px';

        const yEl = document.getElementById('dpShadowY');
        if (yEl) yEl.value = state.y;
        const yVal = document.getElementById('dpShadowYVal');
        if (yVal) yVal.innerText = state.y + 'px';

        const blurEl = document.getElementById('dpShadowBlur');
        if (blurEl) blurEl.value = state.blur;
        const blurVal = document.getElementById('dpShadowBlurVal');
        if (blurVal) blurVal.innerText = state.blur + 'px';

        const colorEl = document.getElementById('dpShadowColor');
        if (colorEl) {
            colorEl.value = state.color;
            colorEl.style.backgroundColor = state.color;
        }
        const hexEl = document.getElementById('dpShadowHex');
        if (hexEl) hexEl.value = state.color.replace('#', '');

        const opacityEl = document.getElementById('dpShadowOpacity');
        if (opacityEl) {
            opacityEl.value = state.opacity;
            const opVal = document.getElementById('dpShadowOpacityVal');
            if (opVal) opVal.innerText = state.opacity + '%';
        }
    } else if (type === 'stroke') {
        const roundedEl = document.getElementById('dpStrokeRounded');
        if (roundedEl) {
            roundedEl.checked = state.rounded !== undefined ? state.rounded : true;
            // Hide "Bordas Arredondadas" for logo because it has its own "Arredondamento" control
            const roundedWrapper = document.getElementById('dpStrokeRoundedWrapper');
            if (roundedWrapper) {
                roundedWrapper.style.setProperty('display', (targetId === 'logo') ? 'none' : 'flex', 'important');
            }
        }

        const widthEl = document.getElementById('dpStrokeWidth');
        if (widthEl) widthEl.value = state.width;
        const widthVal = document.getElementById('dpStrokeWidthVal');
        if (widthVal) widthVal.innerText = state.width + 'px';

        const colorEl = document.getElementById('dpStrokeColor');
        if (colorEl) {
            colorEl.value = state.color;
            colorEl.style.backgroundColor = state.color;
        }
        const hexEl = document.getElementById('dpStrokeHex');
        if (hexEl) hexEl.value = state.color.replace('#', '');

        const styleEl = document.getElementById('dpStrokeStyle');
        if (styleEl) styleEl.value = state.style || 'solid';

        const opacityEl = document.getElementById('dpStrokeOpacity');
        if (opacityEl) {
            opacityEl.value = state.opacity;
            const opVal = document.getElementById('dpStrokeOpacityVal');
            if (opVal) opVal.innerText = state.opacity + '%';
        }
    }

    // Position popover relative to button
    if (popover) {
        const btnRect = btnEl.getBoundingClientRect();
        const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
        popover.style.top = `${btnRect.bottom + scrollTop + 8}px`; // Below button
        popover.style.left = `${btnRect.left}px`;
        popover.style.display = 'flex';
    }
};

window.removeDesignStyle = function (type) {
    if (!window.activeDesignTargetId || !window.textDesignState) return;

    // Set opacity to 0 to disable the effect in the renderer
    window.textDesignState[window.activeDesignTargetId][type].opacity = 0;

    // Sync the specific input to reflect 0% visually immediately
    const opacityInput = document.getElementById(type === 'shadow' ? 'dpShadowOpacity' : 'dpStrokeOpacity');
    const opacityVal = document.getElementById(type === 'shadow' ? 'dpShadowOpacityVal' : 'dpStrokeOpacityVal');

    if (opacityInput) opacityInput.value = 0;
    if (opacityVal) opacityVal.innerText = '0%';

    if (window.refreshPreview) window.refreshPreview();

    // Auto-close popovers
    window.closeDesignPopovers();
};

window.closeDesignPopovers = function () {
    document.querySelectorAll('.design-popover').forEach(p => p.style.display = 'none');
    document.querySelectorAll('.btn-style-pill').forEach(b => b.classList.remove('active'));
    if (window.proColorPicker && window.proColorPicker.isOpen) {
        window.proColorPicker.close();
    }
};

// Global click to close popovers when clicking outside
document.addEventListener('click', (e) => {
    const isPopover = e.target.closest('.design-popover');
    const isPill = e.target.closest('.btn-style-pill');
    const isPicker = e.target.closest('.pro-color-picker');
    const isPickerBtn = e.target.closest('.color-picker-btn');

    if (!isPopover && !isPill && !isPicker && !isPickerBtn) {
        window.closeDesignPopovers();
    }
});


// Bind Input Listeners
document.addEventListener('DOMContentLoaded', () => {
    const bindShadowInput = (id, prop) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.addEventListener('input', (e) => {
            if (!window.activeDesignTargetId) return;
            let val = e.target.value;
            if (prop === 'color' && id.includes('Color')) {
                const hexEl = document.getElementById('dpShadowHex');
                if (hexEl) hexEl.value = val.replace('#', '');
            } else if (prop === 'color' && id.includes('Hex')) {
                val = '#' + val;
                const colorEl = document.getElementById('dpShadowColor');
                if (colorEl) colorEl.value = val;
            } else if (['x', 'y', 'blur', 'opacity'].includes(prop)) {
                val = parseFloat(val) || 0;
            }
            window.textDesignState[window.activeDesignTargetId].shadow[prop] = val;

            // Update value label if exists
            const valSpan = document.getElementById(id + 'Val');
            if (valSpan) {
                if (prop === 'opacity') valSpan.innerText = val + '%';
                else if (prop === 'color') { /* no label for color */ }
                else valSpan.innerText = val + 'px';
            }

            // Sync back to hidden input if exists (Legacy Compatibility)
            const hiddenId = window.activeDesignTargetId + 'Shadow' + prop.charAt(0).toUpperCase() + prop.slice(1);
            const hiddenEl = document.getElementById(hiddenId);
            if (hiddenEl) {
                hiddenEl.value = e.target.value;
                hiddenEl.dispatchEvent(new Event('input', { bubbles: true }));
            }

            if (window.refreshPreview) window.refreshPreview();
        });
    };

    const bindStrokeInput = (id, prop) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.addEventListener('input', (e) => {
            if (!window.activeDesignTargetId) return;
            let val = e.target.value;
            if (prop === 'color' && id.includes('Color')) {
                const hexEl = document.getElementById('dpStrokeHex');
                if (hexEl) hexEl.value = val.replace('#', '');
            } else if (prop === 'color' && id.includes('Hex')) {
                val = '#' + val;
                const colorEl = document.getElementById('dpStrokeColor');
                if (colorEl) colorEl.value = val;
            } else if (['width', 'opacity'].includes(prop)) {
                val = parseFloat(val) || 0;
            }
            window.textDesignState[window.activeDesignTargetId].stroke[prop] = val;

            // Update value label if exists
            const valSpan = document.getElementById(id + 'Val');
            if (valSpan) {
                if (prop === 'opacity') valSpan.innerText = val + '%';
                else if (prop === 'color') { /* no label for color */ }
                else valSpan.innerText = val + 'px';
            }

            // Sync back to hidden input if exists (Legacy Compatibility)
            const hiddenId = window.activeDesignTargetId + 'Border' + prop.charAt(0).toUpperCase() + prop.slice(1);
            const hiddenEl = document.getElementById(hiddenId);
            if (hiddenEl) {
                hiddenEl.value = e.target.value;
                hiddenEl.dispatchEvent(new Event('input', { bubbles: true }));
            }

            if (window.refreshPreview) window.refreshPreview();
        });
    };

    bindShadowInput('dpShadowX', 'x');
    bindShadowInput('dpShadowY', 'y');
    bindShadowInput('dpShadowBlur', 'blur');
    bindShadowInput('dpShadowColor', 'color');
    bindShadowInput('dpShadowHex', 'color');
    bindShadowInput('dpShadowOpacity', 'opacity');

    bindStrokeInput('dpStrokeWidth', 'width');
    bindStrokeInput('dpStrokeColor', 'color');
    bindStrokeInput('dpStrokeHex', 'color');
    bindStrokeInput('dpStrokeOpacity', 'opacity');

    // Fixed style selector listener
    const strokeStyleEl = document.getElementById('dpStrokeStyle');
    if (strokeStyleEl) {
        strokeStyleEl.addEventListener('change', (e) => {
            if (!window.activeDesignTargetId) return;
            const val = e.target.value;
            window.textDesignState[window.activeDesignTargetId].stroke.style = val;

            if (window.activeDesignTargetId === 'logo') {
                window.logoSettings.borderStyle = val;
                const hiddenEl = document.getElementById('logoBorderStyle');
                if (hiddenEl) hiddenEl.value = val;
            }
            if (window.refreshPreview) window.refreshPreview();
        });
    }

    const strokeRoundedEl = document.getElementById('dpStrokeRounded');
    if (strokeRoundedEl) {
        strokeRoundedEl.addEventListener('change', (e) => {
            if (!window.activeDesignTargetId) return;
            window.textDesignState[window.activeDesignTargetId].stroke.rounded = e.target.checked;
            if (window.refreshPreview) window.refreshPreview();
        });
    }

    // --- CAPTION & ACTIVE WORD BINDINGS ---
    const bindCaptionProp = (id, target, prop, group = null) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.addEventListener('input', (e) => {
            if (!window.textData || !window.textData.captions) return;
            let val = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
            if (e.target.type === 'range' || e.target.tagName === 'INPUT' && e.target.type === 'number') {
                val = parseFloat(val) || 0;
            }

            const state = (target === 'activeWord') ? window.textData.captions.activeWord : window.textData.captions;
            if (group) {
                if (!state[group]) state[group] = {};
                state[group][prop] = val;
            } else {
                state[prop] = val;
            }
            if (window.refreshPreview) window.refreshPreview();
        });
    };

    // Active Word Stroke
    bindCaptionProp('activeWordStrokeWidth', 'activeWord', 'width', 'stroke');
    bindCaptionProp('activeWordStrokeColor', 'activeWord', 'color', 'stroke');
    bindCaptionProp('activeWordStrokeOpacity', 'activeWord', 'opacity', 'stroke');
    bindCaptionProp('activeWordStrokeStyle', 'activeWord', 'borderStyle', null); // Legacy mapping or keep consistent
    bindCaptionProp('activeWordStrokeRounded', 'activeWord', 'rounded', 'stroke');

    // Active Word Shadow
    bindCaptionProp('activeWordShadowX', 'activeWord', 'x', 'shadow');
    bindCaptionProp('activeWordShadowY', 'activeWord', 'y', 'shadow');
    bindCaptionProp('activeWordShadowBlur', 'activeWord', 'blur', 'shadow');
    bindCaptionProp('activeWordShadowOpacity', 'activeWord', 'opacity', 'shadow');
    bindCaptionProp('activeWordShadowColor', 'activeWord', 'shadowColor', null); // Legacy mapping

    // General Caption Stroke
    bindCaptionProp('captionStrokeWidth', 'captions', 'width', 'stroke');
    bindCaptionProp('captionStrokeColor', 'captions', 'color', 'stroke');
    bindCaptionProp('captionStrokeOpacity', 'captions', 'opacity', 'stroke');
    bindCaptionProp('captionStrokeRounded', 'captions', 'rounded', 'stroke');

    // General Caption Shadow
    bindCaptionProp('captionShadowX', 'captions', 'x', 'shadow');
    bindCaptionProp('captionShadowY', 'captions', 'y', 'shadow');
    bindCaptionProp('captionShadowBlur', 'captions', 'blur', 'shadow');
    bindCaptionProp('captionShadowOpacity', 'captions', 'opacity', 'shadow');
    bindCaptionProp('captionShadowColor', 'captions', 'shadowColor', null);

});

/**
 * FontPicker - Enhanced font selection with hover and keyboard previews
 */
/**
 * CustomSelect - Enhanced selection component with group support and custom previews
 */
class CustomSelect {
    constructor(selectId, options = {}) {
        this.select = document.getElementById(selectId);
        if (!this.select) return;

        this.options = options;
        this.originalValue = this.select.value;
        this.currentValue = this.select.value;
        this.isOpen = false;
        
        this.init();
    }

    init() {
        this.container = document.createElement('div');
        this.container.className = 'font-dropdown custom-select-container'; // Keep font-dropdown for CSS compatibility
        
        this.trigger = document.createElement('div');
        this.trigger.className = 'font-dropdown-trigger';
        this.trigger.tabIndex = 0;
        this.updateTriggerText();
        
        this.menu = document.createElement('div');
        this.menu.className = 'font-dropdown-menu';
        
        this.buildMenu();
        
        this.container.appendChild(this.trigger);
        this.container.appendChild(this.menu);
        
        if (this.select.parentNode) {
            this.select.parentNode.insertBefore(this.container, this.select.nextSibling);
            this.select.style.display = 'none';
        }
        
        this.select.customSelectInstance = this;
        this.bindEvents();
    }
    
    update() {
        this.buildMenu();
        this.updateTriggerText();
    }

    updateTriggerText() {
        const selectedOption = this.select.options[this.select.selectedIndex];
        this.trigger.innerHTML = `<span>${selectedOption ? selectedOption.text : 'Selecione...'}</span> <i class="fas fa-chevron-down ms-2" style="font-size: 10px; opacity: 0.5;"></i>`;
    }

    buildMenu() {
        this.menu.innerHTML = '';
        const groups = this.select.querySelectorAll('optgroup');
        
        if (groups.length > 0) {
            groups.forEach(group => {
                const groupLabel = document.createElement('div');
                groupLabel.className = 'font-group-label';
                groupLabel.innerText = group.label;
                this.menu.appendChild(groupLabel);
                
                group.querySelectorAll('option').forEach(opt => {
                    this.addOptionToMenu(opt);
                });
            });
        } else {
            this.select.querySelectorAll('option').forEach(opt => {
                this.addOptionToMenu(opt);
            });
        }
    }

    addOptionToMenu(opt) {
        const item = document.createElement('div');
        let className = 'font-item';
        if (opt.value === this.currentValue) className += ' active';
        if (opt.disabled) className += ' pro-locked-option';
        
        item.className = className;
        item.dataset.value = opt.value;
        
        if (opt.disabled) {
            item.innerHTML = `<span style="opacity: 0.6">${opt.text}</span> <i class="fas fa-lock" style="font-size: 11px; color: #94a3b8; float: right; margin-top: 4px;"></i>`;
            item.title = 'Disponível apenas com créditos';
            item.addEventListener('mousedown', (e) => {
                e.preventDefault();
                e.stopPropagation();
                if (window.GateKeeper && typeof window.GateKeeper.notifyPro === 'function') {
                    window.GateKeeper.notifyPro(this.select.id === 'socialFormat' ? 'Formato de Exportação' : opt.text);
                }
            });
        } else {
            item.innerText = opt.text;
            item.addEventListener('mouseenter', () => this.previewItem(opt.value));
            item.addEventListener('click', (e) => {
                e.stopPropagation();
                this.selectOption(opt.value);
            });
        }
        
        this.menu.appendChild(item);
    }

    bindEvents() {
        this.trigger.addEventListener('click', (e) => {
            e.stopPropagation();
            this.toggleMenu();
        });

        document.addEventListener('click', (e) => {
            if (!this.container.contains(e.target)) {
                this.closeAndRevert();
            }
        });

        this.trigger.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') this.closeAndRevert();
            if (e.key === 'Enter' || e.key === ' ') {
                if (!this.isOpen) this.toggleMenu();
                else this.selectOption(this.currentValue);
            }
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                e.preventDefault();
                this.navigate(e.key === 'ArrowDown' ? 1 : -1);
            }
        });
        
        this.select.addEventListener('input', () => {
            this.currentValue = this.select.value;
            this.originalValue = this.currentValue;
            this.updateTriggerText();
            this.updateActiveItem();
        });
    }

    toggleMenu() {
        if (this.isOpen) {
            this.closeAndRevert();
        } else {
            this.open();
        }
    }

    open() {
        // Close other custom selects
        document.querySelectorAll('.font-dropdown-menu.show').forEach(m => m.classList.remove('show'));
        
        this.isOpen = true;
        this.menu.classList.add('show');
        this.originalValue = this.select.value;
        this.container.style.zIndex = '100000';
    }

    closeAndRevert() {
        if (!this.isOpen) return;
        this.isOpen = false;
        this.menu.classList.remove('show');
        this.container.style.zIndex = '';
        
        this.select.value = this.originalValue;
        this.previewItem(this.originalValue);
        this.updateTriggerText();
        this.updateActiveItem();
    }

    previewItem(value) {
        this.select.value = value;
        this.updateTriggerText();
        
        // Font specific logic
        if (this.select.id === 'textFont' || this.select.id === 'captionFontFamily') {
            if (typeof loadGoogleFont === 'function') loadGoogleFont(value);
        }
        
        if (typeof refreshPreview === 'function') refreshPreview();
    }

    selectOption(value) {
        this.currentValue = value;
        this.originalValue = value;
        this.select.value = value;
        
        this.updateTriggerText();
        this.updateActiveItem();
        this.isOpen = false;
        this.menu.classList.remove('show');
        this.container.style.zIndex = '';
        
        this.select.dispatchEvent(new Event('change', { bubbles: true }));
        this.select.dispatchEvent(new Event('input', { bubbles: true }));
    }

    navigate(dir) {
        const options = Array.from(this.select.querySelectorAll('option'));
        let index = options.findIndex(opt => opt.value === this.select.value);
        
        let newIndex = index + dir;
        if (newIndex >= 0 && newIndex < options.length) {
            const newValue = options[newIndex].value;
            this.previewItem(newValue);
            this.updateActiveItem();

            if (this.isOpen) {
                const activeItem = this.menu.querySelector(`.font-item[data-value="${newValue}"]`);
                if (activeItem) activeItem.scrollIntoView({ block: 'nearest' });
            }
            
            if (!this.isOpen) {
                this.originalValue = newValue;
                this.currentValue = newValue;
                this.select.dispatchEvent(new Event('change', { bubbles: true }));
            }
        }
    }

    updateActiveItem() {
        this.menu.querySelectorAll('.font-item').forEach(item => {
            item.classList.toggle('active', item.dataset.value === this.select.value);
        });
    }
}

// Initialize pickers
document.addEventListener('DOMContentLoaded', () => {
    // Re-initialize logic
    const initCustomSelects = () => {
        // IDs específicos solicitados
        const targetIds = [
            'textFont', 'captionFontFamily', 'captionTextCase', 
            'stampAnimation', 'waveformStyle', 'entranceAnimation', 
            'exitAnimation', 'activeWordEntrance', 'templateBgGradientType',
            'templateBgEntryAnimation'
        ];
        
        targetIds.forEach(id => {
            const el = document.getElementById(id);
            if (el && !el.dataset.customSelectInit) {
                new CustomSelect(id);
                el.dataset.customSelectInit = 'true';
            }
        });

        // Todos que tenham a classe custom-select
        document.querySelectorAll('select.custom-select').forEach(el => {
            if (!el.dataset.customSelectInit) {
                new CustomSelect(el.id || ('cs-' + Math.random().toString(36).substr(2, 9)));
                el.dataset.customSelectInit = 'true';
            }
        });
        
        if (window.GateKeeper) window.GateKeeper.refresh();
    };

    setTimeout(initCustomSelects, 500);

    // Global observer for dynamic selects (like scene transitions)
    const observer = new MutationObserver((mutations) => {
        let shouldInit = false;
        mutations.forEach(m => {
            if (m.addedNodes.length > 0) shouldInit = true;
        });
        if (shouldInit) {
            clearTimeout(window.__customSelectInitTimeout);
            window.__customSelectInitTimeout = setTimeout(initCustomSelects, 100);
        }
    });

    observer.observe(document.body, { childList: true, subtree: true });
});
// Build: 1775511881

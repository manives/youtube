/* Persistence Module - v1.1.0 */
import { log, formatTime } from './utils.js';
import { previewRenderer } from './preview.js';

/**
 * Collects all current UI values and state into a single configuration object.
 */
export function getFullConfig() {
    const config = {
        version: "1.200",
        timestamp: new Date().toISOString(),
        audioFileName: window.currentAudioFileName || window._importedAudioFileName || '',
        templateConfig: window.templateConfig || {},
        currentCaptions: window.currentCaptions || window.subtitlesData || [],
        subtitlesData: window.currentCaptions || window.subtitlesData || [], // Redundancy for older exports
        backgroundImages: window.backgroundImages || [],
        backgroundModeStates: window.backgroundModeStates || {},
        modeRanges: window.modeRanges || {},
        generationContext: {
            activeTab: window.GenerationContext?.activeTab || 'color'
        },
        ui: {}
    };

    // Collect all standard input values
    const inputIds = [
        'socialFormat', 'customWidth', 'customHeight', 'backgroundColor',
        'hitTextInput', 'showHitText', 'hitTextFontSize',
        'musicNameInput', 'showMusicName', 'musicNameFontSize',
        'phoneTextPrefix', 'showPhoneText', 'phoneFontSize',
        'compositoresInput', 'showComposersText', 'composersFontSize',
        'textDisplayDuration', 'textEntryAnimation', 'textExitAnimation', 'textFontFamily',
        'randomTransitions', 'enableAutoSubtitles',
        'templateCaptionFontSize', 'templateCaptionFontFamily', 'templateCaptionColor', 'templateCaptionBold', 'templateCaptionTextCase',
        'templateLogoSize', 'templateLogoBorderRadius', 'templateLogoOpacity', 'templateLogoEntryAnimation', 'templateLogoSmoothMove', 'templateLogoSmoothIntensity',
        'templateAnimationSelect', 'templateBgColorInput', 'templateBgCanvasColor', 'templateBgStaticScale',
        'templateBgExposure', 'templateBgContrast', 'templateBgSaturation', 'templateBgTemp', 'templateBgTint', 'templateBgHighlights', 'templateBgShadows',
        'templateBgEntryAnimation', 'templateBgSmoothMove', 'templateBgSmoothIntensity',
        'templateWaveformEnabled', 'templateWaveformColorPrimary', 'templateWaveformColorSecondary', 'templateWaveformStyle',
        'telefone'
    ];

    inputIds.forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            config.ui[id] = el.type === 'checkbox' ? el.checked : el.value;
        }
    });

    // Handle Radio Button Groups
    const radioNames = ['backgroundType', 'templateCaptionMode', 'templateBgType'];
    radioNames.forEach(name => {
        const checked = document.querySelector(`input[name="${name}"]:checked`);
        if (checked) {
            config.ui[`radio_${name}`] = checked.value;
        }
    });

    // Handle country code specifically
    config.ui['countryCode'] = document.getElementById('countryCode-telefone')?.textContent || '+55';

    // Handle Audio Trim Range Sliders
    config.audioTrim = [];
    document.querySelectorAll('.tab-range-container').forEach((container, index) => {
        const start = container.querySelector('.rs-start');
        const end = container.querySelector('.rs-end');
        if (start && end) {
            config.audioTrim.push({
                index,
                start: parseFloat(start.value),
                end: parseFloat(end.value)
            });
        }
    });

    // Capture current audio name if possible
    const audioInput = document.getElementById('audio');
    if (audioInput && audioInput.files && audioInput.files[0]) {
        config.audioName = audioInput.files[0].name;
    }

    return config;
}

/**
 * Exports the current configuration as a JSON file.
 */
export function exportConfig() {
    try {
        const config = getFullConfig();
        const musicName = config.ui?.musicNameInput || 'parametros-compositor';

        // v1.210: Normalizar caracteres especiais e remover acentos
        const normalizedMusicName = musicName
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/[^a-z0-9]/gi, '_')
            .toLowerCase();

        const fileName = `${normalizedMusicName}-${Date.now()}.json`;

        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(config, null, 4));
        const downloadAnchorNode = document.createElement('a');
        downloadAnchorNode.setAttribute("href", dataStr);
        downloadAnchorNode.setAttribute("download", fileName);
        document.body.appendChild(downloadAnchorNode);
        downloadAnchorNode.click();
        downloadAnchorNode.remove();
        log('[Persistence] Configuração exportada com sucesso.');
    } catch (err) {
        console.error('[Persistence] Erro ao exportar:', err);
        window.showSwal('Erro ao salvar as parametrizações.', 'error');
    }
}

/**
 * Imports configuration from a JSON object and updates the UI/State.
 * @param {Object} config 
 */
export function applyConfig(config) {
    if (!config || typeof config !== 'object') return;
    console.log('[Persistence] Iniciando aplicação da configuração:', config);
    log('[Persistence] Iniciando aplicação da configuração...');

    log('[Persistence] Iniciando aplicação da configuração...');

    // 1. Restore UI elements (Inputs & Checkboxes)
    if (config.ui) {
        Object.entries(config.ui).forEach(([id, value]) => {
            // Handle Radios separately
            if (id.startsWith('radio_')) {
                const name = id.replace('radio_', '');
                const radio = document.querySelector(`input[name="${name}"][value="${value}"]`);
                if (radio) {
                    radio.checked = true;
                    // Trigger change for UI logic dependency
                    radio.dispatchEvent(new Event('change', { bubbles: true }));
                }
                return;
            }

            if (id === 'textDisplayDuration') {
                console.log(`[PersistenceDebug] Applying ${id} = ${value} (Type: ${typeof value})`);
            }
            const el = document.getElementById(id);
            if (el) {
                if (el.type === 'checkbox') {
                    el.checked = !!value;
                } else {
                    el.value = value;
                }
                if (id === 'textDisplayDuration') {
                    console.log(`[PersistenceDebug] element value is now: ${el.value}`);
                }
                // Trigger events for reactive UI
                el.dispatchEvent(new Event('change', { bubbles: true }));
                el.dispatchEvent(new Event('input', { bubbles: true }));

                // Special case for sliders that have "Value" labels
                const label = document.getElementById(id + 'Value');
                if (label) {
                    label.textContent = value;
                    if (id.includes('Opacity') || id.includes('Size') || id.includes('BorderRadius') || id.includes('Scale')) {
                        label.textContent = value + (id.includes('Intensity') ? '' : '%');
                    }
                }
            }
        });

        // Restore country code if present
        if (config.ui.countryCode) {
            const codeEl = document.getElementById('countryCode-telefone');
            if (codeEl) codeEl.textContent = config.ui.countryCode;
        }
    }

    // 2. Restore Global Objects
    if (config.templateConfig) {
        if (!window.templateConfig) window.templateConfig = {};

        // v1.220: Safe merge for background/logo to preserve references
        if (config.templateConfig.background) {
            if (!window.templateConfig.background) window.templateConfig.background = {};
            Object.assign(window.templateConfig.background, config.templateConfig.background);
        }
        if (config.templateConfig.logo) {
            if (!window.templateConfig.logo) window.templateConfig.logo = {};
            Object.assign(window.templateConfig.logo, config.templateConfig.logo);
        }

        // Merge other root properties of templateConfig
        const { background, logo, ...rest } = config.templateConfig;
        Object.assign(window.templateConfig, rest);

        // Fix potential property name mismatches from older exports or flat UI mapping
        if (config.ui?.templateBgCanvasColor) window.templateConfig.background.color = config.ui.templateBgCanvasColor;
        if (config.ui?.radio_templateBgType) window.templateConfig.background.mode = config.ui.radio_templateBgType;

        // v1.220: Bypass entrance animations for static preview
        window._bgAnimStart = Date.now() / 1000 - 10;
        window._logoAnimStart = Date.now() / 1000 - 10;
    }

    // In-place update for Captions (currentCaptions & subtitlesData)
    const newCaptions = config.currentCaptions || config.subtitlesData || [];

    // v1.240 Sync window.currentCaptions
    if (!window.currentCaptions) window.currentCaptions = [];
    window.currentCaptions.splice(0, window.currentCaptions.length, ...newCaptions);

    // v1.240 Sync window.subtitlesData
    if (!window.subtitlesData) window.subtitlesData = [];
    if (Array.isArray(window.subtitlesData)) {
        window.subtitlesData.splice(0, window.subtitlesData.length, ...newCaptions);
    } else {
        window.subtitlesData = window.currentCaptions;
    }

    // v12.8: Store imported audio filename and music name for caption preservation
    const importedAudioName = config.audioFileName || config.audioName || '';
    if (importedAudioName) {
        window._importedAudioFileName = importedAudioName;
        window.currentAudioFileName = importedAudioName; // v1.237 Restore active audio filename reference
        console.log('[PersistenceDebug] Imported audio filename:', importedAudioName);
    }
    if (config.ui?.musicNameInput) {
        window._importedMusicName = config.ui.musicNameInput;
        console.log('[PersistenceDebug] Imported music name:', config.ui.musicNameInput);
    }

    // In-place update for Background Images
    if (config.backgroundImages && window.backgroundImages) {
        window.backgroundImages.splice(0, window.backgroundImages.length, ...config.backgroundImages);
    } else if (config.backgroundImages) {
        window.backgroundImages = config.backgroundImages;
    }

    // Update backgroundModeStates if exported
    if (config.backgroundModeStates && window.backgroundModeStates) {
        // v1.240: Safe merge to preserve references
        Object.keys(config.backgroundModeStates).forEach(mode => {
            if (Array.isArray(config.backgroundModeStates[mode])) {
                if (!window.backgroundModeStates[mode]) window.backgroundModeStates[mode] = [];
                window.backgroundModeStates[mode].splice(0, window.backgroundModeStates[mode].length, ...config.backgroundModeStates[mode]);
            }
        });
    }
    if (config.generationContext && config.generationContext.activeTab) {
        if (window.GenerationContext) window.GenerationContext.activeTab = config.generationContext.activeTab;
    }

    // 3. UI replenishment (Side-effects)

    // v12.7: Removed Audio Trim restoration to satisfy user request for "pre-import stability"
    // This prevents stale ranges from the JSON from breaking the current audio preview duration.

    // Refresh background images list UI if function exists
    if (typeof window.renderImagesList === 'function') {
        window.renderImagesList();
    }

    // Refresh timeline visualizer
    if (typeof window.renderTimeline === 'function') {
        window.renderTimeline();
    }

    // Sync Caption UI Buttons
    if (window.currentCaptions && window.currentCaptions.length > 0) {
        // Show edit/view buttons
        const btnView = document.getElementById('viewCaptionsBtn');
        const btnEditTemplate = document.getElementById('templateEditCaptionsBtn');
        const btnExpand = document.getElementById('expandBtn');
        const emptyState = document.getElementById('captionsEmptyState');
        const contentWrapper = document.getElementById('captionsContentWrapper');
        const rangeContainer = document.getElementById('rangeCaptionsContainer');

        if (btnView) btnView.style.display = 'flex';
        if (btnEditTemplate) btnEditTemplate.style.display = 'flex';
        if (btnExpand) btnExpand.style.display = 'flex';
        if (emptyState) emptyState.style.display = 'none';
        if (contentWrapper) contentWrapper.style.display = 'block';
        if (rangeContainer) rangeContainer.style.display = 'block';

        // Refresh subtitles list UI
        if (typeof window.renderCaptionList === 'function') {
            window.renderCaptionList();
        }

        // v1.126: Force enable captions in templateConfig
        if (window.templateConfig) {
            if (!window.templateConfig.captions) window.templateConfig.captions = {};
            window.templateConfig.captions.enabled = true;
            // v1.231: FIX Reference decoupling - link back to currentCaptions
            window.templateConfig.captions.data = window.currentCaptions;

            // v1.126: Restore visibility if present
            if (typeof config.templateConfig.captions.visible !== 'undefined') {
                window.templateConfig.captions.visible = config.templateConfig.captions.visible;
            } else {
                window.templateConfig.captions.visible = true; // Default
            }
        }

        // Show toggle button
        const btnToggle = document.getElementById('templateToggleCaptionsBtn');
        if (btnToggle) {
            btnToggle.style.display = 'flex';
            updateCaptionToggleUI();
        }
    }

    // Refresh template logo preview
    if (window.templateConfig?.logo?.url) {
        const logoUrl = window.templateConfig.logo.url;
        const logoImg = document.getElementById('templateLogoImg');
        const logoPreview = document.getElementById('templateLogoPreview');
        if (logoImg && logoPreview) {
            logoImg.src = logoUrl;
            logoPreview.style.display = 'block';
        }

        // v1.220: Pre-load logo for PreviewRenderer
        const img = new Image();
        img.onload = () => {
            if (typeof window.forceTemplatePreviewUpdate === 'function') {
                window.forceTemplatePreviewUpdate();
            }
        };
        img.src = logoUrl;
    }

    // Refresh template background preview
    if (window.templateConfig?.background?.staticUrl) {
        const bgUrl = window.templateConfig.background.staticUrl;
        const bgImg = document.getElementById('templateBgStaticImg');
        const bgPreview = document.getElementById('templateBgStaticPreview');

        if (bgImg && bgPreview) {
            bgImg.src = bgUrl;
            bgPreview.style.display = 'block';
        }

        // v1.176: Highlight gallery item
        const galleryItems = document.querySelectorAll('.gallery-item');
        if (galleryItems) {
            galleryItems.forEach(item => {
                const itemUrl = item.getAttribute('data-url');
                if (itemUrl === bgUrl) {
                    item.style.borderColor = '#d97706';
                } else {
                    item.style.borderColor = 'transparent';
                }
            });
        }

        // v1.220: Sync Mode Radios correctly
        const bgMode = window.templateConfig.background.mode || 'static';
        const radioMode = document.querySelector(`input[name="templateBgType"][value="${bgMode}"]`);
        if (radioMode) {
            radioMode.checked = true;
            radioMode.dispatchEvent(new Event('change', { bubbles: true }));
        }

        const captionMode = window.templateConfig.captions?.mode || 'phrase';
        const radioCap = document.querySelector(`input[name="templateCaptionMode"][value="${captionMode}"]`);
        if (radioCap) radioCap.checked = true;

        // v1.176: Sync Scale Controls
        const scaleContainer = document.getElementById('templateBgScaleContainer');
        const scaleSlider = document.getElementById('templateBgStaticScale');
        const scaleValue = document.getElementById('templateBgStaticScaleValue');
        const savedScale = window.templateConfig.background.staticScale || 1.1;

        if (scaleContainer) scaleContainer.style.display = 'block';
        if (scaleSlider) {
            scaleSlider.value = Math.round(savedScale * 100);
            if (scaleValue) scaleValue.textContent = scaleSlider.value + '%';
        }

        // v1.176: Pre-load image for PreviewRenderer
        const img = new Image();
        img.onload = () => {
            window.templateConfig.background.staticElement = img;
            if (typeof window.forceTemplatePreviewUpdate === 'function') {
                window.forceTemplatePreviewUpdate();
            }
        };
        img.src = bgUrl;
    }

    // Switch to correct tab visually
    if (config.generationContext && config.generationContext.activeTab) {
        const tabToClick = document.querySelector(`.bg-type-tab[data-value="${config.generationContext.activeTab}"]`);
        if (tabToClick) {
            tabToClick.click();
        }
    }

    // 4. PREVIEW: Trigger update of static preview
    if (typeof window.forceTemplatePreviewUpdate === 'function') {
        window.forceTemplatePreviewUpdate();
    } else if (typeof window.updateStaticPreview === 'function') {
        window.updateStaticPreview();
    }

    // 5. Sync Preview Renderer (Active Canvas)
    if (previewRenderer && previewRenderer.syncData) {
        previewRenderer.syncData();
    }

    // v12.4: Trigger Global Sync Hub to ensure all components recognize new DOM values
    if (typeof window.forceGlobalSync === 'function') {
        window.forceGlobalSync();
    } else {
        // Fallbacks if hub not yet available
        if (window.previewRenderer) window.previewRenderer.syncData();
        if (typeof window.syncAllPreviewTexts === 'function') window.syncAllPreviewTexts();
    }

    // Show partner message after import
    const partnerMessage = document.getElementById('persistencePartnerMessage');
    if (partnerMessage) {
        partnerMessage.style.display = 'block';
    }

    log('[Persistence] Configuração aplicada com sucesso.');

    // 6. Success Alert with Metadata & Validation
    const audioName = config.audioName || 'Não identificado';
    const musicName = config.ui?.musicNameInput || 'Não identificada';

    // v1.220: Check audio file mismatch
    const audioInput = document.getElementById('audio');
    const currentAudioName = audioInput?.files?.[0]?.name;
    const isMismatch = currentAudioName && audioName !== 'Não identificado' && currentAudioName !== audioName;

    if (window.Swal) {
        let alertConfig = {
            title: 'Importação concluída!',
            html: `<div style="text-align: center; font-family: 'Outfit', sans-serif;">
                    <div style="margin-bottom: 15px;">
                        <p style="margin: 0; font-weight: bold; font-size: 18px; color: #333;">Arquivo de áudio</p>
                        <p style="margin: 0; color: #4CAF50; font-size: 18px;">${audioName}</p>
                    </div>
                    <div style="margin-bottom: 10px;">
                        <p style="margin: 0; font-weight: bold; font-size: 18px; color: #333;">Nome da Música</p>
                        <p style="margin: 0; color: #c2410c; font-size: 18px;">${musicName}</p>
                    </div>
                    ${isMismatch ? `<div style="margin-top:15px; padding:12px; background:#fff3cd; border-radius:10px; border:1px solid #ffeeba; color:#856404; font-size:13px; text-align: left;">
                        <i class="fas fa-exclamation-triangle"></i> <b>Atenção:</b> O arquivo de áudio parece ser diferente do original desta parametrização. Sugerimos gerar as legendas novamente para garantir a sincronia.
                    </div>` : ''}
                   </div>`,
            icon: isMismatch ? 'warning' : 'success',
            confirmButtonText: 'OK',
            confirmButtonColor: '#fe024c',
            customClass: {
                title: 'swal2-title-custom'
            }
        };

        window.Swal.fire(alertConfig);
    } else {
        let msg = `Importação concluída!\n\nÁudio: ${audioName}\nMúsica: ${musicName}`;
        if (isMismatch) msg += `\n\nATENÇÃO: O áudio atual (${currentAudioName}) é diferente do original (${audioName}). Recomenda-se regerar legendas.`;
        window.showSwal(msg, isMismatch ? 'warning' : 'success');
    }
}

/**
 * v1.126: Alterna a visibilidade das legendas
 */
export function toggleCaptionVisibility() {
    if (!window.templateConfig) window.templateConfig = {};
    if (!window.templateConfig.captions) window.templateConfig.captions = { enabled: true };

    const isVisible = window.templateConfig.captions.visible !== false;
    window.templateConfig.captions.visible = !isVisible;

    log(`[Persistence] Visibilidade das legendas alterada para: ${window.templateConfig.captions.visible}`);

    updateCaptionToggleUI();

    // Atualizar preview
    if (typeof window.forceTemplatePreviewUpdate === 'function') {
        window.forceTemplatePreviewUpdate();
    }
    if (previewRenderer && previewRenderer.syncData) {
        previewRenderer.syncData();
    }
}

/**
 * v1.126: Atualiza a UI do botão de alternância
 */
export function updateCaptionToggleUI() {
    const btn = document.getElementById('templateToggleCaptionsBtn');
    if (!btn) return;

    const isVisible = !window.templateConfig?.captions || window.templateConfig.captions.visible !== false;
    const span = btn.querySelector('span');
    const icon = btn.querySelector('i');

    if (isVisible) {
        if (span) span.textContent = 'Ocultar legenda';
        if (icon) {
            icon.className = 'fas fa-eye-slash';
        }
        btn.style.background = '#f8fafc';
        btn.style.color = '#1e293b';
        btn.style.borderColor = '#e2e8f0';
    } else {
        if (span) span.textContent = 'Ativar legenda';
        if (icon) {
            icon.className = 'fas fa-eye';
        }
        btn.style.background = '#eff6ff';
        btn.style.color = '#1d4ed8';
        btn.style.borderColor = '#bfdbfe';
    }
}

/**
 * v1.126: Inicializa o listener do botão
 */
export function setupCaptionToggle() {
    const btn = document.getElementById('templateToggleCaptionsBtn');
    if (btn) {
        btn.addEventListener('click', () => toggleCaptionVisibility());
    }

    // v1.126: Mostrar botão quando novas legendas forem carregadas/geradas
    document.addEventListener('subtitlesLoaded', (e) => {
        const captions = e.detail;
        if (captions && captions.length > 0 && btn) {
            btn.style.display = 'flex';
            updateCaptionToggleUI();
        } else if (btn) {
            btn.style.display = 'none';
        }
    });
}

/**
 * Sets up event listeners for the persistence buttons.
 */
export function setupPersistence() {
    const btnImport = document.getElementById('btnImportConfig');
    const btnExport = document.getElementById('btnExportConfig');
    const inputImport = document.getElementById('importConfig');

    if (btnExport) {
        btnExport.addEventListener('click', () => {
            exportConfig();
        });
    }

    if (btnImport && inputImport) {
        btnImport.addEventListener('click', () => {
            inputImport.click();
        });

        inputImport.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (!file) return;

            const reader = new FileReader();
            reader.onload = (event) => {
                try {
                    const config = JSON.parse(event.target.result);
                    applyConfig(config);
                    // Reset input
                    inputImport.value = '';
                } catch (err) {
                    console.error('[Persistence] Erro no parse do JSON:', err);
                    window.showSwal('Arquivo JSON inválido.', 'error');
                }
            };
            reader.readAsText(file);
        });
    }

    log('[Persistence] Listeners configurados.');
    setupCaptionToggle();
}

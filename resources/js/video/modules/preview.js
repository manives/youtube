
import { currentGeneration, modeRanges, templatePreviewState } from './state.js';
import { log, getCoverPosition, wrapTextBottomUp, drawImageWithZoom, getImagePosition } from './utils.js';
import { getAudioDuration } from './audio.js';
import * as animations from './animations.js';

// Helper for video dimensions (needs to be available)
const getVideoDimensions = () => {
    const format = document.getElementById('socialFormat')?.value || '9:16';
    if (format === 'custom') {
        return {
            width: parseInt(document.getElementById('customWidth')?.value) || 1080,
            height: parseInt(document.getElementById('customHeight')?.value) || 1920
        };
    }
    const formats = {
        '9:16': { width: 1080, height: 1920 },
        '1:1': { width: 1080, height: 1080 },
        '16:9': { width: 1920, height: 1080 },
        '4:5': { width: 1080, height: 1530 } // Adjusted to typical 4:5
    };
    return formats[format] || { width: 1080, height: 1920 };
};

export const previewRenderer = {
    canvas: null,
    ctx: null,
    animationFrameId: null,
    currentMode: 'color',
    imageCache: new Map(),
    _resizeTimeout: null,

    // Web Audio API
    audioContext: null,
    analyser: null,
    gainNode: null,
    dataArray: null,
    source: null,

    state: {
        totalDuration: 0,
        color: { backgroundColor: '#0b1220' },
        image: { images: [], currentIndex: 0, transitionProgress: 0 },
        video_with_captions: { captions: [], currentCaption: null, currentImage: null },
        templates: { logo: null, animation: 'liquid_blobs', params: {}, captions: [] }
    },

    texts: {
        telefone: '+55 (71) 988855400',
        compositores: 'Digite os compositores acima',
        prefix: 'Chama no PV',
        hitText: 'Achou seu hit?',
        showComposers: true,
        showPhone: true,
        showHit: true,
        musicName: '',
        showMusicName: true,
        fontFamily: 'Arial, sans-serif',
        hitTextSize: 50,
        musicNameSize: 70,
        phoneSize: 50,
        composersSize: 40,
        captionSize: 35,
        yOffset: 0
    },

    init() {
        this.canvas = document.getElementById('universalPreviewCanvas');
        if (!this.canvas) {
            console.error('Canvas universal não encontrado');
            return false;
        }
        this.ctx = this.canvas.getContext('2d');

        // Initial syncs
        const selectedType = document.querySelector('input[name="backgroundType"]:checked')?.value || 'color';
        this.currentMode = selectedType;

        this.syncData();
        this.start();

        console.log('[PreviewRenderer] Inicializado.', this.currentMode);
        return true;
    },

    updateSize() {
        if (!this.canvas) return;
        if (this._resizeTimeout) clearTimeout(this._resizeTimeout);
        this._resizeTimeout = setTimeout(() => {
            const dimensions = getVideoDimensions();
            if (this.canvas.width !== dimensions.width || this.canvas.height !== dimensions.height) {
                this.canvas.width = dimensions.width;
                this.canvas.height = dimensions.height;
                this.render();
            }
        }, 50);
    },

    syncData() {
        // Sync Inputs
        const getVal = (id, def) => document.getElementById(id)?.value || def;
        const getCheck = (id, def) => document.getElementById(id) ? document.getElementById(id).checked : def;

        this.texts.hitText = getVal('hitTextInput', 'Achou seu hit?');
        this.texts.showHit = getCheck('showHitText', true);
        this.texts.musicName = getVal('musicNameInput', '');
        this.texts.showMusicName = getCheck('showMusicName', true);
        this.texts.prefix = getVal('phoneTextPrefix', 'Chama no PV');
        this.texts.showPhone = getCheck('showPhoneText', true);
        this.texts.showComposers = getCheck('showComposersText', true);
        this.texts.displayDuration = parseFloat(getVal('textDisplayDuration', 0)) || 0;
        this.texts.textPosition = 'base';
        this.texts.fontFamily = getVal('textFontFamily', 'Outfit, Arial, sans-serif');

        this.texts.hitTextSize = parseFloat(getVal('hitTextFontSize', 50));
        this.texts.musicNameSize = parseFloat(getVal('musicNameFontSize', 70));
        this.texts.phoneSize = parseFloat(getVal('phoneFontSize', 50));
        this.texts.composersSize = parseFloat(getVal('composersFontSize', 40));
        this.texts.captionSize = parseFloat(getVal('templateCaptionFontSize', 35));

        const compInput = document.getElementById('compositoresInput') || document.getElementById('compositores');
        if (compInput) this.texts.compositores = compInput.value.replace(/,\s*/g, ' / ') || 'Digite os compositores acima';

        const telInput = document.getElementById('telefone');
        if (telInput) {
            const ddi = document.getElementById('countryCode-telefone')?.textContent || '+55';
            const raw = telInput.value.trim();
            this.texts.telefone = raw ? `${ddi} ${raw}` : `${ddi} (99) 99999-9999`;
        }

        // Sync Global Window Vars to State (Legacy Adapt)
        if (typeof window.backgroundImages !== 'undefined') {
            this.state.image.images = window.backgroundImages.map(bg => this.getImage(bg.url)).filter(i => i);
        }

        const bgColorInput = document.getElementById('backgroundColor');
        if (bgColorInput) this.state.color.backgroundColor = bgColorInput.value;

        if (typeof window.currentCarouselIndex !== 'undefined') this.state.image.currentIndex = window.currentCarouselIndex;
        if (typeof window.subtitlesData !== 'undefined') this.state.video_with_captions.captions = window.subtitlesData;
    },

    getImage(url) {
        if (!url) return null;
        if (this.imageCache.has(url)) return this.imageCache.get(url);
        const img = new Image();
        img.src = url;
        this.imageCache.set(url, img);
        return img;
    },

    initAudioAnalysis() {
        // ... (Analysis init logic from main-bundle, simplified)
        const audioPlayer = document.getElementById('audioPlayer');
        if (!audioPlayer || !audioPlayer.src) return;

        if (!this.audioContext) {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        }
        if (this.audioContext.state === 'suspended') this.audioContext.resume();

        if (!this.analyser) {
            this.analyser = this.audioContext.createAnalyser();
            this.analyser.fftSize = 256;
            this.dataArray = new Uint8Array(this.analyser.frequencyBinCount);
        }

        if (!this.source) {
            try {
                this.source = this.audioContext.createMediaElementSource(audioPlayer);
                this.source.connect(this.analyser);
                this.analyser.connect(this.audioContext.destination);
            } catch (e) { /* Ignore accumulated connection errors */ }
        }
    },

    start() {
        if (this.animationFrameId) cancelAnimationFrame(this.animationFrameId);
        this.initAudioAnalysis();
        const loop = () => {
            this.render();
            this.animationFrameId = requestAnimationFrame(loop);
        };
        this.animationFrameId = requestAnimationFrame(loop);
    },

    stop() {
        if (this.animationFrameId) cancelAnimationFrame(this.animationFrameId);
    },

    updateMode(mode) {
        this.currentMode = mode;
        if (mode === 'templates' && !this.audioContext) this.initAudioAnalysis();
    },

    render() {
        if (!this.canvas || !this.ctx) return;
        if (currentGeneration.isGenerating) return; // Pause during export

        this.syncData();
        this.updateSize();

        const ctx = this.ctx;
        const w = this.canvas.width;
        const h = this.canvas.height;

        ctx.clearRect(0, 0, w, h);

        // --- BACKGROUND RENDERING ---
        if (this.currentMode === 'color') {
            ctx.fillStyle = this.state.color.backgroundColor;
            ctx.fillRect(0, 0, w, h);
        } else if (this.currentMode === 'image') {
            if (this.state.image.images.length > 0) {
                const bgImages = window.backgroundImages || [];
                const img = this.state.image.images[this.state.image.currentIndex] || this.state.image.images[0];
                const bgConfig = bgImages[this.state.image.currentIndex] || bgImages[0] || {};

                if (img) {
                    const pos = getImagePosition(img, this.canvas, bgConfig.alignment || 'center-center');
                    drawImageWithZoom(this.ctx, img, pos, 0, bgConfig.manualZoom || 1.0, bgConfig.manualPanX || 0, bgConfig.manualPanY || 0);
                }
            }
        } else if (this.currentMode === 'templates') {
            const templateBgType = document.getElementById('templateBgType')?.value || 'static';
            const time = Date.now() / 1000;
            const volume = this.dataArray ? (Array.from(this.dataArray).reduce((a, b) => a + b, 0) / (this.dataArray.length * 255)) : 0;

            if (templateBgType === 'static') {
                // Fundo Com Imagem (Templates)
                const activeItem = document.querySelector('.gallery-item-pro.active') || document.querySelector('.gallery-item-pro');
                const imgUrl = activeItem?.dataset.url;
                if (imgUrl) {
                    const img = this.getImage(imgUrl);
                    if (img && img.complete) {
                        const bgConfig = (window.templateConfig && window.templateConfig.background) || {};
                        const canvasColor = document.getElementById('templateBgCanvasColor')?.value || '#0b1220';

                        // Fill background color first (in case image is moved/scaled and doesn't cover)
                        ctx.fillStyle = canvasColor;
                        ctx.fillRect(0, 0, w, h);

                        const scale = parseFloat(document.getElementById('templateBgStaticScale')?.value || 110) / 100;
                        const pos = getImagePosition(img, this.canvas, 'center-center');

                        // Manual Pan from UI (via templateConfig updated by dragging)
                        const offsetX = bgConfig.offsetX || 0;
                        const offsetY = bgConfig.offsetY || 0;

                        drawImageWithZoom(this.ctx, img, pos, 0, scale, offsetX, offsetY);
                    }
                }
            } else {
                // Fundo com Cores (Advanced Gradient)
                const gradData = window.getGradientData ? window.getGradientData() : { stops: [], animationId: 'static', speed: 1, intensity: 1 };
                const animId = gradData.animationId;

                const params = {
                    stops: gradData.stops,
                    speed: gradData.speed,
                    intensity: gradData.intensity
                };

                const funcName = {
                    'static': 'drawStaticGradient',
                    'linear_scroll': 'drawLinearScroll',
                    'radial_pulse': 'drawRadialPulse',
                    'mesh_gradient': 'drawMeshGradient',
                    'plasma_waves': 'drawPlasmaWaves',
                    'particles_flow': 'drawParticlesFlow',
                    'geometric_zoom': 'drawGeometricZoom',
                    'neon_lines': 'drawNeonLines',
                    'bokeh_blur': 'drawBokehBlur',
                    'aurora_borealis': 'drawAuroraBorealis'
                }[animId] || 'drawStaticGradient';

                if (animations[funcName]) {
                    animations[funcName](ctx, w, h, params, volume, 0, time);
                }
            }
        }
        // ... (Other modes omitted for brevity, logic primarily imported from main-bundle)

        // --- COMMON TEXTS ---
        this.renderCommonTexts(ctx, w, h);
    },

    renderCommonTexts(ctx, w, h) {
        // Audio Time Logic for Opacity
        const audioPlayer = document.getElementById('audioPlayer');
        const currentTime = audioPlayer ? audioPlayer.currentTime : 0;
        const range = (typeof getActiveRange === 'function' ? window.getActiveRange() : window.modeRanges[this.currentMode]) || { start: 0 };
        const startOffset = range.start || 0;
        const timeInClip = Math.max(0, currentTime - startOffset);

        const duration = parseFloat(this.texts.displayDuration) || 0;
        const showPermanent = (duration === 0);

        // Timeline: 0-1s (entry) -> 1-(1+duration) (stable) -> (1+duration)-(2+duration) (exit)
        const isInVisibleRange = showPermanent || (timeInClip >= 0 && timeInClip <= (2 + duration));

        if (!isInVisibleRange) return;

        let op = 1;
        let isEntry = true;

        if (showPermanent) {
            op = Math.min(1.0, timeInClip / 1.0);
            isEntry = true;
        } else {
            if (timeInClip <= 1) {
                op = timeInClip;
                isEntry = true;
            } else if (timeInClip <= (1 + duration)) {
                op = 1.0;
                isEntry = true;
            } else {
                op = 1.0 - (timeInClip - (1 + duration));
                isEntry = false;
            }
        }

        ctx.globalAlpha = Math.max(0, Math.min(1, op));

        // Font Setup
        const baseFontSize = this.texts.textPosition === 'top' ? h * 0.04 : h * 0.05; // Dynamic sizing
        ctx.font = `bold ${this.texts.hitTextSize}px ${this.texts.fontFamily}`;
        ctx.textAlign = 'center';
        ctx.fillStyle = 'white';
        // Add shadow/stroke
        ctx.shadowColor = 'rgba(0,0,0,0.8)';
        ctx.shadowBlur = 10;

        const centerX = w / 2;
        const bottomY = h - (h * 0.15); // Base Margin

        if (this.texts.showHit) {
            ctx.fillText(this.texts.hitText, centerX, bottomY - 150);
        }

        ctx.font = `bold ${this.texts.phoneSize}px ${this.texts.fontFamily}`;
        if (this.texts.showPhone) {
            ctx.fillText(`${this.texts.prefix} ${this.texts.telefone}`, centerX, bottomY);
        }

        ctx.globalAlpha = 1;
    }
};

// Expose to window for legacy compatibility
window.previewRenderer = previewRenderer;

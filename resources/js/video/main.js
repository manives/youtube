/* Main Module - v12.0.0 (Stable) */
import { log } from './modules/utils.js';
import './modules/text-animations.js';
import './modules/animations.js';
import './modules/templates.js';
import './modules/speech.js';
import { generateVideoWithWebCodecs, currentGeneration, fillInstrumentalGaps } from './modules/generator.js';
import { cancelGeneration } from './modules/cancel.js';
import { setupPersistence } from './modules/persistence.js';

// Expose necessary functions to the global scope
window.generateVideoWithWebCodecs = generateVideoWithWebCodecs;
window.currentGeneration = currentGeneration;
window.fillInstrumentalGaps = fillInstrumentalGaps;
window.currentCaptions = window.currentCaptions || [];

// Initialize any module-specific logic if needed
console.log('Video Generator Modules Loaded');

// Event Listeners
const setupEventListeners = () => {
    const startBtn = document.getElementById('startBtn');
    const audioInput = document.getElementById('audio') || document.getElementById('audioInput');

    console.log('Setup Event Listeners: startBtn found?', !!startBtn);

    if (startBtn) {
        // Remover listeners antigos (clone node hack se necessário, mas aqui estamos controlando via main.js)
        // startBtn.replaceWith(startBtn.cloneNode(true)); 
        // Não vamos clonar para não perder referências, mas vamos assumir que o módulo carrega depois.

        startBtn.addEventListener('click', async () => {
            console.log('Start Button Clicked');
            if (!audioInput || !audioInput.files[0]) {
                window.showSwal('Escolha um arquivo de áudio', 'warning', '#audioInput');
                return;
            }

            startBtn.disabled = true;

            // Pausar áudio se estiver tocando
            const audioPlayer = document.getElementById('audioPlayer');
            if (audioPlayer && !audioPlayer.paused) {
                audioPlayer.pause();
            }

            try {
                // Mostrar modal de progresso
                const progressModal = document.getElementById('progressModal');
                if (progressModal) {
                    progressModal.classList.add('active');
                    // Bloquear scroll no mobile
                    document.body.classList.add('modal-open');
                }

                // Iniciar geração e capturar URL
                const videoUrlGenerated = await generateVideoWithWebCodecs();

                if (!videoUrlGenerated) {
                    console.error('[Export] No video URL returned');
                    return;
                }

                // Definir nome do arquivo para galeria e download
                const musicNameInput = document.getElementById('musicNameInput');
                let fileName = 'meu-hit.mp4';
                if (musicNameInput && musicNameInput.value.trim()) {
                    fileName = `${musicNameInput.value.trim().replace(/\s+/g, '-')}.mp4`;
                } else {
                    fileName = `video_${Date.now()}.mp4`;
                }

                // Esconder modal de progresso ANTES de abrir o de resultado
                if (progressModal) {
                    progressModal.classList.remove('active');
                    document.body.classList.remove('modal-open');

                    const modalProgressBar = document.getElementById('modalProgressBar');
                    const modalProgressStatus = document.getElementById('modalProgressStatus');
                    if (modalProgressBar) modalProgressBar.style.width = '100%';
                    if (modalProgressStatus) modalProgressStatus.textContent = 'Iniciando...';
                }

                // Add to library and open preview
                // v1.163: Optimized gallery addition with pre-captured thumbnail
                const formatInput = document.getElementById('socialFormat');
                if (formatInput) {
                    const format = formatInput.value;
                    if (typeof window.addGeneratedVideo === 'function') {
                        const dimensions = typeof window.getVideoDimensions === 'function' ? window.getVideoDimensions() : null;
                        const capturedThumbnail = currentGeneration.canvas ? currentGeneration.canvas.toDataURL('image/jpeg', 0.6) : null;

                        window.addGeneratedVideo(format, videoUrlGenerated, fileName, dimensions, capturedThumbnail);
                        console.log('[Gallery] Video added successfully');
                    }
                }

                // Abrir modal de prévia AUTOMATICAMENTE
                const previewPlayer = document.getElementById('videoPreviewPlayer');
                if (videoUrlGenerated && previewPlayer) {
                    console.log('[Export] Setting video source and opening modal');
                    previewPlayer.src = videoUrlGenerated;

                    // Aplicar hack de duração se necessário (v12.1)
                    previewPlayer.addEventListener('loadedmetadata', () => {
                        if (previewPlayer.duration === Infinity || previewPlayer.duration <= 0) {
                            previewPlayer.currentTime = 1e10;
                        }
                    }, { once: true });

                    if (typeof window.openVideoPreviewModal === 'function') {
                        window.openVideoPreviewModal();
                    } else {
                        // Fallback robusto se a função global falhar ou não existir
                        console.warn('[Export] openVideoPreviewModal not found, using local fallback');
                        const modal = document.getElementById('videoPreviewModal');
                        if (modal) {
                            modal.classList.add('active');
                            document.body.classList.add('video-preview-open');
                        } else {
                            // Fallback extremo: mostrar no container da página
                            const videoEl = document.getElementById('generatedVideo');
                            if (videoEl) videoEl.src = videoUrlGenerated;

                            const container = document.getElementById('videoResultContainer');
                            if (container) {
                                container.style.display = 'block';
                                container.scrollIntoView({ behavior: 'smooth' });
                            }
                        }
                    }

                    // v1.385: Configurar botões de download do modal
                    const downloadBtn = document.getElementById('videoPreviewDownload');
                    const downloadBtnDesktop = document.getElementById('videoPreviewDownloadDesktop');
                    const handleDownload = () => {
                        console.log('[Export] Downloading video:', fileName);
                        const a = document.createElement('a');
                        a.href = videoUrlGenerated;
                        a.download = fileName;
                        document.body.appendChild(a);
                        a.click();
                        setTimeout(() => document.body.removeChild(a), 100);
                    };
                    if (downloadBtn) downloadBtn.onclick = handleDownload;
                    if (downloadBtnDesktop) downloadBtnDesktop.onclick = handleDownload;
                }
            } catch (err) {
                console.error(err);
                // Não mostrar alerta se foi cancelado pelo usuário
                if (err.message && !err.message.includes('cancelada')) {
                    log('Erro: ' + err.message);
                    window.showSwal('Erro ao gerar vídeo: ' + err.message, 'error');
                } else {
                    log('Geração cancelada pelo usuário.');
                }
                const errorProgressModal = document.getElementById('progressModal');
                if (errorProgressModal) {
                    errorProgressModal.classList.remove('active');
                    document.body.classList.remove('modal-open');
                }
            } finally {
                startBtn.disabled = false;
                if (currentGeneration) currentGeneration.isGenerating = false;

                // Clear state if cancelled/errored
                const modalProgressBar = document.getElementById('modalProgressBar');
                const modalProgressStatus = document.getElementById('modalProgressStatus');
                if (modalProgressBar && modalProgressBar.style.width !== '100%') {
                    modalProgressBar.style.width = '100%';
                    if (modalProgressStatus) modalProgressStatus.textContent = 'Iniciando...';
                }
            }
        });
    }

    // Setup cancel button
    const modalCancelBtn = document.getElementById('modalCancelBtn');
    if (modalCancelBtn) {
        modalCancelBtn.addEventListener('click', () => {
            console.log('Cancel Button Clicked');

            // Call cancellation function
            cancelGeneration();

            // Hide progress modal
            const progressModal = document.getElementById('progressModal');
            if (progressModal) {
                progressModal.classList.remove('active');
                document.body.classList.remove('modal-open');
            }

            // Re-enable start button
            if (startBtn) {
                startBtn.disabled = false;
            }

            log('Geração cancelada pelo usuário.');
        });
    }

    // v1.161: Setup video preview modal close button
    const videoPreviewClose = document.getElementById('videoPreviewClose');
    if (videoPreviewClose) {
        videoPreviewClose.addEventListener('click', () => {
            const videoPreviewModal = document.getElementById('videoPreviewModal');
            if (videoPreviewModal) {
                videoPreviewModal.classList.remove('active');
            }

            // Always remove modal-open to ensure scroll is re-enabled
            document.body.classList.remove('modal-open');
            document.body.classList.remove('video-preview-open');

            // Pause and reset video
            const previewPlayer = document.getElementById('videoPreviewPlayer');
            if (previewPlayer) {
                previewPlayer.pause();
                previewPlayer.currentTime = 0;
            }

            console.log('Video preview modal closed, scroll re-enabled');
        });
    }

    // Connect Download buttons to Convertio flow
    const downloadBtn = document.getElementById('videoPreviewDownload');
    const downloadBtnDesktop = document.getElementById('videoPreviewDownloadDesktop');

    const handleDownloadClick = async () => {
        const previewPlayer = document.getElementById('videoPreviewPlayer');
        if (!previewPlayer || !previewPlayer.src) {
            window.showSwal('Nenhum vídeo disponível para baixar.', 'info');
            return;
        }

        try {
            // v2.1: Direct download since we now export MP4 natively
            let fileName = 'meu-hit.mp4';
            const musicNameInput = document.getElementById('musicNameInput');
            if (musicNameInput && musicNameInput.value.trim()) {
                fileName = `${musicNameInput.value.trim().replace(/\s+/g, '-')}.mp4`;
            } else {
                fileName = `meu-hit-${Date.now()}.mp4`;
            }

            const a = document.createElement('a');
            a.href = previewPlayer.src;
            a.download = fileName;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
        } catch (err) {
            console.error('Erro ao baixar vídeo:', err);
            window.showSwal('Erro ao baixar vídeo: ' + err.message, 'error');
        }
    };

    if (downloadBtn) downloadBtn.addEventListener('click', handleDownloadClick);
    if (downloadBtnDesktop) downloadBtnDesktop.addEventListener('click', (e) => {
        e.preventDefault();
        handleDownloadClick();
    });
};

/**
 * v1.162: Convertio MP4 conversion flow (DEPRECATED - Muxer Pro exports MP4 directly)
 */
// Function removed as it is no longer needed.

const init = async () => {
    // Run security guards first
    if (window.checkSecurityGuards) await window.checkSecurityGuards();

    setupEventListeners();
    setupPersistence();

    // v1.158: Prevent modal closing during generation
    document.addEventListener('click', (e) => {
        const progressModal = document.getElementById('progressModal');
        if (progressModal && progressModal.classList.contains('active') && window.currentGeneration && window.currentGeneration.isGenerating) {
            // Allow clicking the Cancel button
            if (e.target.closest('#modalCancelBtn')) return;

            // Block clicks on the overlay (which usually close the modal)
            if (e.target === progressModal) {
                e.stopPropagation();
                e.preventDefault();
                console.log('Blocked modal close attempt (overlay click) during generation');
            }
        }
    }, true); // Capture phase to intercept before other handlers

    document.addEventListener('keydown', (e) => {
        const progressModal = document.getElementById('progressModal');
        if (e.key === 'Escape' && progressModal && progressModal.classList.contains('active') && window.currentGeneration && window.currentGeneration.isGenerating) {
            e.stopPropagation();
            e.preventDefault();
            console.log('Blocked modal close attempt (Escape) during generation');
        }
    }, true); // Capture phase
};

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', async () => await init());
} else {
    init();
}


// v12.1: Modernized Modal Controllers (Removal of dependency on legacy main-bundle.js)
window.openVideoPreviewModal = function () {
    const modal = document.getElementById('videoPreviewModal');
    if (modal) {
        modal.classList.add('active');
        document.body.classList.add('video-preview-open');

        // Mover coração flutuante para dentro do modal
        const heartBtn = document.querySelector('.floating-heart-btn');
        const modalHeartWrapper = document.getElementById('modalHeartWrapper');
        if (heartBtn && modalHeartWrapper) {
            modalHeartWrapper.appendChild(heartBtn);
        }

        // Trigger resize if needed
        if (typeof window.resizeVideoPreviewModal === 'function') {
            window.resizeVideoPreviewModal();
        }
    }
};

window.closeVideoPreviewModal = function () {
    const modal = document.getElementById('videoPreviewModal');
    const player = document.getElementById('videoPreviewPlayer');

    if (modal) {
        modal.classList.remove('active');
        document.body.classList.remove('video-preview-open');
        document.body.classList.remove('modal-open');

        if (player) {
            player.pause();
            player.currentTime = 0;
        }

        // Devolver coração flutuante para o body
        const heartBtn = document.querySelector('.floating-heart-btn');
        if (heartBtn) {
            document.body.appendChild(heartBtn);
        }
    }
};

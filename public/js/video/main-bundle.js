/* Video Generator - v12.0.0 (Stable) */
function drawSolidColor(ctx, width, height, params) {
    ctx.fillStyle = params.color || '#0b1220';
    ctx.fillRect(0, 0, width, height);
}
window.drawSolidColor = drawSolidColor;

// v5.14: Equalizer Bars
function drawEqualizerBars(ctx, width, height, params, frequencyData, time = 0) {
    const config = {
        barColor: params.barColor || '#10b981',
        backgroundColor: params.backgroundColor || '#1f2937',
        barCount: params.barCount || 64,
        smoothing: params.smoothing || 0.7,
        heightScale: params.heightScale || 1.0
    };

    ctx.fillStyle = config.backgroundColor;
    ctx.fillRect(0, 0, width, height);

    let dataArray = frequencyData;
    if (!dataArray || dataArray.length === 0) {
        dataArray = new Array(config.barCount).fill(0).map((_, i) =>
            Math.abs(Math.sin(time * 2 + i * 0.2)) * 100
        );
    }

    const barWidth = width / config.barCount;
    const barSpacing = barWidth * 0.1;
    const actualBarWidth = barWidth - barSpacing;

    for (let i = 0; i < config.barCount; i++) {
        // Map to the first ~65% of frequencies to avoid empty high-end bars
        const frequencyLimit = 0.65;
        const dataIndex = Math.floor((i / config.barCount) * (dataArray.length * frequencyLimit));

        const value = dataArray[dataIndex] || 0;
        const normalizedValue = value > 1.0 ? (value / 255) : value;
        const barHeight = Math.max(2, normalizedValue * height * config.heightScale);

        const x = i * barWidth;
        const y = height - barHeight;

        const gradient = ctx.createLinearGradient(x, y, x, height);
        gradient.addColorStop(0, config.barColor);
        gradient.addColorStop(1, config.barColor + '88');

        ctx.fillStyle = gradient;
        ctx.fillRect(x + barSpacing / 2, y, actualBarWidth, barHeight);
    }
}
window.drawEqualizerBars = drawEqualizerBars;

const startBtn = document.getElementById('startBtn');

// Variáveis globais para controle de cancelamento
window.currentGeneration = window.currentGeneration || {
    cancelled: false,
    recorder: null,
    source: null,
    audioDestination: null,
    videoStream: null,
    animationFrameId: null,
    progressInterval: null,
    canvas: null,
    isGenerating: false
};
var currentGeneration = window.currentGeneration;

// v5.15: Estado global para a prévia de templates (Acessível por drawCaptions)
let templatePreviewState = {
    canvas: null,
    ctx: null,
    animationFrameId: null,
    audioContext: null,
    analyser: null,
    dataArray: null,
    source: null,
    startTime: 0,
    isPlaying: false,
    isDraggingLogo: false,
    isDraggingCaption: false,
    isLogoSnappedX: false,
    isLogoSnappedY: false,
    isCaptionSnappedY: false
};

// Conversão de vídeo agora utiliza Convertio API (Server-side)
const audioInput = document.getElementById('audio');
const backgroundInput = document.getElementById('backgroundFile');
const backgroundColorInput = document.getElementById('backgroundColor');
const backgroundColorContainer = document.getElementById('backgroundColorContainer');
const backgroundImageContainer = document.getElementById('backgroundImageContainer');
const backgroundTypeRadios = document.querySelectorAll('input[name="backgroundType"]');
const rangeWrap = document.getElementById('rangeWrap');
const inicioInput = document.getElementById('inicio');
const fimInput = document.getElementById('fim');
const fadeinInput = document.getElementById('fadein');
const fadeoutInput = document.getElementById('fadeout');
const telefoneInput = document.getElementById('telefone');
const compInput = document.getElementById('compositoresInput') || document.getElementById('compositores');
// v2.77: Centralized duration reader to ensure consistency
window.getTextDisplayDuration = () => {
    const el = document.getElementById('textDisplayDuration');
    if (!el) return 0; // Default to 0 (permanent) if missing initially
    const val = parseFloat(el.value);
    const result = isNaN(val) ? 0 : Math.max(0, val);
    if (result > 60 || result === 0) {
        console.log('[getTextDisplayDuration] Returning:', result);
    }
    return result;
};

// v1.151: Utility for 'object-fit: cover' logic in Canvas (Global)
window.getCoverPosition = function (img, targetWidth, targetHeight) {
    const srcWidth = img.naturalWidth || img.videoWidth || img.width || 1080;
    const srcHeight = img.naturalHeight || img.videoHeight || img.height || 1920;
    const srcAspect = srcWidth / srcHeight;
    const targetAspect = targetWidth / targetHeight;

    let drawWidth, drawHeight;
    if (srcAspect > targetAspect) {
        drawHeight = targetHeight;
        drawWidth = srcWidth * (targetHeight / srcHeight);
    } else {
        drawWidth = targetWidth;
        drawHeight = srcHeight * (targetWidth / srcWidth);
    }
    const drawX = (targetWidth - drawWidth) / 2;
    const drawY = (targetHeight - drawHeight) / 2;
    return { drawX, drawY, drawWidth, drawHeight };
};

// v5.70: Gerar dados de waveform real a partir do AudioBuffer
window.generateWaveformData = async (audioBuffer, samples = 100) => {
    const rawData = audioBuffer.getChannelData(0); // Canal esquerdo
    const blockSize = Math.floor(rawData.length / samples);
    const filteredData = [];
    for (let i = 0; i < samples; i++) {
        let blockStart = blockSize * i;
        let sum = 0;
        for (let j = 0; j < blockSize; j++) {
            sum = sum + Math.abs(rawData[blockStart + j]);
        }
        filteredData.push(sum / blockSize);
    }
    // Normalizar
    const multiplier = Math.max(...filteredData) || 1;
    window.audioWaveformData = filteredData.map(n => n / multiplier);
    return window.audioWaveformData;
};

// v5.43: Desenhar Mostrador de Progresso (Waveform) Unificado
window.drawAudioWaveform = function (ctx, canvasWidth, canvasHeight, currentTime, totalDuration, config) {
    if (!config || !config.enabled) return;

    const style = config.style || 'bars';
    const paddingX = canvasWidth * 0.15;
    const waveformWidth = canvasWidth - (paddingX * 2);
    const centerY = canvasHeight * (config.y || 0.8);
    const barCount = style === 'thin' ? 100 : 60;
    const barWidth = (waveformWidth / barCount) * (style === 'dots' ? 0.4 : 0.7);
    const barGap = (waveformWidth / barCount) * (style === 'dots' ? 0.6 : 0.3);
    const maxHeight = style === 'thin' ? 40 : 50;

    ctx.save();

    // 1. Desenhar Tempos (v5.52: 13px Arial Labels)
    ctx.font = 'bold 26px Arial'; // Aumentado para 26px (escala do canvas 1080p) para ser legível
    ctx.textBaseline = 'middle';

    const formatTime = (s) => {
        const min = Math.floor(Math.max(0, s) / 60);
        const sec = Math.floor(Math.max(0, s) % 60);
        return `${min}:${sec.toString().padStart(2, '0')}`;
    };

    const timeStrCurrent = formatTime(currentTime);
    const timeStrTotal = formatTime(totalDuration);

    ctx.fillStyle = config.colorPrimary || '#ffffff';
    ctx.textAlign = 'right';
    ctx.fillText(timeStrCurrent, paddingX - 15, centerY);

    ctx.textAlign = 'left';
    ctx.fillText(timeStrTotal, paddingX + waveformWidth + 15, centerY);

    // 2. Desenhar as Barras/Estilos
    const progress = totalDuration > 0 ? (currentTime / totalDuration) : 0;

    for (let i = 0; i < barCount; i++) {
        const x = paddingX + (i * (barWidth + barGap));

        // v5.70: Priorizar dados reais se disponíveis, caso contrário usar padrão estático
        let val = 0;
        if (window.audioWaveformData && window.audioWaveformData.length > 0) {
            const dataIdx = Math.floor((i / barCount) * window.audioWaveformData.length);
            val = window.audioWaveformData[dataIdx] || 0;
        } else {
            // Pseudo-random height based on index (fixed pattern legacy)
            val = (Math.sin(i * 0.3) * 0.4 + 0.3) + (Math.cos(i * 0.7) * 0.3);
        }

        const h = Math.max(4, 6 + (val * maxHeight));

        const isCompleted = (i / barCount) <= progress;
        ctx.fillStyle = isCompleted ? (config.colorPrimary || '#ffffff') : (config.colorSecondary || 'rgba(255,255,255,0.25)');

        if (style === 'dots') {
            const dotSize = barWidth;
            const bubbleY = centerY - (h / 2) + (Math.sin(currentTime * 2 + i) * 5); // Suave animação flutuante
            ctx.beginPath();
            ctx.arc(x + dotSize / 2, bubbleY, h / 4, 0, Math.PI * 2);
            ctx.fill();
        } else if (style === 'wave') {
            // Estilo Onda (Rounded Wave) - v5.55
            const nextX = paddingX + ((i + 1) * (barWidth + barGap));
            const nextVal = (Math.sin((i + 1) * 0.3) * 0.4 + 0.3) + (Math.cos((i + 1) * 0.7) * 0.3);
            const nextH = 6 + (nextVal * maxHeight);

            ctx.beginPath();
            ctx.lineWidth = Math.max(3, canvasWidth * 0.003);
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.strokeStyle = ctx.fillStyle;
            ctx.moveTo(x, centerY - h / 2);
            ctx.quadraticCurveTo((x + nextX) / 2, centerY - (h + nextH) / 4 - 10, nextX, centerY - nextH / 2);
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(x, centerY + h / 2);
            ctx.quadraticCurveTo((x + nextX) / 2, centerY + (h + nextH) / 4 + 10, nextX, centerY + nextH / 2);
            ctx.stroke();
        } else if (style === 'thin') {
            const lineWidth = Math.max(2, canvasWidth * 0.002);
            ctx.fillRect(x, centerY - h / 2, lineWidth, h);
        } else {
            // Estilo Barras (Padrão) - com bordas levemente arredondadas
            const r = barWidth / 2;
            ctx.beginPath();
            if (ctx.roundRect) {
                ctx.roundRect(x, centerY - h / 2, barWidth, h, [r, r, r, r]);
            } else {
                ctx.rect(x, centerY - h / 2, barWidth, h);
            }
            ctx.fill();
        }
    }

    ctx.restore();
};

const getBarText = () => {
    if (!telefoneInput) return 'Achou seu hit? Chama no PV +55 (71) 988855400';
    const countryCode = document.getElementById('countryCode-telefone')?.textContent || '+55';
    const telefone = telefoneInput.value.trim() || '(71) 988855400';
    return `Achou seu hit? Chama no PV ${countryCode} ${telefone}`;
};

let audioDuration = 0;

// v1.60: Multi-range state per mode
let modeRanges = {
    'color': { start: 0, end: 100 },
    'image': { start: 0, end: 100 },
    'templates': { start: 0, end: 100 },
    'video_with_captions': { start: 0, end: 100 }
};
window.modeRanges = modeRanges;
function getActiveRange() {
    try {
        const checked = document.querySelector('input[name="backgroundType"]:checked');
        const selectedType = checked ? checked.value : 'color';
        return modeRanges[selectedType] || { start: 0, end: (typeof audioDuration !== 'undefined' ? audioDuration : 100) };
    } catch (e) {
        console.error("Erro em getActiveRange:", e);
        return { start: 0, end: 100 };
    }
}

function getAudioDuration() {
    try {
        // 1. Tentar obter do range ativo (aba selecionada)
        const currentRange = getActiveRange();
        let duration = (currentRange && !isNaN(currentRange.end - currentRange.start)) ? (currentRange.end - currentRange.start) : 0;

        // 2. Se for <= 0, tentar fallback para audioDuration global
        if (!duration || duration <= 0 || isNaN(duration)) {
            if (typeof audioDuration !== 'undefined' && audioDuration > 0 && !isNaN(audioDuration)) {
                duration = audioDuration;
            }
        }

        // 3. Caso contrário, usar duração total do áudio do elemento player
        if (!duration || duration <= 0 || isNaN(duration)) {
            const audioElement = document.getElementById('audioPlayer');
            if (audioElement && audioElement.duration && isFinite(audioElement.duration) && !isNaN(audioElement.duration)) {
                duration = audioElement.duration;
            }
        }

        // 4. Último recurso: Tenta ler dos labels da UI se possível
        if (!duration || duration <= 0 || isNaN(duration)) {
            const selectedType = document.querySelector('input[name="backgroundType"]:checked')?.value || 'color';
            const possibleIDs = [
                `#background${selectedType.charAt(0).toUpperCase() + selectedType.slice(1)}OnlyContainer`,
                `#background${selectedType.charAt(0).toUpperCase() + selectedType.slice(1)}Container`,
                `.tab-range-container`
            ];

            let displayDuration = null;
            for (const id of possibleIDs) {
                displayDuration = document.querySelector(`${id} .rs-display-duration`);
                if (displayDuration) break;
            }

            if (!displayDuration) displayDuration = document.querySelector('.rs-display-duration');

            if (displayDuration && displayDuration.textContent && displayDuration.textContent !== '0:00') {
                const parts = displayDuration.textContent.split(':');
                if (parts.length === 2) {
                    const parsed = parseInt(parts[0]) * 60 + parseFloat(parts[1]);
                    if (!isNaN(parsed) && parsed > 0) {
                        duration = parsed;
                    }
                }
            }
        }

        return duration || 0;
    } catch (e) {
        console.error("Erro em getAudioDuration:", e);
        return (typeof audioDuration !== 'undefined') ? audioDuration : 0;
    }
}
const logoPreview = document.getElementById('logoPreview');
const downloadLink = document.getElementById('downloadLink');
const playAudioBtn = document.getElementById('playAudio');
const methodSelect = document.getElementById('methodSelect');
const previewVideoBtn = document.getElementById('previewVideoBtn');

const socialFormatSelect = document.getElementById('socialFormat');
const customFormatContainer = document.getElementById('customFormatContainer');
const customWidthInput = document.getElementById('customWidth');
const customHeightInput = document.getElementById('customHeight');
const backgroundPositionContainer = document.getElementById('backgroundPositionContainer');

// Variável para armazenar posicionamento da imagem
let imagePosition = 'center-center'; // Padrão: centralizado

// --- Lógica de Legendas e IA ---
let currentCaptions = [];
window.currentCaptions = currentCaptions; // Expor globalmente para edição por palavra
let currentAudioFileName = ''; // Track audio filename for caption preservation
window.currentAudioFileName = currentAudioFileName;
const INSTRUMENTAL_PLACEHOLDER = "Coloque um gatilho curto pra estimular uma liberação";
let originalCaptions = []; // Para restauração
let useCaptionsCheckbox, generateCaptionsBtn, viewCaptionsBtn, captionModal, captionListContainer;

document.addEventListener('DOMContentLoaded', () => {
    useCaptionsCheckbox = document.getElementById('useCaptions');
    generateCaptionsBtn = document.getElementById('generateCaptionsBtn');
    viewCaptionsBtn = document.getElementById('viewCaptionsBtn');
    captionModal = document.getElementById('captionModal');
    captionListContainer = document.getElementById('captionListContainer');

    // v1.125: Botões de legenda na aba Templates
    const templateGenerateCaptionsBtn = document.getElementById('templateGenerateCaptionsBtn');
    const templateEditCaptionsBtn = document.getElementById('templateEditCaptionsBtn');

    if (generateCaptionsBtn) {
        generateCaptionsBtn.addEventListener('click', onGenerateCaptionsClick);
    }
    if (templateGenerateCaptionsBtn) {
        templateGenerateCaptionsBtn.addEventListener('click', onGenerateCaptionsClick);
    }

    if (viewCaptionsBtn) {
        viewCaptionsBtn.addEventListener('click', openCaptionModal);
    }
    if (templateEditCaptionsBtn) {
        templateEditCaptionsBtn.addEventListener('click', openCaptionModal);
    }
    if (useCaptionsCheckbox) {
        // Legado: Remover se possível, mas mantendo para não quebrar outros scripts que possam referenciá-lo
        // useCaptionsCheckbox.addEventListener('change', onUseCaptionsChange);
    }

    // Carregar contagem total de vídeos na inicialização
    loadVideoCount();

    // Sincronização do Edit Modal com o Player
    const modalAudio = document.getElementById('captionAudioPlayer');
    if (modalAudio) {
        modalAudio.addEventListener('timeupdate', () => {
            const currentTime = modalAudio.currentTime;
            highlightActiveCaption(currentTime);
        });
    }
});

function highlightActiveCaption(time) {
    const items = captionListContainer.querySelectorAll('.caption-item');
    currentCaptions.forEach((cap, idx) => {
        const item = items[idx];
        if (!item) return;
        if (time >= cap.start_time && time <= cap.end_time) {
            item.classList.add('active');
            // Scroll suave para o item ativo se ele não estiver visível
            if (modalAudioPlaying) {
                // item.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }
        } else {
            item.classList.remove('active');
        }
    });
}

let modalAudioPlaying = false;

// Modificando showProgress para ser resiliente
function showProgress(title, text) {
    const modal = document.getElementById('progressModal');
    if (!modal) {
        console.warn('Modal de progresso não encontrado.');
        return;
    }
    const titleEl = modal.querySelector('.progress-modal-title');
    const subtitleEl = modal.querySelector('.progress-modal-subtitle');
    const barEl = document.getElementById('modalProgressBar');
    const statusEl = document.getElementById('modalProgressStatus');

    if (titleEl) titleEl.textContent = title;
    if (subtitleEl) subtitleEl.textContent = text;
    if (statusEl) statusEl.textContent = "Aguarde...";
    if (barEl) barEl.style.width = '0%';

    modal.classList.add('active');
}

function hideProgress() {
    const modal = document.getElementById('progressModal');
    if (modal) modal.classList.remove('active');
}

function _deprecated_fillInstrumentalGaps(captions) {
    const audioEl = document.getElementById('audioPlayer') || document.querySelector('audio');
    const duration = window.audioDuration || audioEl?.duration || 0;

    if (!captions || captions.length === 0) {
        if (duration > 0) {
            console.log('[fillInstrumentalGaps] No captions provided, creating single instrumental slot for full duration:', duration);
            return [{
                text: INSTRUMENTAL_PLACEHOLDER,
                start_time: 0,
                end_time: duration
            }];
        }
        return [];
    }

    // 1. Ordenar por tempo só por segurança
    const sorted = [...captions].sort((a, b) => a.start_time - b.start_time);

    const filled = [];
    const GAP_THRESHOLD = 0.5; // meio segundo de silêncio já vira gatilho

    // 2. Gap inicial (Intro)
    if (sorted[0].start_time > GAP_THRESHOLD) {
        filled.push({
            text: INSTRUMENTAL_PLACEHOLDER,
            start_time: 0,
            end_time: sorted[0].start_time
        });
    }

    // 3. Percorrer e preencher gaps internos
    for (let i = 0; i < sorted.length; i++) {
        filled.push(sorted[i]);

        if (i < sorted.length - 1) {
            const currentEnd = sorted[i].end_time;
            const nextStart = sorted[i + 1].start_time;

            if (nextStart - currentEnd > GAP_THRESHOLD) {
                filled.push({
                    text: INSTRUMENTAL_PLACEHOLDER,
                    start_time: currentEnd,
                    end_time: nextStart
                });
            }
        }
    }

    // 4. Gap final (Outro)
    // Usar audioDuration global se disponível
    if (filled.length > 0) {
        const lastEnd = filled[filled.length - 1].end_time;
        console.log('[fillInstrumentalGaps] lastEnd:', lastEnd, 'audioDuration:', duration, 'gap:', duration - lastEnd);
        if (duration && (duration - lastEnd) > GAP_THRESHOLD) {
            filled.push({
                text: INSTRUMENTAL_PLACEHOLDER,
                start_time: lastEnd,
                end_time: duration
            });
            console.log('[fillInstrumentalGaps] Added outro gap from', lastEnd, 'to', duration);
        }
    }

    return filled;
}

// Gerar Legendas via Gemini
async function onGenerateCaptionsClick() {
    const audioFile = audioInput.files[0];
    if (!audioFile) {
        Swal.fire('Aviso', 'Por favor, selecione um arquivo de áudio primeiro.', 'warning');
        return;
    }

    // Preparar loader nos botões
    const templateGenerateCaptionsBtn = document.getElementById('templateGenerateCaptionsBtn');
    const originalBtnHtml = generateCaptionsBtn.innerHTML;
    const templateBtnHtml = templateGenerateCaptionsBtn ? templateGenerateCaptionsBtn.innerHTML : null;

    generateCaptionsBtn.disabled = true;
    generateCaptionsBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processando legenda...';

    if (templateGenerateCaptionsBtn) {
        templateGenerateCaptionsBtn.disabled = true;
        templateGenerateCaptionsBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processando legenda...';
    }

    const formData = new FormData();
    formData.append('audio', audioFile);
    formData.append('duration', audioPlayer.duration);

    try {
        const response = await fetch('/api/subtitle/transcribe', {
            method: 'POST',
            body: formData,
            headers: {
                'Accept': 'application/json'
            }
        });

        if (!response.ok) {
            const errorText = await response.text();
            console.error('AssemblyAI Transcription Fetch Error:', response.status, errorText);
            throw new Error(`Status: ${response.status}. ${errorText.substring(0, 100)}`);
        }

        const data = await response.json();
        console.log('AssemblyAI Transcription raw data:', data);

        if (data.success) {
            console.log('AssemblyAI Transcription raw data success. Processing UI update...');

            // v2.56: Alterar texto do botão IMEDIATAMENTE após o sucesso da API para evitar travamentos visuais
            if (generateCaptionsBtn) {
                generateCaptionsBtn.innerHTML = '<i class="fas fa-sync-alt"></i> Nova Legenda';
            }
            const tGenBtn = document.getElementById('templateGenerateCaptionsBtn');
            if (tGenBtn) {
                tGenBtn.innerHTML = '<i class="fas fa-sync-alt"></i> Nova Legenda';
            }

            try {
                console.log('Checkpoint: Normalization starting...');
                // Normalizar formato da AssemblyAI para o formato interno das legendas
                const rawCaptions = (data.subtitles || []).map(s => ({
                    text: s.text,
                    start_time: s.startTime,
                    end_time: s.endTime,
                    words: s.words
                }));

                console.log('Checkpoint: Gap filling starting...');
                const processedCaptions = fillInstrumentalGaps(rawCaptions);

                // v1.234: FIXED Pointer Decoupling - Always update in-place using splice
                currentCaptions.splice(0, currentCaptions.length, ...processedCaptions);
                window.currentCaptions = currentCaptions; // Atualizar referência global

                originalCaptions = JSON.parse(JSON.stringify(currentCaptions));
                if (viewCaptionsBtn) viewCaptionsBtn.style.display = 'flex';
                const tEditBtn = document.getElementById('templateEditCaptionsBtn');
                if (tEditBtn) tEditBtn.style.display = 'flex';

                // v2.66: Unhide content wrapper & Hide empty state
                const emptyState = document.getElementById('captionsEmptyState');
                const contentWrapper = document.getElementById('captionsContentWrapper');
                const rangeContainer = document.getElementById('rangeCaptionsContainer');

                if (emptyState) emptyState.style.display = 'none';
                if (contentWrapper) contentWrapper.style.display = 'block';
                if (rangeContainer) rangeContainer.style.display = 'block'; // Ensure internal container is also shown

                Swal.fire('Sucesso!', 'Legendas geradas com sucesso. Verifique e ajuste se necessário.', 'success');

                // v1.62: Sincronizar estado e garantir que os slots existam
                const captionsRadio = document.querySelector('input[name="backgroundType"][value="video_with_captions"]');
                if (captionsRadio && !captionsRadio.checked) {
                    const captionsTab = document.querySelector('.bg-type-tab[data-value="video_with_captions"]');
                    if (captionsTab && captionsTab.classList.contains('active')) {
                        captionsRadio.checked = true;
                        if (typeof updateTabStyles === 'function') updateTabStyles('video_with_captions');
                    }
                }

                console.log('Checkpoint: Global state refresh starting...');
                // v2.57: Forçar render completa que já chama applyCaptionsToImages e renderImagesList de forma limpa
                if (typeof onUseCaptionsChange === 'function') {
                    onUseCaptionsChange();
                } else if (typeof applyCaptionsToImages === 'function') {
                    applyCaptionsToImages();
                }

                console.log('Caption post-processing completed successfully.');

            } catch (processingError) {
                console.error('Error during post-transcription processing:', processingError);

                // v5.9: Verificar se estamos na aba de legendas antes de mostrar erro visual
                const isCaptionsActive = document.querySelector('input[name="backgroundType"][value="video_with_captions"]')?.checked;
                if (isCaptionsActive) {
                    Swal.fire('Aviso', 'Legendas geradas, mas houve um erro ao atualizar a visualização. Tente alternar entre as abas.', 'warning');
                } else {
                    console.warn('Supressed view update error: Captions tab not active.', processingError);
                }
            }
        } else {
            Swal.fire('Erro', data.error || 'Falha ao gerar legendas.', 'error');
            generateCaptionsBtn.innerHTML = originalBtnHtml;
        }
    } catch (error) {
        console.error('Gemini Transcription Exception:', error);
        Swal.fire('Erro', `Ocorreu um erro na comunicação com o servidor: ${error.message}`, 'error');
    } finally {
        generateCaptionsBtn.disabled = false;
        generateCaptionsBtn.innerHTML = originalBtnHtml;

        const tGenBtn = document.getElementById('templateGenerateCaptionsBtn');
        if (tGenBtn) {
            tGenBtn.disabled = false;
            tGenBtn.innerHTML = templateBtnHtml || originalBtnHtml;
        }
    }
}

// Gerenciamento do Modal de Legendas
function openCaptionModal() {
    captionModal.style.display = 'flex';
    renderCaptionList();

    // Configurar player de áudio no modal
    const mainAudio = document.getElementById('audio');
    const modalAudio = document.getElementById('captionAudioPlayer');
    if (mainAudio && mainAudio.files[0]) {
        modalAudio.src = URL.createObjectURL(mainAudio.files[0]);
    }
    modalAudio.onplay = () => { modalAudioPlaying = true; };
    modalAudio.onpause = () => { modalAudioPlaying = false; };
}

function closeCaptionModal() {
    captionModal.style.display = 'none';
    const modalAudio = document.getElementById('captionAudioPlayer');
    modalAudio.pause();
    modalAudio.src = '';
    modalAudioPlaying = false;
}

window.closeCaptionModal = closeCaptionModal;


function renderCaptionList() {
    captionListContainer.innerHTML = '';
    currentCaptions.forEach((caption, index) => {
        const isInstrumental = caption.text === INSTRUMENTAL_PLACEHOLDER;
        const displayValue = isInstrumental ? '' : caption.text;
        // Calculate button container width based on visible buttons
        const hasRemoveBtn = caption.isSplitChild;
        const hasSplitBtn = isInstrumental && (caption.end_time - caption.start_time) >= 10;
        // Play button is always present (36px), split button (36px), remove button (36px), gaps (4px each)
        let btnContainerWidth = 36; // play button always
        if (hasSplitBtn) btnContainerWidth += 40; // split button + gap
        if (hasRemoveBtn) btnContainerWidth += 40; // remove button + gap

        const item = document.createElement('div');
        item.className = 'caption-item';
        item.innerHTML = `
                                <div style="display:flex;flex-direction:column;gap:4px">
                                    <span style="font-size:10px;font-weight:600;color:#6b7280">INÍCIO (s)</span>
                                    <input type="number" step="0.1" class="time-input" value="${caption.start_time}" 
                                        readonly
                                        title="Duração da frase (Apenas Leitura)"
                                        style="background:#f9fafb;opacity:0.8;cursor:not-allowed"
                                        onfocus="seekToCaption(${index})">
                                </div>
                                <div style="display:flex;flex-direction:column;gap:4px">
                                    <span style="font-size:10px;font-weight:600;color:#6b7280">FIM (s)</span>
                                    <input type="number" step="0.1" class="time-input" value="${caption.end_time}" 
                                        readonly
                                        title="Duração da frase (Apenas Leitura)"
                                        style="background:#f9fafb;opacity:0.8;cursor:not-allowed"
                                        onfocus="seekToCaption(${index})">
                                </div>
                                 <div style="flex:1;display:flex;flex-direction:column;gap:4px">
                                    <span style="font-size:10px;font-weight:600;color:#6b7280">VERSO / LINHA</span>
                                    <div class="caption-line-input-wrapper" style="position:relative;display:flex;align-items:center">
                                        <input type="text" value="${displayValue}" 
                                            placeholder="${INSTRUMENTAL_PLACEHOLDER}"
                                            onchange="updateCaptionData(${index}, 'text', this.value)"
                                            onfocus="seekToCaption(${index})"
                                            style="flex:1">
                                        <div style="display:flex;gap:4px;margin-left:12px;position:relative;height:34px;align-items:center;min-width:${btnContainerWidth}px">
                                            ${caption.isSplitChild ? `
                                                <button type="button" class="caption-remove-btn caption-split-btn" style="color:#dc2626; border-color:#fecaca" onclick="removeWithRestoration(${index}, 'caption')" title="Remover e restaurar tempo">
                                                    <i class="fas fa-trash"></i>
                                                </button>
                                            ` : ''}
                                            
                                            ${(isInstrumental && (caption.end_time - caption.start_time) >= 10) ? `
                                                <button type="button" class="caption-split-btn-div caption-split-btn" onclick="splitCaption(${index})" title="Dividir gatilho">
                                                    <i class="fas fa-divide"></i>
                                                </button>
                                            ` : ''}

                                            <button type="button" class="caption-line-play-btn" onclick="playCaptionLine(${index})" title="Ouvir este verso">
                                                <i class="fas fa-play" style="font-size:10px"></i>
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            `;
        captionListContainer.appendChild(item);
    });
}

window.seekToCaption = (index) => {
    const modalAudio = document.getElementById('captionAudioPlayer');
    const cap = currentCaptions[index];
    if (modalAudio && cap) {
        modalAudio.currentTime = cap.start_time;
    }
};

window.playCaptionLine = (index) => {
    const modalAudio = document.getElementById('captionAudioPlayer');
    const cap = currentCaptions[index];
    if (modalAudio && cap) {
        modalAudio.currentTime = cap.start_time;
        modalAudio.play();

        // Parar automaticamente no fim do verso (opcional)
        const stopAt = cap.end_time;
        const checkStop = () => {
            if (modalAudio.currentTime >= stopAt) {
                modalAudio.pause();
                modalAudio.removeEventListener('timeupdate', checkStop);
            }
        };
        modalAudio.addEventListener('timeupdate', checkStop);
    }
};

window.updateCaptionData = (index, field, value) => {
    const val = (field === 'start_time' || field === 'end_time') ? parseFloat(value) : value;
    if (currentCaptions[index]) {
        currentCaptions[index][field] = val;

        // v1.236: If text changed, invalidate words array to force regeneration in renderer
        if (field === 'text') {
            currentCaptions[index].words = null;
            console.log(`[CaptionSync] Invalidated words for index ${index} due to text change.`);
        }
    }

    // v1.43: Sincronizar com backgroundImages para garantir que o vídeo reflita os ajustes
    if (backgroundImages[index]) {
        if (field === 'text') backgroundImages[index].caption = val;
        if (field === 'start_time') {
            backgroundImages[index].startTime = val;
            // Ajustar duração se o startTime mudou
            const currentEndTime = (backgroundImages[index].startTime || 0) + (backgroundImages[index].duration || 0);
            backgroundImages[index].duration = Math.max(0.1, currentEndTime - val);
        }
        if (field === 'end_time') {
            backgroundImages[index].duration = Math.max(0.1, val - (backgroundImages[index].startTime || 0));
        }

        // Agendar atualização da prévia estática
        setTimeout(updateStaticPreview, 100);
    }
};

// v1.42: Helper to handle splitting and restoration logic
window.splitSlot = (index) => {
    const img = backgroundImages[index];
    if (!img || img.duration < 10) {
        Swal.fire('Aviso', 'A cena precisa ter pelo menos 10 segundos para ser dividida.', 'info');
        return;
    }

    // Also check if it's a gatilho (especially if in captions mode)
    const isCaptionsMode = document.querySelector('input[name="backgroundType"][value="video_with_captions"]')?.checked;
    if (isCaptionsMode) {
        const cap = currentCaptions[index];
        if (cap && cap.text !== INSTRUMENTAL_PLACEHOLDER) {
            Swal.fire('Aviso', 'Apenas gatilhos (instrumentais) podem ser divididos neste modo.', 'info');
            return;
        }
    }

    const newDuration = img.duration / 2;
    img.duration = newDuration;
    img.isSplit = true;

    const newImg = JSON.parse(JSON.stringify(img));
    newImg.isSplit = true;
    newImg.isSplitChild = true;
    // Time start of new image is previous end
    newImg.startTime = img.startTime + newDuration;

    backgroundImages.splice(index + 1, 0, newImg);

    if (isCaptionsMode && currentCaptions[index]) {
        const cap = currentCaptions[index];
        const midTime = cap.start_time + (cap.end_time - cap.start_time) / 2;
        const oldEnd = cap.end_time;
        cap.end_time = midTime;
        cap.isSplit = true;

        const newCap = JSON.parse(JSON.stringify(cap));
        newCap.isSplit = true;
        newCap.isSplitChild = true;
        newCap.start_time = midTime;
        newCap.end_time = oldEnd;
        currentCaptions.splice(index + 1, 0, newCap);
    }

    recalculateTimes();
    renderImagesList();
    if (captionModal.style.display === 'flex') renderCaptionList();
};

window.splitCaption = (index) => {
    const cap = currentCaptions[index];
    if (!cap) return;

    const duration = cap.end_time - cap.start_time;
    if (duration < 10) {
        Swal.fire('Aviso', 'O gatilho precisa ter pelo menos 10 segundos para ser dividido.', 'info');
        return;
    }

    if (cap.text !== INSTRUMENTAL_PLACEHOLDER) {
        Swal.fire('Aviso', 'Apenas gatilhos (instrumentais) podem ser divididos.', 'info');
        return;
    }

    const midTime = cap.start_time + duration / 2;
    const oldEnd = cap.end_time;
    cap.end_time = midTime;
    cap.isSplit = true;

    const newCap = JSON.parse(JSON.stringify(cap));
    newCap.isSplit = true;
    newCap.isSplitChild = true;
    newCap.start_time = midTime;
    newCap.end_time = oldEnd;

    currentCaptions.splice(index + 1, 0, newCap);

    // If in captions mode, also split the corresponding slot
    const isCaptionsMode = document.querySelector('input[name="backgroundType"][value="video_with_captions"]')?.checked;
    if (isCaptionsMode && backgroundImages[index]) {
        const img = backgroundImages[index];
        img.duration = duration / 2;
        img.isSplit = true;
        const newImg = JSON.parse(JSON.stringify(img));
        newImg.isSplit = true;
        newImg.isSplitChild = true;
        backgroundImages.splice(index + 1, 0, newImg);
    }

    recalculateTimes();
    renderCaptionList();
    renderImagesList();
};

// Helper to remove and restore duration to sibling if it was part of a split
// Helper to remove and restore duration to sibling if it was part of a split
window.removeWithRestoration = (index, type = 'image') => {
    const arr = type === 'image' ? backgroundImages : currentCaptions;
    const item = arr[index];
    if (!item) return;

    // Only allow removal if it was derived from a split
    if (!item.isSplitChild) {
        Swal.fire('Aviso', 'Apenas segmentos derivados de divisão podem ser removidos.', 'info');
        return;
    }

    // Always restore to the PREVIOUS item (index-1)
    if (index > 0) {
        const prev = arr[index - 1];
        if (type === 'image') {
            prev.duration += item.duration;
        } else {
            prev.end_time = item.end_time;
        }
    }

    arr.splice(index, 1);

    // If we are in captions mode, we must keep them in sync
    const isCaptionsMode = document.querySelector('input[name="backgroundType"][value="video_with_captions"]')?.checked;
    if (isCaptionsMode) {
        const otherArr = type === 'image' ? currentCaptions : backgroundImages;
        if (otherArr[index]) {
            const otherItem = otherArr[index];
            if (otherItem.isSplitChild) {
                if (index > 0) {
                    const otherPrev = otherArr[index - 1];
                    if (type === 'image') { // we are removing image, so other is caption
                        otherPrev.end_time = otherItem.end_time;
                    } else { // we are removing caption, so other is image
                        otherPrev.duration += otherItem.duration;
                    }
                }
            }
            otherArr.splice(index, 1);
        }
    }

    recalculateTimes();
    renderImagesList();
    if (captionModal.style.display === 'flex') renderCaptionList();
};


function recalculateTimes() {
    if (typeof backgroundImages === 'undefined' || backgroundImages.length === 0) return;

    const isCaptionsMode = document.querySelector('input[name="backgroundType"][value="video_with_captions"]')?.checked;
    const totalDuration = getAudioDuration();

    if (!isCaptionsMode && backgroundImages.length > 0 && totalDuration > 0 && !isNaN(totalDuration)) {
        // v3.08: Escalonamento proporcional automático ao mover o Range Slider
        const currentSum = backgroundImages.reduce((sum, img) => sum + (parseFloat(img.duration) || 0), 0);

        if (currentSum === 0) {
            const equalDuration = totalDuration / backgroundImages.length;
            backgroundImages.forEach(img => { img.duration = equalDuration; });
        } else if (Math.abs(currentSum - totalDuration) > 0.01 && currentSum > 0) {
            // Reajustar proporcionalmente para caber no novo trecho (ex: 40s -> 60s)
            const ratio = totalDuration / currentSum;
            backgroundImages.forEach(img => {
                img.duration = (parseFloat(img.duration) || (totalDuration / backgroundImages.length)) * ratio;
            });
        }
    }

    let currentTime = 0;
    backgroundImages.forEach((img, index) => {
        img.startTime = currentTime;
        img.endTime = currentTime + img.duration;
        currentTime += img.duration;
    });

    // Precisão final para o último milissegundo
    if (!isCaptionsMode && backgroundImages.length > 0 && totalDuration > 0) {
        const lastImg = backgroundImages[backgroundImages.length - 1];
        const diff = totalDuration - lastImg.endTime;
        if (Math.abs(diff) > 0.001) {
            lastImg.duration += diff;
            lastImg.endTime = totalDuration;
        }
    }
}

window.restoreCaptions = () => {
    console.log('Restaurando legendas...', originalCaptions);
    if (!originalCaptions || originalCaptions.length === 0) {
        Swal.fire('Aviso', 'Não há uma versão original para restaurar.', 'info');
        return;
    }

    Swal.fire({
        title: 'Restaurar Original?',
        text: 'Isso irá descartar todas as suas alterações manuais nas legendas.',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#d97706',
        cancelButtonColor: '#6b7280',
        confirmButtonText: 'Sim, restaurar!',
        cancelButtonText: 'Cancelar'
    }).then((result) => {
        if (result.isConfirmed) {
            if (originalCaptions && originalCaptions.length > 0) {
                // v1.235: FIXED Pointer Decoupling - Always update in-place using splice
                const restored = JSON.parse(JSON.stringify(originalCaptions));
                currentCaptions.splice(0, currentCaptions.length, ...restored);
                window.currentCaptions = currentCaptions; // v1.176 Sync global reference
            }
            renderCaptionList();
            Swal.fire('Restaurado!', 'As legendas originais foram recuperadas.', 'success');
        }
    });
};


window.saveCaptions = () => {
    const isCaptionsMode = document.querySelector('input[name="backgroundType"][value="video_with_captions"]')?.checked;
    const isTemplatesMode = document.querySelector('input[name="backgroundType"][value="templates"]')?.checked;

    if (isCaptionsMode) {
        applyCaptionsToImages();
    }

    if (isTemplatesMode && window.templateConfig) {
        if (!window.templateConfig.captions) window.templateConfig.captions = {};
        // v1.240: Maintain reference integrity (no shallow copy)
        window.templateConfig.captions.data = window.currentCaptions;


        if (typeof window.forceTemplatePreviewUpdate === 'function') {
            window.forceTemplatePreviewUpdate();
        }
    }

    // v12.4: Trigger Global Sync Hub
    if (typeof window.forceGlobalSync === 'function') {
        window.forceGlobalSync();
    } else if (window.previewRenderer && window.previewRenderer.syncData) {
        window.previewRenderer.syncData();
    }

    // closeCaptionModal(); // Comentado: usuário deve permanecer na edição após salvar
    Swal.fire({
        icon: 'success',
        title: 'Salvo!',
        text: 'Legendas salvas em memória.',
        timer: 1500,
        showConfirmButton: false
    });
};

// Lógica de "Usar Legenda" -> Modo Vertical e Timeline Escondida
function onUseCaptionsChange() {
    const timelineWrap = document.getElementById('imagesTimelineContainer');
    const isCaptionsMode = document.querySelector('input[name="backgroundType"][value="video_with_captions"]')?.checked;

    if (isCaptionsMode) {
        console.log('onUseCaptionsChange: Captions mode active.');
        if (timelineWrap) timelineWrap.style.display = 'none';

        // Show the captions preview container
        const captionsPreviewContainer = document.getElementById('captionsPreviewContainer');
        if (captionsPreviewContainer) captionsPreviewContainer.style.display = 'block';

        if (currentCaptions.length > 0) {
            applyCaptionsToImages();
        } else {
            renderImagesList();
        }
        if (typeof updateStaticPreview === 'function') {
            setTimeout(updateStaticPreview, 100);
        }
    } else {
        // Timeline visibility depends on having images
        if (timelineWrap) {
            timelineWrap.style.display = (backgroundImages.length > 0) ? 'block' : 'none';
            if (backgroundImages.length > 0) renderTimeline();
        }
        const captionsPreviewContainer = document.getElementById('captionsPreviewContainer');
        if (captionsPreviewContainer) captionsPreviewContainer.style.display = 'none';
        renderImagesList();
    }
}

function applyCaptionsToImages() {
    const newBackgroundImages = [];
    currentCaptions.forEach((caption, index) => {
        // Tentar manter imagem existente se o índice for o mesmo
        if (backgroundImages[index]) {
            newBackgroundImages.push({
                ...backgroundImages[index],
                caption: caption.text,
                startTime: caption.start_time,
                duration: caption.end_time - caption.start_time
            });
        } else {
            newBackgroundImages.push({
                file: null,
                url: "",
                name: `Verso ${index + 1}`,
                caption: caption.text,
                duration: caption.end_time - caption.start_time,
                startTime: caption.start_time,
                transitionType: 'fade',
                transitionDuration: 1.5,
                alignment: 'center-center',
                // v1.63: Cor padrão #F3F4F6 conforme solicitado
                bgColors: ["#F3F4F6"],
                solidColor: "#F3F4F6",
                useSolidBg: true, // Começar como cor sólida se não tem imagem
                bgAnimation: 'none'
            });
        }
    });

    const isCaptionsMode = document.querySelector('input[name="backgroundType"][value="video_with_captions"]')?.checked;

    // v1.232: FIXED Pointer Decoupling - Always update in-place using splice
    if (isCaptionsMode) {
        backgroundImages.splice(0, backgroundImages.length, ...newBackgroundImages);
        window.backgroundImages = backgroundImages; // Ensure global sync
    }

    // v1.62: Sincronizar estado em background para que ao trocar de aba ele já esteja pronto
    if (typeof backgroundModeStates !== 'undefined') {
        backgroundModeStates['video_with_captions'] = [...newBackgroundImages];
    }

    if (isCaptionsMode) {
        renderImagesList();
    }
}

// v2.36 Helper for auto-resizing textareas
window.autoResizeTextarea = (textarea) => {
    if (!textarea) return;
    textarea.style.height = 'auto';
    textarea.style.height = (textarea.scrollHeight) + 'px';
};

window.animateSlotImage = (index) => {
    const img = backgroundImages[index];
    if (!img.url) {
        Swal.fire('Aviso', 'Adicione uma imagem ao slot primeiro antes de animar.', 'warning');
        return;
    }

    Swal.fire({
        title: 'Animar Imagem com Google Veo',
        text: `Deseja transformar esta cena em vídeo (IA)? Isso levará cerca de 30-60 segundos.`,
        icon: 'info',
        showCancelButton: true,
        confirmButtonText: 'Sim, animar!',
        cancelButtonText: 'Agora não',
        confirmButtonColor: '#3b82f6'
    }).then((result) => {
        if (result.isConfirmed) {
            // Start per-slot animation indicator
            backgroundImages[index].isAnimating = true;
            renderImagesList();

            fetch('/gemini/animate-image', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content')
                },
                body: JSON.stringify({
                    image_url: img.url,
                    prompt: img.caption || 'Cinematic movement, 4k high quality, maintaining visual consistency.'
                })
            })
                .then(r => r.json())
                .then(data => {
                    if (data.success && data.operationName) {
                        // Start polling for status
                        pollAnimationStatus(data.operationName, index);
                    } else {
                        throw new Error(data.error || 'Falha ao iniciar animação');
                    }
                })
                .catch(error => {
                    console.error('Animate Error:', error);
                    backgroundImages[index].isAnimating = false;
                    renderImagesList();
                    Swal.fire('Erro', 'Não foi possível iniciar a animação: ' + error.message, 'error');
                });
        }
    });
};

// Helper for polling Veo status from frontend to avoid server timeouts
const pollAnimationStatus = (operationName, index) => {
    const maxAttempts = 30; // ~60 seconds total wait
    let attempts = 0;

    const check = () => {
        attempts++;
        if (attempts > maxAttempts) {
            Swal.fire('Tempo Esgotado', 'A animação está demorando mais que o esperado. Ela poderá aparecer em instantes se você atualizar a página mais tarde.', 'warning');
            return;
        }

        fetch(`/gemini/operation-status?operationName=${encodeURIComponent(operationName)}`)
            .then(r => r.json())
            .then(data => {
                if (data.done) {
                    backgroundImages[index].isAnimating = false; // Stop loading indicator context

                    if (data.success && data.videoUrl) {
                        backgroundImages[index].videoUrl = data.videoUrl;
                        backgroundImages[index].useVideo = true;

                        // Sync state
                        const selectedType = document.querySelector('input[name="backgroundType"]:checked')?.value || 'color';
                        if (backgroundModeStates[selectedType]) {
                            backgroundModeStates[selectedType] = JSON.parse(JSON.stringify(backgroundImages));
                        }

                        if (!backgroundImages[index].generatedHistory) backgroundImages[index].generatedHistory = [];
                        if (!backgroundImages[index].generatedHistory.includes(data.videoUrl)) {
                            backgroundImages[index].generatedHistory.push(data.videoUrl);
                        }

                        Swal.fire({
                            icon: 'success',
                            title: 'Cena Animada!',
                            text: 'Sua imagem foi transformada em vídeo com sucesso.',
                            timer: 2000,
                            showConfirmButton: false
                        });
                    } else {
                        Swal.fire('Erro', 'Falha na animação: ' + (data.error || 'Erro desconhecido'), 'error');
                    }
                    renderImagesList();
                    updateStaticPreview();
                } else {
                    // Not done yet, poll again in 2 seconds
                    setTimeout(check, 2000);
                }
            })
            .catch(error => {
                console.error('Poll Error:', error);
                // If it's a critical error, stop animation
                backgroundImages[index].isAnimating = false;
                renderImagesList();
                // Silently retry once or twice if it's a network glitch
                setTimeout(check, 3000);
            });
    };

    check();
};

// --- Lógica da Galeria de Vídeos Gerados ---
const VIDEO_FORMATS = [
    { id: '9:16', label: 'Stories', icon: 'fa-mobile-alt', topMargin: 0.20 },
    { id: '4:5', label: 'Retrato', icon: 'fa-portrait', topMargin: 0.15 },
    { id: '1:1', label: 'Quadrado', icon: 'fa-square', topMargin: 0.15 },
    { id: '16:9', label: 'YouTube', icon: 'fa-desktop', topMargin: 0.10 }
];
let generatedVideosState = {}; // v2.2: { 'key': [ {url, fileName, resolution, timestamp, thumb}, ... ] }

// v2.3: Capturar miniatura do vídeo (v2.31: Fallback refinado)
async function captureVideoThumbnail(videoUrl) {
    if (!videoUrl) return null;
    return new Promise((resolve) => {
        const video = document.createElement('video');
        // ... rest of the logic if still needed, but mostly we'll use pre-captured
        // (Simplified for now as it's a fallback)
        video.src = videoUrl;
        video.crossOrigin = 'anonymous';
        video.currentTime = 0.5;
        video.onseeked = () => {
            const canvas = document.createElement('canvas');
            canvas.width = 400;
            canvas.height = (video.videoHeight / video.videoWidth) * 400 || 225;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            resolve(canvas.toDataURL('image/jpeg', 0.8));
        };
        video.onerror = () => resolve(null);
        setTimeout(() => resolve(null), 3000);
    });
}

window.copyToClipboard = function (text) {
    navigator.clipboard.writeText(text).then(() => {
        Swal.fire({
            icon: 'success',
            title: 'Copiado!',
            text: 'Nome do arquivo copiado para a área de transferência.',
            timer: 1500,
            showConfirmButton: false,
            toast: true,
            position: 'top-end'
        });
    });
};

// Gerar nome de arquivo para download baseado no áudio + resolução
function getDownloadFileName(resolution) {
    const musicNameInput = document.getElementById('musicNameInput');
    const audioInput = document.getElementById('audio');
    let baseName = 'video';

    if (musicNameInput && musicNameInput.value.trim().length > 0) {
        baseName = musicNameInput.value.trim();
    } else if (audioInput && audioInput.files.length > 0) {
        let audioName = audioInput.files[0].name;
        const dotIndex = audioName.lastIndexOf('.');
        if (dotIndex > 0) audioName = audioName.substring(0, dotIndex);
        baseName = audioName;
    }

    // Sanitizar nome do arquivo (mantendo acentos)
    baseName = baseName.replace(/[^a-zA-Z0-9\u00C0-\u00FF \-_]/g, '').trim().replace(/\s+/g, '-');
    return `${baseName}_${resolution}.mp4`;
}

function renderGeneratedVideos() {
    const grid = document.getElementById('generatedVideosGrid');
    const gallery = document.getElementById('generatedVideosGallery');
    console.log('[Gallery] Rendering grid. Found grid?', !!grid, 'Found gallery?', !!gallery);
    if (!grid || !gallery) return;

    gallery.style.display = 'block'; // Mostrar galeria
    grid.innerHTML = '';

    VIDEO_FORMATS.forEach(format => {
        const videos = generatedVideosState[format.id] || [];
        const isGenerated = videos.length > 0;

        const card = document.createElement('div');
        card.className = 'generated-video-card';
        card.style.cssText = `
                                display: flex; flex-direction: column; align-items: center; justify-content: center;
                                padding: 12px 10px; border-radius: 12px; text-align: center;
                                border: 2px solid ${isGenerated ? '#d97706' : 'rgba(0,0,0,0.1)'};
                                background: ${isGenerated ? '#fff7eb' : '#f5f5f5'};
                                color: ${isGenerated ? '#d97706' : '#9e9e9e'};
                                cursor: ${isGenerated ? 'pointer' : 'default'};
                                transition: all 0.2s;
                                position: relative;
                            `;

        if (isGenerated) {
            card.onclick = () => openVideoLibrary(format.id);
            card.title = `Ver galeria (${videos.length} vídeos)`;

            // Badge com a contagem
            card.innerHTML = `
                                    <div style="position:absolute; top:-8px; right:-8px; background:#ef4444; color:#fff; font-size:10px; font-weight:700; width:22px; height:22px; border-radius:50%; display:flex; align-items:center; justify-content:center; box-shadow:0 2px 4px rgba(0,0,0,0.2)">
                                        ${videos.length}
                                    </div>
                                    <i class="fas ${format.icon}" style="font-size:20px; margin-bottom:6px"></i>
                                    <span style="font-size:11px; font-weight:700">${format.label}</span>
                                    <span style="font-size:9px">Ver Galeria</span>
                                `;
        } else {
            card.innerHTML = `
                                    <i class="fas ${format.icon}" style="font-size:20px; margin-bottom:6px"></i>
                                    <span style="font-size:11px">${format.label}</span>
                                `;
        }

        grid.appendChild(card);
    });

    // 2. Renderizar formatos personalizados
    Object.keys(generatedVideosState).forEach(key => {
        if (key.startsWith('custom_')) {
            const videos = generatedVideosState[key];
            if (!videos || videos.length === 0) return;

            const label = videos[0].resolution || key.split('_')[1];
            const card = document.createElement('div');
            card.style.cssText = `
                                    display: flex; flex-direction: column; align-items: center; justify-content: center;
                                    padding: 12px 10px; border-radius: 12px; text-align: center;
                                    border: 2px solid #d97706;
                                    background: #fff7eb;
                                    color: #d97706;
                                    cursor: pointer;
                                    transition: all 0.2s;
                                    min-height: 80px;
                                    position: relative;
                                `;
            card.onclick = () => openVideoLibrary(key);
            card.innerHTML = `
                                    <div style="position:absolute; top:-8px; right:-8px; background:#ef4444; color:#fff; font-size:10px; font-weight:700; width:22px; height:22px; border-radius:50%; display:flex; align-items:center; justify-content:center; box-shadow:0 2px 4px rgba(0,0,0,0.2)">
                                        ${videos.length}
                                    </div>
                                    <i class="fas fa-cog" style="font-size:20px; margin-bottom:6px"></i>
                                    <span style="font-size:11px; font-weight:700">${label}</span>
                                    <span style="font-size:9px">Ver Galeria</span>
                                `;
            grid.appendChild(card);
        }
    });
}

// Expose to window for main.js and other modules
window.addGeneratedVideo = addGeneratedVideo;
window.renderGeneratedVideos = renderGeneratedVideos;
window.socialFormatSelect = socialFormatSelect;

async function addGeneratedVideo(formatId, url, fileName, dimensions = null, preCapturedThumb = null) {
    console.log(`[Gallery] addGeneratedVideo: format=${formatId}, fileName=${fileName}, url=${url ? 'OK' : 'NULL'}`);
    const resolution = dimensions ? `${dimensions.width}x${dimensions.height}` : formatId;

    // Se tivermos a miniatura pré-capturada, usamos ela. Caso contrário, tentamos capturar (fallback).
    let thumb = preCapturedThumb;
    if (!thumb) {
        console.log(`[Gallery] Capture thumb fallback for: ${fileName}`);
        thumb = await captureVideoThumbnail(url);
    } else {
        console.log(`[Gallery] Using pre-captured thumb for: ${fileName}`);
    }

    const videoData = {
        url,
        fileName,
        resolution,
        thumb,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        date: new Date().toLocaleDateString()
    };

    let key = formatId;
    if (formatId === 'custom' && dimensions) {
        key = `custom_${dimensions.width}x${dimensions.height}`;
    }

    if (!generatedVideosState[key]) {
        generatedVideosState[key] = [];
    }
    // Adicionar ao início (mais recentes primeiro)
    generatedVideosState[key].unshift(videoData);

    renderGeneratedVideos();
}

window.openVideoLibrary = function (key) {
    const videos = generatedVideosState[key] || [];
    const modal = document.getElementById('videoLibraryModal');
    const grid = document.getElementById('videoLibraryGrid');
    const title = document.getElementById('videoLibraryTitle');

    if (!modal || !grid) return;

    let label = key;
    const format = VIDEO_FORMATS.find(f => f.id === key);
    if (format) label = format.label;
    else if (key.startsWith('custom_')) label = key.split('_')[1];

    title.innerText = `Vídeos Gerados: ${label}`;
    grid.innerHTML = '';

    videos.forEach((video, index) => {
        const item = document.createElement('div');
        item.className = 'library-video-card';

        const thumbHtml = video.thumb
            ? `<img src="${video.thumb}" alt="Miniatura">`
            : `<i class="fas fa-video" style="opacity: 0.3;"></i>`;

        item.innerHTML = `
                                <div class="library-video-thumb">
                                    ${thumbHtml}
                                    <div style="position: absolute; inset: 0; background: rgba(0,0,0,0.2); display: flex; align-items: center; justify-content: center; opacity: 0; transition: opacity 0.2s;" onmouseover="this.style.opacity=1" onmouseout="this.style.opacity=0">
                                        <i class="fas fa-play-circle" style="font-size: 32px; color: #fff; cursor: pointer;" onclick="previewLibraryVideo('${video.url}', '${video.fileName}')"></i>
                                    </div>
                                </div>
                                <div class="library-video-info">
                                    <div class="library-video-header">
                                        <div class="library-video-name" title="${video.fileName}">${video.fileName}</div>
                                        <button class="library-copy-btn" title="Copiar nome" onclick="copyToClipboard('${video.fileName}')">
                                            <i class="fas fa-copy"></i>
                                        </button>
                                    </div>
                                    <div style="font-size:10px; opacity:0.6">${video.date} às ${video.timestamp}</div>
                                </div>
                                <div class="library-video-actions">
                                    <button class="library-btn preview" onclick="previewLibraryVideo('${video.url}', '${video.fileName}')">
                                        <i class="fas fa-eye"></i> Ver
                                    </button>
                                    <button class="library-btn download" onclick="downloadGalleryVideo('${video.url}', '${video.fileName}')">
                                        <i class="fas fa-download"></i> Baixar
                                    </button>
                                </div>
                            `;
        grid.appendChild(item);
    });

    modal.classList.add('active');
    document.body.classList.add('modal-open');
};

window.closeVideoLibrary = function () {
    const modal = document.getElementById('videoLibraryModal');
    if (modal) {
        modal.classList.remove('active');
        document.body.classList.remove('modal-open');
    }
};

window.previewLibraryVideo = function (url, fileName) {
    console.log(`[Gallery] previewLibraryVideo: ${fileName}, url=${url ? 'OK' : 'NULL'}`);
    // Reutiliza o modal de prévia original
    const previewPlayer = document.getElementById('videoPreviewPlayer');
    if (previewPlayer) {
        previewPlayer.src = url;
        window.openVideoPreviewModal(); // v2.3: Garante que o coração se mova
        // Configurar botões do modal de prévia para este vídeo específico
        const downloadBtn = document.getElementById('videoPreviewDownload');
        const downloadBtnDesktop = document.getElementById('videoPreviewDownloadDesktop');
        if (downloadBtn) {
            downloadBtn.onclick = () => {
                const a = document.createElement('a');
                a.href = url;
                a.download = fileName;
                document.body.appendChild(a);
                a.click();
                setTimeout(() => document.body.removeChild(a), 100);
            };
        }
        if (downloadBtnDesktop) {
            downloadBtnDesktop.onclick = downloadBtn.onclick;
        }
    }
};

window.downloadGalleryVideo = function (url, fileName) {
    console.log(`[Gallery] downloadGalleryVideo: ${fileName}`);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => document.body.removeChild(a), 100);
};

function resetGeneratedVideos() {
    generatedVideosState = {};
    renderGeneratedVideos();
}

// Inicializar galeria vazia
document.addEventListener('DOMContentLoaded', renderGeneratedVideos);

// Função para obter dimensões do formato selecionado
window.getVideoDimensions = getVideoDimensions;
function getVideoDimensions() {
    const format = socialFormatSelect.value;

    if (format === 'custom') {
        return {
            width: parseInt(customWidthInput.value) || 1080,
            height: parseInt(customHeightInput.value) || 1920
        };
    }

    const formats = {
        '9:16': { width: 1080, height: 1920 }, // Instagram Stories/Reels/TikTok
        '1:1': { width: 1080, height: 1080 }, // Instagram Feed/Facebook/Twitter
        '16:9': { width: 1920, height: 1080 }, // YouTube/Facebook/LinkedIn
        '4:5': { width: 1080, height: 1350 }  // Instagram Feed Retrato
    };

    return formats[format] || formats['9:16'];

}

/**
 * v5.0: Desenha a logo do template com suporte a bordas arredondadas e efeitos
 */
function drawTemplateLogo(ctx, logo, img, canvasWidth, canvasHeight, currentTime = 0) {
    if (!logo.visible || !img || !img.complete) return;

    let lw = logo.width * canvasWidth;
    let lh = lw / (logo.aspectRatio || (img.naturalWidth / img.naturalHeight));
    let lx = logo.x * canvasWidth - lw / 2;
    let ly = logo.y * canvasHeight;

    // v5.80: Animações Smooth Move com Intensidade
    if (logo.smoothMove) {
        const intensity = logo.smoothIntensity || 1.0;
        lx += Math.sin(currentTime * 2.5) * (20 * intensity);
        ly += Math.cos(currentTime * 2.0) * (15 * intensity);
    }

    ctx.save();

    // v5.60: Animação de Entrada
    const entryAnim = logo.entryAnimation || 'none';
    const entryDuration = 1.0; // 1 segundo
    if (entryAnim !== 'none' && currentTime < entryDuration) {
        const p = currentTime / entryDuration; // progress 0 to 1
        if (entryAnim === 'fade') {
            ctx.globalAlpha *= p;
        } else if (entryAnim === 'zoom') {
            const scale = 0.5 + (0.5 * p);
            ctx.translate(lx + lw / 2, ly + lh / 2);
            ctx.scale(scale, scale);
            ctx.translate(-(lx + lw / 2), -(ly + lh / 2));
            ctx.globalAlpha *= p;
        } else if (entryAnim === 'slide_up') {
            ly += (1 - p) * 100;
            ctx.globalAlpha *= p;
        } else if (entryAnim === 'slide_down') {
            ly -= (1 - p) * 100;
            ctx.globalAlpha *= p;
        }
    }

    // Aplicar Opacidade
    ctx.globalAlpha *= logo.opacity !== undefined ? logo.opacity : 0.95;

    // v5.1: Efeito de Sombra (se configurado ou padrão suave)
    ctx.shadowBlur = 15;
    ctx.shadowColor = 'rgba(0,0,0,0.5)';
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 4;

    // v5.0: Bordas Arredondadas (Se aplicável)
    if (logo.borderRadius > 0) {
        // v1.140: Corrigido fórmula de arredondamento. 50% agora é círculo (radius = min_dim / 2)
        const radius = Math.min(lw, lh) * (logo.borderRadius / 100);
        ctx.beginPath();
        ctx.moveTo(lx + radius, ly);
        ctx.arcTo(lx + lw, ly, lx + lw, ly + radius, radius);
        ctx.arcTo(lx + lw, ly + lh, lx + lw - radius, ly + lh, radius);
        ctx.arcTo(lx, ly + lh, lx, ly + lh - radius, radius);
        ctx.arcTo(lx, ly, lx + radius, ly, radius);
        ctx.closePath();
        ctx.clip();
    }

    ctx.drawImage(img, lx, ly, lw, lh);

    // v5.7: Indicadores de Snap ao Centro (Migrado da engine legada)
    if (typeof templatePreviewState !== 'undefined' && templatePreviewState.isDraggingLogo) {
        if (templatePreviewState.isLogoSnappedX || templatePreviewState.isLogoSnappedY) {
            ctx.restore(); // Restore to clean state for lines
            ctx.save();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2;
            ctx.setLineDash([5, 5]);

            if (logo.borderRadius > 0) {
                const radius = Math.min(lw, lh) * (logo.borderRadius / 100);
                ctx.beginPath();
                ctx.moveTo(lx + radius, ly);
                ctx.arcTo(lx + lw, ly, lx + lw, ly + radius, radius);
                ctx.arcTo(lx + lw, ly + lh, lx + lw - radius, ly + lh, radius);
                ctx.arcTo(lx, ly + lh, lx, ly + lh - radius, radius);
                ctx.arcTo(lx, ly, lx + lw, ly, radius);
                ctx.closePath();
                ctx.stroke();
            } else {
                ctx.strokeRect(lx, ly, lw, lh);
            }

            // v5.8: Tooltip "Centro"
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 13px Arial';
            ctx.textAlign = 'center';
            const label = (templatePreviewState.isLogoSnappedX && templatePreviewState.isLogoSnappedY) ? 'CENTRO PERFEITO' : 'CENTRO';
            ctx.fillText(label, lx + lw / 2, ly - 10);
        }
    }

    ctx.restore();
}

// v6.20: Função para desenhar ícone de nota musical (Colcheia)
function drawInstrumentalIcon(ctx, x, y, size, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.translate(x, y); // Centralizar
    const scale = size / 100; // Normalizar para base 100
    ctx.scale(scale, scale);
    ctx.translate(-50, -50); // Centralizar no path

    // DEBUG VISUAL: RETÂNGULO VERMELHO GIGANTE
    // Se aparecer, então a chamada está funcionando
    /*
    ctx.fillStyle = 'red';
    ctx.fillRect(0, 0, 100, 100);
    ctx.restore();
    return; 
    */
    // FIM DEBUG

    // Desenhar Colcheia (Eighth Note)
    ctx.beginPath();
    // Haste
    ctx.moveTo(65, 10);
    ctx.lineTo(65, 75);
    // Cabeça da nota
    ctx.ellipse(50, 80, 18, 12, -0.3, 0, Math.PI * 2);
    // Bandeira
    ctx.moveTo(65, 10);
    ctx.bezierCurveTo(65, 30, 90, 40, 90, 60); // Curva da bandeira
    ctx.lineTo(90, 45); // Espessura
    ctx.bezierCurveTo(90, 25, 75, 20, 65, 10);
    ctx.fill();

    // Sombra suave para destacar
    ctx.shadowColor = 'rgba(0,0,0,0.5)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetX = 2;
    ctx.shadowOffsetY = 2;
    ctx.stroke(); // Opcional para definição

    ctx.restore();
}

function drawCaptions(ctx, width, height, time, options = {}) {
    const captionsToUse = options.captions || (typeof currentCaptions !== 'undefined' ? currentCaptions : []);
    if (!window.templateConfig || !window.templateConfig.captions || window.templateConfig.captions.visible === false || !captionsToUse || captionsToUse.length === 0) return;

    // v5.14: Support both snake_case and camelCase for timestamps (resilience)
    const getStartTime = (c) => (typeof c.startTime !== 'undefined' ? c.startTime : c.start_time);
    const getEndTime = (c) => (typeof c.endTime !== 'undefined' ? c.endTime : c.end_time);

    // Find active caption
    const activeCaption = captionsToUse.find(c => {
        const start = getStartTime(c);
        const end = getEndTime(c);
        return time >= start && time < end;
    });

    if (!activeCaption) return;
    if (!activeCaption) return;

    // v6.20: Substituir texto placeholder por ícone musical
    // v6.21: Melhorar detecção de texto instrumental (Case Insensitive e Tolerante)
    const rawText = activeCaption.text ? String(activeCaption.text) : '';
    // Remover espaços extras e pontuação simples para comparação
    const cleanText = rawText.trim().toUpperCase().replace(/[.,;!]/g, '');

    // Check 1: Texto exato 'INSTRUMENTAL'
    // Check 2: Placeholder original
    // Check 3: Variantes comuns como "Instrumental." ou " instrumental "
    // Check 4: Contém 'INSTRUMENTAL' como palavra isolada (Extra safety for export)
    const isInstrumental = cleanText === 'INSTRUMENTAL' ||
        rawText === (typeof INSTRUMENTAL_PLACEHOLDER !== 'undefined' ? INSTRUMENTAL_PLACEHOLDER : 'INSTRUMENTAL') ||
        cleanText.includes('INSTRUMENTAL');

    // Debug Log (Visible in console during preview, maybe in server logs during export if captured)
    if (cleanText.includes('INSTRUMENTAL') && !isInstrumental) {
        console.log('[DrawCaptions] Potential instrumental detected but failed check:', { rawText, cleanText, isInstrumental });
    }

    if (isInstrumental) {
        // v6.23: Ocultar ícone 1 segundo antes do fim
        const endTime = getEndTime(activeCaption);
        if (time > endTime - 1.0) return;

        const config = window.templateConfig.captions;
        const color = config.color || '#ffffff';
        // Responsive Settings - Base size increased for better visibility
        const baseSize = Math.max(24, width * 0.075);
        const iconSize = baseSize * 2.0; // Ícone maior que o texto base
        const yPos = (config.y || 0.8) * height; // Posição Y configurada

        drawInstrumentalIcon(ctx, width / 2, yPos, iconSize, color);
        return;
    }

    const config = window.templateConfig.captions;
    const fontName = config.fontFamily || config.font || 'Outfit';
    const style = config.animation || 'none';

    // v5.12: Correctly interpret 'mode' ('phrase' vs 'word')
    const isFullMode = (config.mode === 'phrase' || config.mode === 'full' || config.fullMode === true || !config.mode);


    const textColor = config.color || '#ffffff';
    const isBold = config.isBold !== false;
    const textCase = config.textCase || 'uppercase';

    // v5.12: Default Font Size 70% if not set
    if (typeof config.fontSize === 'undefined') config.fontSize = 70;
    const fontSizeMultiplier = (config.fontSize || 70) / 100;

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Responsive Settings - Base size increased for better visibility
    const baseSize = Math.max(24, width * 0.075);
    const fontSize = baseSize * fontSizeMultiplier;
    const lineHeight = fontSize * 1.3;
    const maxLineWidth = width * 0.9;
    ctx.font = `${isBold ? 'bold' : ''} ${fontSize}px "${fontName}"`;

    // v6.25: Helper for words based on mode
    const getWords = (caption) => {
        // Se estiver em modo frase ou não houver palavras, usar o texto da frase
        if (isFullMode || !caption.words || caption.words.length === 0) {
            const parts = caption.text.trim().split(/\s+/);
            const startTime = getStartTime(caption);
            const endTime = getEndTime(caption);
            const totalDur = Math.max(0.1, endTime - startTime);
            const perWord = totalDur / parts.length;
            return parts.map((w, i) => ({
                text: w,
                start: startTime + (i * perWord),
                end: startTime + ((i + 1) * perWord)
            }));
        }
        // Caso contrário, usar as palavras já editadas
        return caption.words;
    };

    const rawWords = getWords(activeCaption);
    const spaceWidth = ctx.measureText(' ').width;

    // Layout Engine: Word Wrapping
    const lines = [];
    let currentLine = [];
    let currentLineW = 0;

    rawWords.forEach(wordObj => {
        const w = ctx.measureText(wordObj.text).width;
        if (currentLineW + w > maxLineWidth && currentLine.length > 0) {
            lines.push({ words: currentLine, width: currentLineW - spaceWidth });
            currentLine = [];
            currentLineW = 0;
        }
        currentLine.push({ ...wordObj, width: w });
        currentLineW += w + spaceWidth;
    });
    if (currentLine.length > 0) lines.push({ words: currentLine, width: currentLineW - spaceWidth });

    // Vertical Positioning
    if (typeof config.y === 'undefined') config.y = 0.8;
    const totalBlockHeight = lines.length * lineHeight;
    const blockCenterY = height * config.y;
    const startY = blockCenterY - (totalBlockHeight / 2) + (lineHeight / 2);

    // Common Styles
    ctx.fillStyle = textColor;
    ctx.shadowColor = 'rgba(0,0,0,0.8)';
    ctx.shadowBlur = 4;
    ctx.shadowOffsetX = 2;
    ctx.shadowOffsetY = 2;

    // v5.13: Draw Loop
    lines.forEach((lineObj, lineIdx) => {
        let currentX = (width - lineObj.width) / 2;
        const lineY = startY + (lineIdx * lineHeight);

        lineObj.words.forEach(word => {
            const isCurrent = time >= word.start && time < word.end;
            const isFuture = time < word.start;
            const textToDraw = textCase === 'uppercase' ? word.text.toUpperCase() : word.text;

            // v5.13: Centering for Word Mode (Always at blockCenterY)
            let drawX, drawY;
            if (!isFullMode && config.mode === 'word') {
                drawX = width / 2;
                drawY = blockCenterY;
            } else {
                drawX = currentX + (word.width / 2);
                drawY = lineY;
            }

            let shouldDraw = false;
            if (isFullMode) {
                shouldDraw = true;
            } else {
                shouldDraw = isCurrent;
            }

            // Style Overrides (Force draw all words for animations in full mode)
            if (isFullMode && ['pop', 'fade_in', 'slide_up', 'bounce', 'typewriter', 'elastic'].includes(style)) {
                shouldDraw = true;
            }

            if (shouldDraw) {
                ctx.save();
                if (isFullMode && style !== 'karaoke' && style !== 'none') {
                    // Global animation for full mode is tricky word-by-word.
                    // For now, if fullMode and not karaoke, we draw everything at 100% alpha unless it's a dedicated style
                    // If style is fade_in, we show all words.
                    ctx.fillText(textToDraw, drawX, drawY);
                } else if (style === 'none' || (isFullMode && style === 'none')) {
                    ctx.fillText(textToDraw, drawX, drawY);
                } else if (style === 'pop') {
                    let scale = 1;
                    if (isCurrent) {
                        const p = (time - word.start) / (word.end - word.start);
                        if (p < 0.2) scale = 0.5 + (p * 5 * 0.7);
                        else if (p < 0.4) scale = 1.2 - ((p - 0.2) * 5 * 0.2);
                    }
                    if (scale !== 1) ctx.font = `${isBold ? 'bold' : ''} ${fontSize * scale}px "${fontName}"`;
                    ctx.fillText(textToDraw, drawX, drawY);
                } else if (style === 'fade_in') {
                    const p = Math.min(1, Math.max(0, (time - word.start) * 5));
                    ctx.globalAlpha = isFuture ? 0 : p;
                    ctx.fillText(textToDraw, drawX, drawY);
                } else if (style === 'karaoke') {
                    ctx.fillStyle = 'rgba(255,255,255,0.3)';
                    if (isCurrent || (time >= word.end)) ctx.fillStyle = textColor;
                    if (isCurrent) { ctx.shadowColor = '#fbbf24'; ctx.shadowBlur = 10; }
                    ctx.fillText(textToDraw, drawX, drawY);
                } else if (style === 'slide_up') {
                    const p = Math.min(1, Math.max(0, (time - word.start) * 5));
                    if (!isFuture) {
                        const yOff = (1 - p) * 20;
                        ctx.globalAlpha = p;
                        ctx.fillText(textToDraw, drawX, drawY + yOff);
                    }
                } else if (style === 'bounce') {
                    let yOff = 0;
                    if (isCurrent) yOff = Math.abs(Math.sin((time - word.start) * 8)) * -10;
                    ctx.fillText(textToDraw, drawX, drawY + yOff);
                } else if (style === 'typewriter') {
                    if (!isFuture) ctx.fillText(textToDraw, drawX, drawY);
                } else if (style === 'glow') {
                    if (isCurrent) { ctx.shadowColor = '#00ffff'; ctx.shadowBlur = 20; }
                    ctx.fillText(textToDraw, drawX, drawY);
                }
                ctx.restore();
            }
            currentX += word.width + spaceWidth;
        });
    });

    // v5.13: Hover/Dragging Border for Captions
    const isExport = options.isExport === true;
    const isHovered = !isExport && (typeof window.hoveredTextSegment !== 'undefined' && window.hoveredTextSegment === 'captions');
    const isDragging = !isExport && (typeof templatePreviewState !== 'undefined' && templatePreviewState.isDraggingCaption);

    if (isDragging || isHovered) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);

        let rectW, rectH;
        if (!isFullMode && config.mode === 'word') {
            // Word mode: Border fits the active word or a standard small box
            const activeWord = rawWords.find(w => time >= w.start && time < w.end) || rawWords[0];
            const wordW = ctx.measureText(textCase === 'uppercase' ? activeWord.text.toUpperCase() : activeWord.text).width;
            rectW = Math.max(wordW * 1.5, width * 0.4);
            rectH = lineHeight * 1.5;
        } else {
            // Phrase mode: Box covers the multi-line block
            rectW = width * 0.95;
            rectH = Math.max(lineHeight, totalBlockHeight) + 40;
        }

        ctx.strokeRect((width - rectW) / 2, blockCenterY - rectH / 2, rectW, rectH);
        ctx.setLineDash([]);

        if (isHovered && (typeof templatePreviewState !== 'undefined' && !templatePreviewState.isDraggingCaption)) {
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 13px Arial';
            ctx.textAlign = 'center';
            ctx.fillText('LEGENDA (ARRASTE P/ POSICIONAR)', width / 2, blockCenterY - rectH / 2 - 10);
        }
    }


    // v5.7: Indicador de Snap Vertical (Migrado)
    if (!isExport && typeof templatePreviewState !== 'undefined' && templatePreviewState.isCaptionSnappedY) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(0, blockCenterY);
        ctx.lineTo(width, blockCenterY);
        ctx.stroke();
    }

    ctx.restore();
}

// Função para calcular tamanhos proporcionais baseados no formato
function getProportionalSizes(dimensions) {
    // Base: 1080x1920 (formato padrão 9:16)
    const baseHeight = 1920;
    const scale = dimensions.height / baseHeight;

    // Especificações exatas para 1080x1920
    const is1080x1920 = dimensions.width === 1080 && dimensions.height === 1920;

    const dynamicMarginPercent = is1080x1920 ? (52.61 / 1080) : 0.10;
    const leftMargin = dimensions.width * dynamicMarginPercent;
    const rightMargin = dimensions.width * dynamicMarginPercent;

    // Logo: 434.39px de largura, top 95.24px, alinhada à esquerda para 1080x1920
    const contentWidth = Math.max(dimensions.width - leftMargin - rightMargin, 50);
    const logoWidth = is1080x1920 ? 434.39 : Math.min(dimensions.width * 0.35, contentWidth);
    const logoHeight = Math.floor(logoWidth * (115 / 247));
    const logoTop = is1080x1920 ? 95.24 : Math.max(dimensions.height * 0.05, 40);
    const logoLeft = leftMargin;

    // Retângulo de contato: 965.37px largura, 163.35px altura para 1080x1920
    const contactWidth = is1080x1920 ? 965.37 : contentWidth;
    const contactHeight = is1080x1920 ? 163.35 : Math.floor(120 * scale);

    // Fontes para 1080x1920
    const questionFontSize = is1080x1920 ? 64.6 : 24 * scale;
    const phoneFontSize = is1080x1920 ? 35.77 : 15 * scale;

    // Retângulo de compositores: 965.37px largura, 421.21px altura para 1080x1920
    const composersWidth = is1080x1920 ? 965.37 : contentWidth;
    const composersHeight = is1080x1920 ? 421.21 : Math.floor(120 * scale);
    const composersFontSize = is1080x1920 ? 40 : 14 * scale;

    // Para outros formatos, usar escala proporcional
    if (!is1080x1920) {
        const baseBarFontSize = 14;
        const baseQuestionFontSize = 24;
        const basePhoneFontSize = 15;
        const baseIconSize = 16;

        let barFontSize = baseBarFontSize * scale;
        let questionFontSizeScaled = baseQuestionFontSize * scale;
        let phoneFontSizeScaled = basePhoneFontSize * scale;
        let iconSize = baseIconSize * scale;

        if (dimensions.width === 1080 && dimensions.height === 1080) {
            barFontSize = barFontSize * 1.1;
            questionFontSizeScaled = questionFontSizeScaled * 1.1;
            phoneFontSizeScaled = phoneFontSizeScaled * 1.1;
            iconSize = iconSize * 1.1;
        } else if (dimensions.width === 1920 && dimensions.height === 1080) {
            barFontSize = barFontSize * 1.1;
            questionFontSizeScaled = questionFontSizeScaled * 1.1;
            phoneFontSizeScaled = phoneFontSizeScaled * 1.1;
            iconSize = iconSize * 1.1;
        } else if (dimensions.width === 1080 && dimensions.height === 1350) {
            barFontSize = barFontSize * 1.1;
            questionFontSizeScaled = questionFontSizeScaled * 1.1;
            phoneFontSizeScaled = phoneFontSizeScaled * 1.1;
            iconSize = iconSize * 1.1;
        }

        return {
            footerFontSize: Math.max(20, Math.floor(28 * scale)),
            barFontSize: Math.max(barFontSize, Math.floor(barFontSize * scale)),
            questionFontSize: Math.max(questionFontSizeScaled, Math.floor(questionFontSizeScaled * scale)),
            phoneFontSize: Math.max(phoneFontSizeScaled, Math.floor(phoneFontSizeScaled * scale)),
            barHeight: Math.floor(120 * scale),
            phoneBarHeight: Math.floor(80 * scale),
            iconSize: Math.max(iconSize, Math.floor(iconSize * scale)),
            logoWidth: logoWidth,
            logoHeight: logoHeight,
            padding: Math.max(10, Math.floor(20 * scale)),
            logoLeft: logoLeft,
            logoTop: logoTop,
            logoContainerHeight: Math.max(71.3334, Math.floor(71.3334 * scale)),
            logoImageWidthPercent: 0.86,
            leftMargin: leftMargin,
            rightMargin: rightMargin,
            contactWidth: contactWidth,
            contactHeight: contactHeight,
            composersWidth: composersWidth,
            composersHeight: composersHeight
        };
    }

    return {
        footerFontSize: Math.max(20, Math.floor(28 * scale)),
        barFontSize: composersFontSize,
        questionFontSize: questionFontSize,
        phoneFontSize: phoneFontSize,
        barHeight: composersHeight,
        phoneBarHeight: contactHeight,
        iconSize: Math.max(16, Math.floor(16 * scale)),
        logoWidth: logoWidth,
        logoHeight: logoHeight,
        padding: Math.max(10, Math.floor(20 * scale)),
        logoLeft: logoLeft,
        logoTop: logoTop,
        logoContainerHeight: logoHeight + 69.57, // altura + margem inferior
        logoImageWidthPercent: 0.86,
        leftMargin: leftMargin,
        rightMargin: rightMargin,
        contactWidth: contactWidth,
        contactHeight: contactHeight,
        composersWidth: composersWidth,
        composersHeight: composersHeight
    };
}


// ========================
// FUNÇÃO BASE DE RENDERIZAÇÃO
// Baseada na rotina fornecida, adaptada para integração com formulário
// ========================

// SVG da marca (texto "compositor.top")
const SVG_LOGO_STRING = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 435 69"><g opacity="1"><text x="0" y="50" fill="#ffffff" font-family="Helvetica, Arial, sans-serif" font-size="48" font-weight="700">compositor.top</text></g></svg>';

// Util: converte SVG string -> dataURL
function svgToDataUrl(svgString) {
    return "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svgString)));
}

// Util: quebra de texto em linhas (alinhamento left)
function wrapTextLeft(ctx, text, maxWidth) {
    const words = text.split(/\s+/);
    const lines = [];
    let cur = "";
    for (let w of words) {
        const test = cur ? (cur + " " + w) : w;
        if (ctx.measureText(test).width > maxWidth && cur) {
            lines.push(cur);
            cur = w;
        } else {
            cur = test;
        }
    }
    if (cur) lines.push(cur);
    return lines;
}

// Função para renderizar frame final com texto de chamada
// v2.83: Agora aceita selectedBackgroundType como argumento para evitar leitura do DOM no loop
function renderFinalFrame(ctx, canvas, width, height, timeInFrame, frameDuration, selectedBackgroundType = 'color') {
    // v2.79: Preencher fundo (usar o bgColor selecionado se for modo cor sólida)
    const backgroundColorInput = document.getElementById('backgroundColor');
    const bgColor = (selectedBackgroundType === 'color' && backgroundColorInput) ? backgroundColorInput.value : '#000000';

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, width, height);

    // Se houver imagens, mostrar a última imagem com zoom final
    if (typeof loadedImages !== 'undefined' && loadedImages && loadedImages.length > 0) {
        const lastImg = loadedImages[loadedImages.length - 1].img;
        const lastImagePosition = (typeof backgroundImages !== 'undefined' && backgroundImages && backgroundImages.length > 0)
            ? (backgroundImages[backgroundImages.length - 1]?.position || 'center-center')
            : 'center-center';
        const pos = getImagePosition(lastImg, canvas, lastImagePosition);
        // Zoom final: manter no tamanho original (zoomProgress = 1)
        drawImageWithZoom(ctx, lastImg, pos, 1);
    }

    // NÃO renderizar logo no frame final - apenas o texto de chamada

    // Texto de chamada centralizado
    const textLines = [
        "Acesse,",
        "www.compositor.top,",
        "e venha ser top também!"
    ];

    const refSize = Math.min(width, height);
    const fontSize = Math.max(24, Math.round(refSize * 0.04));
    const lineHeight = fontSize * 1.5;
    const textAreaWidth = width * 0.8; // 80% da largura
    const textAreaX = width * 0.1; // 10% de margem de cada lado

    // Calcular altura total do texto
    const totalTextHeight = textLines.length * lineHeight;
    // Posicionar na metade superior da tela para evitar que o botão de play dificulte a leitura
    const textStartY = height * 0.25; // 25% da altura (metade superior)

    // Animação de fade in
    const fadeProgress = Math.min(timeInFrame / 0.5, 1); // Fade in em 0.5s
    const textAlpha = fadeProgress;

    ctx.save();
    ctx.globalAlpha = textAlpha;
    // Obter fonte selecionada
    const fontFamilyEl = document.getElementById('textFontFamily');
    const selectedFont = fontFamilyEl ? fontFamilyEl.value : 'Outfit';
    ctx.font = `bold ${fontSize}px '${selectedFont}', Arial, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillStyle = "#ffffff";

    const shadowColor = '#000000e8';
    const shadowOffsetX = 3;
    const shadowOffsetY = 3;

    let currentY = textStartY;
    const centerX = textAreaX + (textAreaWidth / 2);

    for (let line of textLines) {
        // Sombra
        ctx.fillStyle = shadowColor;
        ctx.fillText(line, centerX + shadowOffsetX, currentY + shadowOffsetY);
        // Texto
        ctx.fillStyle = "#ffffff";
        ctx.fillText(line, centerX, currentY);
        currentY += lineHeight;
    }

    ctx.restore();
}

// Util: quebra de texto centralizado (retorna linhas)
// v1.110: Helper unificado para quebra de linha (agora global)
function getUniversalWrappedLines(ctx, text, maxWidth) {
    if (!text) return [];
    const words = text.split(' ');
    const lines = [];
    let currentLine = '';

    words.forEach(word => {
        const testLine = currentLine + (currentLine ? ' ' : '') + word;
        const metrics = ctx.measureText(testLine);
        if (metrics.width > maxWidth && currentLine) {
            lines.push(currentLine);
            currentLine = word;
        } else {
            currentLine = testLine;
        }
    });
    if (currentLine) lines.push(currentLine);
    return lines;
}

// v1.110: MOTOR ÚNICO DE RENDERIZAÇÃO DE TEXTO
// Garante paridade absoluta entre Preview e Exportação
function renderUniversalStack(ctx, width, height, texts, config = {}) {
    if (!ctx || !texts) return;

    try {
        const fontSize = height * 0.025; // 2.5% da altura
        const fontFamily = texts.fontFamily || 'Outfit, Arial, sans-serif';
        const maxWidth = width * 0.9;
        const animationProgress = config.animationProgress !== undefined ? config.animationProgress : 1.0;
        const textColor = config.textColor || '#ffffff';
        const shadowColor = config.shadowColor || 'rgba(0,0,0,0.8)';
        const globalAlpha = config.alpha !== undefined ? config.alpha : 1.0;

        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top'; // v5.9: Fix baseline for predictable hitboxes
        const isExport = config.isExport === true;
        ctx.globalAlpha = globalAlpha * (config.useAnimation ? animationProgress : 1.0);

        // ============================================================
        // CONSTRUIR PILHA DE SEGMENTOS
        // ============================================================
        const textSegments = [];



        // 1. Texto de Chamada ("Achou seu hit?")
        if (texts.showHit && texts.hitText) {
            const size = (texts.hitTextSize || 50) * (fontSize / 50);
            textSegments.push({ id: 'hitText', type: 'wrapped', text: texts.hitText, size: size, gap: size * 0.4 });
        }

        // 2. Nome da Música (Centro do Bloco)
        if (texts.showMusicName && texts.musicName) {
            const size = (texts.musicNameSize || 70) * (fontSize / 50);
            textSegments.push({ id: 'musicName', type: 'wrapped', text: texts.musicName.toUpperCase(), size: size, gap: size * 0.4 });
        }

        // 3. Telefone (Escalável)
        if (texts.showPhone) {
            const phoneText = ((texts.prefix || '') + ' ' + (texts.telefone || texts.phone || '')).trim();
            const size = (texts.phoneSize || 50) * (fontSize / 50);
            textSegments.push({ id: 'phone', type: 'phone', text: phoneText, size: size, gap: size * 1.2 });
        }

        // 4. Compositores (Base do Bloco)
        if (texts.showComposers && texts.compositores) {
            const size = (texts.composersSize || 40) * (fontSize / 50);
            textSegments.push({ id: 'composers', type: 'wrapped', text: texts.compositores, size: size, gap: 0 });
        }

        // Diagnóstico rápido se estiver vazio (v11.5)
        if (textSegments.length === 0) {
            if (!window._universalStackWarn) {
                console.warn('[renderUniversalStack] Sem segmentos para desenhar:', texts);
                window._universalStackWarn = true;
                setTimeout(() => window._universalStackWarn = false, 5000);
            }
            ctx.restore();
            return;
        }

        // Medir altura total do bloco para posicionamento
        let totalContentHeight = 0;
        textSegments.forEach((seg, i) => {
            ctx.font = `bold ${seg.size}px ${fontFamily}`;
            if (seg.type === 'wrapped') {
                const lines = getUniversalWrappedLines(ctx, seg.text, maxWidth);
                seg.calculatedLines = lines;
                seg.height = lines.length * (seg.size * 1.2);
            } else if (seg.type === 'phone') {
                let currentSize = seg.size;
                ctx.font = `bold ${currentSize}px ${fontFamily}`;
                let m = ctx.measureText(seg.text);
                if (m.width > maxWidth) {
                    currentSize = seg.size * (maxWidth / m.width);
                }
                seg.finalSize = currentSize;
                seg.height = currentSize * 1.2;
            }
            totalContentHeight += Math.max(0, seg.height) + (i < textSegments.length - 1 ? seg.gap : 0);
        });
        window.lastTextSegments = textSegments;

        // Safety Scale
        const maxHeightAllowed = height * 0.45;
        let finalScale = 1.0;
        if (totalContentHeight > 0 && totalContentHeight > maxHeightAllowed) {
            finalScale = maxHeightAllowed / totalContentHeight;
        }

        // Garantir que a escala é válida
        if (isNaN(finalScale) || !isFinite(finalScale) || finalScale <= 0) {
            finalScale = 1.0;
        }


        // Posição Vertical
        const scaledHeight = totalContentHeight * finalScale;
        const position = texts.textPosition || 'base';
        let startY;

        if (position === 'topo') {
            startY = height * 0.15 + 50;
        } else if (position === 'centro') {
            startY = (height / 2) - (scaledHeight / 2);
        } else {
            startY = (height * 0.85 - 50) - scaledHeight;
        }

        // Aplicar Offset Global (Legacy)
        if (texts.yOffset) {
            startY += texts.yOffset * height;
        }

        // Aplicar Transformações
        const baseX = width / 2;
        const baseY = startY;

        ctx.translate(baseX, baseY);

        if (config.useAnimation) {
            const isEntry = config.isEntryPhase !== undefined ? config.isEntryPhase : (animationProgress < 1.0);
            const animationType = isEntry ? 'entry' : 'exit';
            const selectedAnimation = config[`${animationType}Animation`] || (isEntry ? 'slideZoomRight' : 'fadeOut');

            let animTransform = { translateX: 0, translateY: 0, scaleX: 1, scaleY: 1, rotation: 0, alpha: 1 };

            if (window.TEXT_ANIMATIONS && window.TEXT_ANIMATIONS[animationType] && window.TEXT_ANIMATIONS[animationType][selectedAnimation]) {
                const animFunc = window.TEXT_ANIMATIONS[animationType][selectedAnimation].func;
                animTransform = animFunc(animationProgress, width, height);
            } else {
                const textOffsetX = width * 0.5 * (1 - animationProgress);
                const textScale = 0.3 + (0.7 * animationProgress);
                animTransform = { translateX: textOffsetX, translateY: 0, scaleX: textScale, scaleY: textScale, rotation: 0, alpha: 1 };
            }

            ctx.translate(animTransform.translateX, animTransform.translateY);
            if (animTransform.rotation) ctx.rotate(animTransform.rotation * Math.PI / 180);
            ctx.scale(animTransform.scaleX * finalScale, (animTransform.scaleY || animTransform.scaleX) * finalScale);
            ctx.globalAlpha = ctx.globalAlpha * animTransform.alpha;
        } else {
            ctx.scale(finalScale, finalScale);
        }

        // DESENHAR SEGMENTOS
        let currentStackY = 0;
        textSegments.forEach(seg => {
            ctx.save();
            // Aplicar Offset Individual do Segmento (v5.8)
            const segYOffset = parseFloat(texts[seg.id + 'YOffset']) || 0;
            const segOffset = segYOffset * (height / (finalScale || 1));
            ctx.translate(0, segOffset);

            // Salvar Bounding Box para Interação (Global Coords)
            seg.globalY = startY + (currentStackY * finalScale) + (segOffset * finalScale);
            seg.globalHeight = (seg.height * finalScale) * 0.85;

            if (seg.type === 'wrapped') {
                ctx.font = `bold ${seg.size}px ${fontFamily}`;
                const strokeWidth = seg.size * 0.08;
                seg.calculatedLines.forEach((line, li) => {
                    const y = currentStackY + li * (seg.size * 1.2);
                    ctx.strokeStyle = '#000000';
                    ctx.lineWidth = strokeWidth;
                    ctx.lineJoin = 'round';
                    ctx.lineCap = 'round';
                    ctx.strokeText(line, 0, y);
                    ctx.fillStyle = textColor;
                    ctx.fillText(line, 0, y);
                });
            } else if (seg.type === 'phone') {
                ctx.font = `bold ${seg.finalSize}px ${fontFamily}`;
                const strokeWidth = seg.finalSize * 0.08;
                ctx.strokeStyle = '#000000';
                ctx.lineWidth = strokeWidth;
                ctx.lineJoin = 'round';
                ctx.lineCap = 'round';
                ctx.strokeText(seg.text, 0, currentStackY);
                ctx.fillStyle = textColor;
                ctx.fillText(seg.text, 0, currentStackY);
            }

            // v5.10: Draw Hover/Drag Border (Skip on Export)
            if (!isExport && typeof window.hoveredTextSegment !== 'undefined' && window.hoveredTextSegment === seg.id) {
                const boxH = seg.height * 0.85;
                const visualW = (seg.type === 'wrapped' || seg.type === 'phone') ? (maxWidth / (finalScale || 1)) * 1.1 : (maxWidth / (finalScale || 1));
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
                ctx.lineWidth = 2 / (finalScale || 1);
                ctx.setLineDash([5 / (finalScale || 1), 5 / (finalScale || 1)]);
                ctx.strokeRect(-visualW / 2, currentStackY, visualW, boxH);
                ctx.setLineDash([]);
            }

            currentStackY += seg.height + (seg.gap || 0);
            ctx.restore();
        });

        ctx.restore();
    } catch (err) {
        console.error('[renderUniversalStack] ERRO CRÍTICO:', err);
        ctx.restore();
    }
}

function wrapTextCenter(ctx, text, maxWidth) {
    return wrapTextLeft(ctx, text, maxWidth);
}

// Função base de renderização - adaptada para canvas existente
// Função para renderizar textos com animações de entrada
function renderTextsWithAnimation(ctx, canvas, composersText, phoneText, width, height, opts = {}) {
    const animationProgress = opts.animationProgress || 1;
    // Ler animações selecionadas do DOM (apenas na primeira chamada ou se não fornecidas)
    const entryAnimation = opts.entryAnimation || document.getElementById('textEntryAnimation')?.value || 'slideZoomRight';
    const exitAnimation = opts.exitAnimation || document.getElementById('textExitAnimation')?.value || 'fadeOut';

    // v3.0: Usar flag explícita para determinar fase (ao invés de comparar progress)
    const isEntryPhase = opts.isEntryPhase !== undefined ? opts.isEntryPhase : (animationProgress < 1.0);

    // Preparar objeto de textos compatível com o motor universal
    const texts = {
        hitText: opts.hitText,
        showHit: opts.showHitText !== false,
        musicName: opts.musicName,
        showMusicName: opts.showMusicName !== false,
        prefix: opts.phonePrefix || '', // Note: No exportação passamos phoneText já formatado, mas o motor aceita phone puramente
        telefone: phoneText, // No export, phoneText já vem com prefixo e tudo
        showPhone: opts.showPhoneText !== false,
        compositores: composersText,
        showComposers: opts.showComposersText !== false,
        fontFamily: opts.fontFamily,
        textPosition: opts.textPosition || 'base'
    };

    // Chamar motor universal com animação habilitada
    renderUniversalStack(ctx, width, height, texts, {
        useAnimation: true,
        animationProgress: animationProgress,
        isEntryPhase: isEntryPhase,
        entryAnimation: entryAnimation,
        exitAnimation: exitAnimation,
        textColor: opts.textColor || "#ffffff",
        alpha: 1.0, // Alpha é controlado pela animação agora
        isExport: opts.isExport
    });
}

async function renderImagemFull(ctx, canvas, composersText, phoneText, width, height, opts = {}) {
    // Background
    if (opts.backgroundColor) {
        ctx.fillStyle = opts.backgroundColor;
        ctx.fillRect(0, 0, width, height);
    }

    // Preparar objeto de textos compatível com o motor universal
    const texts = {
        hitText: opts.hitText,
        showHit: opts.showHitText !== false,
        musicName: opts.musicName,
        showMusicName: opts.showMusicName !== false,
        prefix: opts.phonePrefix || '',
        telefone: phoneText,
        showPhone: opts.showPhoneText !== false,
        compositores: composersText,
        showComposers: opts.showComposersText !== false,
        fontFamily: opts.fontFamily || 'Outfit',
        textPosition: opts.textPosition || 'base'
    };

    // Chamar motor universal
    renderUniversalStack(ctx, width, height, texts, {
        useAnimation: false,
        textColor: opts.textColor || "#ffffff",
        isExport: opts.isExport
    });

    // Função interna para desenhar logo
    const drawLogo = (logoImg) => {
        // Logo = 33.33% da largura do canvas em todas as resoluções
        const logoWidthMultiplier = 1 / 3; // 33.33%

        const logoW = width * logoWidthMultiplier;
        const logoH = logoW * (logoImg.height / logoImg.width);

        // Detectar resolução 1920x1080
        const is1920x1080 = (width === 1920 && height === 1080);

        // Calcular posição da logo
        let logoX, logoY;

        if (is1920x1080) {
            // Para 1920x1080: margem de topo = altura da logo
            logoX = width * 0.05; // margem esquerda padrão (5%)
            logoY = logoH; // margem de topo = altura da logo
        } else {
            // Para outras resoluções: centralizar na banda 1
            const band1Top = 0;
            const bandH = height / 5;
            const band1CenterY = band1Top + bandH / 2;
            logoX = width * 0.05; // margem esquerda padrão (5%)
            logoY = band1CenterY - logoH / 2;
        }

        ctx.save();
        // Aplicar opacidade se definida
        if (opts.logoOpacity !== undefined) {
            ctx.globalAlpha = opts.logoOpacity;
        }
        // Adicionar sombra ao redor da logo para destacar em fundos brancos
        ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
        ctx.shadowBlur = 10;
        ctx.shadowOffsetX = 3;
        ctx.shadowOffsetY = 3;
        ctx.drawImage(logoImg, logoX, logoY, logoW, logoH);
        ctx.restore();
    };

    // Prepare logo image - usar arquivo SVG diretamente
    if (opts.skipLogo === true) {
        return Promise.resolve(canvas);
    }

    return new Promise((resolve) => {
        const logoImg = new Image();
        logoImg.crossOrigin = 'anonymous';
        logoImg.onload = () => {
            try {
                drawLogo(logoImg);
                resolve(canvas);
            } catch (err) {
                console.error('Erro ao processar logo:', err);
                resolve(canvas);
            }
        };
        logoImg.onerror = () => {
            console.warn('Erro ao carregar logo.');
            resolve(canvas);
        };
        logoImg.src = 'images/logo-hitmakerstudio - white - large.svg';
    });
}
// Tipos de transição disponíveis
// Tipos de transição em português
const transitionTypes = [
    { value: 'none', label: 'Sem Transição' },
    { value: 'fade', label: 'Dissolver' },
    { value: 'slideLeft', label: 'Slide ← Esquerda' },
    { value: 'slideRight', label: 'Slide → Direita' },
    { value: 'slideUp', label: 'Slide ↑ Cima' },
    { value: 'slideDown', label: 'Slide ↓ Baixo' },
    { value: 'zoomIn', label: 'Zoom In (Aproximar)' },
    { value: 'zoomOut', label: 'Zoom Out (Afastar)' },
    { value: 'wipeLeft', label: 'Wipe ← Esquerda' },
    { value: 'wipeRight', label: 'Wipe → Direita' }
];

// Opções de duração (1s até 4s com incrementos de 0.10s)
const durationOptions = [];
for (let i = 1.0; i <= 4.0; i += 0.1) {
    const seconds = Math.round(i * 10) / 10;
    durationOptions.push({
        value: seconds,
        label: seconds === 1 ? '1s' : seconds.toFixed(1) + 's'
    });
}

// Opções de posição
const positionOptions = [
    { value: 'top-left', label: '↖ Topo Esquerda' },
    { value: 'top-center', label: '↑ Topo Centro' },
    { value: 'top-right', label: '↗ Topo Direita' },
    { value: 'center-left', label: '← Centro Esquerda' },
    { value: 'center-center', label: '⊙ Centro' },
    { value: 'center-right', label: '→ Centro Direita' },
    { value: 'bottom-left', label: '↙ Inferior Esquerda' },
    { value: 'bottom-center', label: '↓ Inferior Centro' },
    { value: 'bottom-right', label: '↘ Inferior Direita' }
];

// Função para gerar cor aleatória para a timeline (sem repetições)
function generateRandomColor(excludeColors = []) {
    const colors = [
        '#8B4513', '#9ACD32', '#228B22', '#000000', '#FF0000',
        '#FFA500', '#4169E1', '#9370DB', '#FF1493', '#00CED1',
        '#32CD32', '#FFD700', '#DC143C', '#8B008B', '#2E8B57',
        '#FF6347', '#4682B4', '#DDA0DD', '#F0E68C', '#20B2AA'
    ];
    const availableColors = colors.filter(c => !excludeColors.includes(c));
    if (availableColors.length === 0) {
        // Se todas as cores foram usadas, retornar uma aleatória
        return colors[Math.floor(Math.random() * colors.length)];
    }
    return availableColors[Math.floor(Math.random() * availableColors.length)];
}

// Mapa para armazenar cores das imagens na timeline
const imageTimelineColors = new Map();

// v1.40: State management for independent background modes
let backgroundModeStates = {
    'image': [],
    'video_with_captions': []
};
let previousBackgroundType = document.querySelector('input[name="backgroundType"]:checked')?.value || 'image';

let backgroundImages = [];
window.backgroundImages = backgroundImages;
window.backgroundModeStates = backgroundModeStates;

// v5.6: Ferramenta de diagnóstico global para ajudar o suporte
window.debugCompositor = () => {
    const checked = document.querySelector('input[name="backgroundType"]:checked');
    const selectedType = checked ? checked.value : 'N/A';

    console.log("--- COMPOSITOR DIAGNOSTICS (V3) ---");
    console.log("Aba Ativa (Radio):", selectedType);
    console.log("Imagens Ativas (backgroundImages):", backgroundImages.length);
    console.log("Imagens Persistidas (image):", backgroundModeStates['image']?.length || 0);
    console.log("Audio Duration Global:", typeof audioDuration !== 'undefined' ? audioDuration : 'undefined');

    // Check elements
    const idsToTest = ['imagesPreviewContainer', 'imagesList', 'imagesTimelineContainer', 'backgroundImagesOnlyContainer'];
    idsToTest.forEach(id => {
        const el = document.getElementById(id);
        console.log(`Elemento #${id}:`, el ? `Encontrado (display: ${el.style.display})` : "NÃO ENCONTRADO");
    });

    if (backgroundImages.length > 0) {
        console.log("Primeira Imagem detail:", backgroundImages[0]);
    }
    console.log("-----------------------------------");
    return "Diagnostics printed to console.";
};
let thumbOriginalHTML = null; // v1.41: Global store for preview text restoration

// Variável para controlar o carrossel
let currentCarouselIndex = 0;

// Filtro de cenas agora é sempre ativo baseado no range da aba.
// toggleScenesFilter removido.

// Gerar ou obter browser ID único
function getBrowserId() {
    let browserId = localStorage.getItem('video_browser_id');
    if (!browserId) {
        browserId = 'browser_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
        localStorage.setItem('video_browser_id', browserId);
    }
    return browserId;
}

// Mensagens motivacionais removidas

// Função para atualizar contagem total de vídeos
async function loadVideoCount() {
    try {
        const response = await fetch('/api/video/count', {
            method: 'GET',
            headers: {
                'Accept': 'application/json'
            },
            credentials: 'same-origin'
        });

        if (response.ok) {
            const data = await response.json();
            if (data.success) {
                updateVideoCountHeader(data.total_count);
            }
        }
    } catch (e) {
    }
}

// Efeitos de transição para mensagem motivacional
const transitionEffects = [
    { transform: 'translateY(0)', opacity: 1 },
    { transform: 'translateY(-5px)', opacity: 0.8 },
    { transform: 'scale(1.05)', opacity: 1 },
    { transform: 'rotate(2deg)', opacity: 1 },
    { transform: 'translateX(5px)', opacity: 1 },
    { transform: 'scale(0.95)', opacity: 0.9 }
];

function applyRandomTransition(element) {
    if (!element) return;

    const randomEffect = transitionEffects[Math.floor(Math.random() * transitionEffects.length)];
    const duration = 300 + Math.random() * 200; // 300-500ms
    const easing = ['ease', 'ease-in', 'ease-out', 'ease-in-out', 'cubic-bezier(0.4, 0, 0.2, 1)'][Math.floor(Math.random() * 5)];

    // Aplicar transição
    element.style.transition = `all ${duration}ms ${easing}`;
    element.style.transform = randomEffect.transform;
    element.style.opacity = randomEffect.opacity;

    // Voltar ao normal após a transição
    setTimeout(() => {
        element.style.transform = 'translateY(0) scale(1) rotate(0) translateX(0)';
        element.style.opacity = '1';
    }, duration);
}

function updateVideoCountHeader(totalCount) {
    const headerContainer = document.getElementById('videoCountHeader');
    const totalCountEl = document.getElementById('totalVideoCount');
    // Mensagem motivacional removida - não é mais usada
    // const messageEl = document.getElementById('motivationalMessage');
    const iconEl = document.getElementById('videoCountIcon');

    if (headerContainer && totalCountEl) {
        headerContainer.style.display = 'flex';

        // Formatar número com zeros à esquerda (5 dígitos)
        const formattedCount = String(totalCount).padStart(5, '0');
        const oldCount = parseInt(totalCountEl.textContent) || 0;
        totalCountEl.textContent = formattedCount;

        // Mensagem motivacional removida

        // Aumentar ícone quando contagem aumenta
        if (iconEl && totalCount > oldCount) {
            iconEl.style.transform = 'scale(2)';
            iconEl.style.transition = 'transform 0.3s ease';
            setTimeout(() => {
                iconEl.style.transform = 'scale(1)';
            }, 300);
        }
    }
}

// Função para gerar PNG da prévia usando a nova função base
async function generatePreviewPNG() {
    const dimensions = getVideoDimensions();
    const thumb = document.getElementById('thumb');
    const previewSizeInfo = document.getElementById('previewSizeInfo');

    // Salvar HTML original na primeira vez (apenas se não for o canvas universal)
    if (!thumbOriginalHTML && !thumb.querySelector('#universalPreviewCanvas')) {
        thumbOriginalHTML = thumb.innerHTML;
    }

    // v1.100: Abortar se o canvas universal estiver ativo
    if (thumb.querySelector('#universalPreviewCanvas')) {
        console.log('[generatePreviewPNG] Ignorando limpeza pois canvas universal está presente');
        return;
    }

    // Atualizar texto informativo
    previewSizeInfo.innerHTML = `<i class="fas fa-eye"></i> <i class="fas fa-ruler-combined"></i> Tamanho: ${dimensions.width}x${dimensions.height}`;

    // Obter dados reais do formulário
    const composersInputEl = document.getElementById('compositoresInput') || document.getElementById('compositores');
    const compostoresRaw = composersInputEl ? composersInputEl.value || '' : '';
    const composersText = compostoresRaw.replace(/,\s*/g, ' / ') || 'Digite os compositores acima';
    const countryCode = document.getElementById('countryCode-telefone')?.textContent || '+55';
    const telefoneInputEl = document.getElementById('telefone');
    const telefone = telefoneInputEl ? telefoneInputEl.value.trim() || '(99) 99999-9999' : '(99) 99999-9999';

    // Obter textos personalizáveis
    const hitTextInput = document.getElementById('hitTextInput');
    const phoneTextPrefixInput = document.getElementById('phoneTextPrefix');
    const musicNameInput = document.getElementById('musicNameInput');
    const hitText = hitTextInput ? hitTextInput.value.trim() || 'Esse é o seu hit!' : 'Esse é o seu hit!';
    const phonePrefix = phoneTextPrefixInput ? phoneTextPrefixInput.value.trim() || 'Chama no PV' : 'Chama no PV';
    const phoneText = `${phonePrefix} ${countryCode} ${telefone}`;
    const musicName = musicNameInput ? musicNameInput.value.trim() : '';

    // Obter opções de exibição de textos
    const showHitText = document.getElementById('showHitText')?.checked !== false;
    const showMusicName = document.getElementById('showMusicName')?.checked !== false;
    const showPhoneText = document.getElementById('showPhoneText')?.checked !== false;
    const showComposersText = document.getElementById('showComposersText')?.checked !== false;

    // Obter fonte selecionada
    const textFontFamilyEl = document.getElementById('textFontFamily');
    const selectedFontFamily = textFontFamilyEl ? textFontFamilyEl.value : 'Outfit';

    // Criar canvas
    const canvas = document.createElement('canvas');
    canvas.width = dimensions.width;
    canvas.height = dimensions.height;
    const ctx = canvas.getContext('2d');

    // Obter cor de fundo do formulário
    const backgroundColorInput = document.getElementById('backgroundColor');
    const backgroundColor = backgroundColorInput ? backgroundColorInput.value : '#0b1220';

    // Verificar se há imagem de fundo selecionada
    const selectedBackgroundType = document.querySelector('input[name="backgroundType"]:checked')?.value || 'color';
    const hasBackgroundImages = backgroundImages && backgroundImages.length > 0;

    // Renderizar usando a nova função base
    try {
        // v1.35: Support all background types in preview
        const isSlotMode = (selectedBackgroundType === 'image' || selectedBackgroundType === 'video_with_captions') && hasBackgroundImages;

        if (isSlotMode) {
            const currentSlot = backgroundImages[0];

            // Preencher com cor de fundo primeiro (fallback)
            ctx.fillStyle = backgroundColor;
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            if (currentSlot.file) {
                // Carregar e desenhar imagem do slot
                const bgImg = await fileToImage(currentSlot.file);
                const slotPosition = currentSlot.position || 'center-center';
                const pos = getImagePosition(bgImg, canvas, slotPosition);
                ctx.drawImage(bgImg, pos.drawX, pos.drawY, pos.drawWidth, pos.drawHeight);
            } else if (currentSlot.useSolidBg) {
                // Desenhar cor ou gradiente do slot
                if (currentSlot.bgColors && currentSlot.bgColors.length >= 2) {
                    const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
                    grad.addColorStop(0, currentSlot.bgColors[0]);
                    grad.addColorStop(1, currentSlot.bgColors[1]);
                    ctx.fillStyle = grad;
                } else {
                    ctx.fillStyle = currentSlot.bgColors?.[0] || backgroundColor;
                }
                ctx.fillRect(0, 0, canvas.width, canvas.height);
            }

            // Renderizar elementos sem preencher o fundo novamente
            await renderImagemFull(ctx, canvas, composersText, phoneText, dimensions.width, dimensions.height, {
                backgroundColor: null,
                logoOpacity: 0.7,
                showContactBg: false,
                showComposersBg: false, // v2.36 FIX: Remover fundo também na prévia
                hitText: hitText,
                showHitText: showHitText,
                showPhoneText: showPhoneText,
                showComposersText: showComposersText,
                musicName: musicName,
                showMusicName: showMusicName,
                fontFamily: selectedFontFamily,
                skipLogo: true
            });
        } else {
            // Sem imagem, usar cor de fundo (Single Color mode)
            await renderImagemFull(ctx, canvas, composersText, phoneText, dimensions.width, dimensions.height, {
                backgroundColor: backgroundColor,
                logoOpacity: 0.7,
                showContactBg: false,
                showComposersBg: false, // v2.36 FIX: Remover fundo também na prévia
                hitText: hitText,
                showHitText: showHitText,
                showPhoneText: showPhoneText,
                showComposersText: showComposersText,
                musicName: musicName,
                showMusicName: showMusicName,
                fontFamily: selectedFontFamily,
                skipLogo: true
            });
        }

        // Calcular tamanho proporcional para a prévia
        // Ocupar toda a largura da coluna com margem de 20px de cada lado
        const previewContainer = thumb.parentElement;
        const containerWidth = previewContainer ? previewContainer.clientWidth : 440;
        const maxPreviewWidth = containerWidth - 40; // 20px de margem de cada lado
        const aspectRatio = dimensions.width / dimensions.height;

        let previewWidth, previewHeight;

        // Sempre usar a largura máxima disponível e calcular altura proporcional
        previewWidth = maxPreviewWidth;
        previewHeight = previewWidth / aspectRatio;

        // Criar imagem PNG e substituir conteúdo do thumb
        const img = document.createElement('img');
        img.src = canvas.toDataURL('image/png');
        img.style.width = previewWidth + 'px';
        img.style.height = previewHeight + 'px';
        img.style.objectFit = 'contain';
        img.style.display = 'block';

        // Limpar conteúdo anterior e adicionar imagem
        // Limpar conteúdo anterior e adicionar imagem (apenas se não for canvas universal)
        if (thumb.querySelector('#universalPreviewCanvas')) return; thumb.innerHTML = '';
        thumb.style.width = previewWidth + 'px';
        thumb.style.height = previewHeight + 'px';
        thumb.appendChild(img);
    } catch (err) {
        console.error('Erro ao gerar prévia PNG:', err);
        throw err;
    }
}

// Função para atualizar a prévia estática (sempre usando PNG)
async function updatePreviewSize() {
    // v1.45: Sempre sincronizar textos (HTML e Canvas)
    if (typeof syncAllPreviewTexts === 'function') {
        syncAllPreviewTexts();
    }

    // v1.100: Abortar geração de PNG se o canvas universal estiver ativo
    const universalCanvas = document.getElementById('universalPreviewCanvas');
    if (universalCanvas) {
        console.log('[updatePreviewSize] Ignorando geração de PNG legado (Canvas Universal Ativo)');
        // v1.110: Forçar renderização no renderizador unificado
        if (window.previewRenderer) {
            window.previewRenderer.render();
        }
        return;
    }

    const isCaptionsMode = document.querySelector('input[name="backgroundType"][value="video_with_captions"]')?.checked;

    // v1.36: Use HTML-based preview for captions mode to allow slot interaction and keep text overlays visible
    if (isCaptionsMode) {
        if (typeof updateStaticPreview === 'function') {
            updateStaticPreview();
        }
        return;
    }

    try {
        await generatePreviewPNG();

    } catch (err) {
        console.error('Erro ao gerar prévia PNG:', err);
        const thumb = document.getElementById('thumb');
        const previewSizeInfo = document.getElementById('previewSizeInfo');
        const dimensions = getVideoDimensions();
        if (previewSizeInfo) {
            previewSizeInfo.innerHTML = `<i class="fas fa-eye"></i> <i class="fas fa-ruler-combined"></i> Tamanho: ${dimensions.width}x${dimensions.height}`;
        }
        if (thumb && thumbOriginalHTML && !thumb.querySelector('#universalPreviewCanvas')) {
            thumb.innerHTML = thumbOriginalHTML;
        }
    }
}

// Mostrar/ocultar campos personalizados e atualizar preview
socialFormatSelect.addEventListener('change', () => {
    customFormatContainer.style.display = socialFormatSelect.value === 'custom' ? 'block' : 'none';
    updatePreviewSize();
    // v11.8: Forçar atualização do renderizador unificado
    if (window.previewRenderer && typeof window.previewRenderer.updateSize === 'function') {
        window.previewRenderer.updateSize();
    }
});

// Atualizar preview quando dimensões personalizadas mudarem
customWidthInput.addEventListener('input', () => {
    if (socialFormatSelect.value === 'custom') {
        updatePreviewSize();
    }
});

customHeightInput.addEventListener('input', () => {
    if (socialFormatSelect.value === 'custom') {
        updatePreviewSize();
    }
});

// Atualizar preview inicial
updatePreviewSize();

// Elementos do player de áudio
const audioPlayerContainer = document.getElementById('audioPlayerContainer');
const audioPlayer = document.getElementById('audioPlayer');
const playPauseBtn = document.getElementById('playPauseBtn');
const audioSeekBar = document.getElementById('audioSeekBar');
const currentTimeEl = document.getElementById('currentTime');
const durationEl = document.getElementById('duration');

// Ícone padrão SVG (não precisa de upload)
const defaultIconSVG = `<svg width="42" height="36" viewBox="0 0 42 36" fill="none" xmlns="http://www.w3.org/2000/svg">
<path fill-rule="evenodd" clip-rule="evenodd" d="M18.9615 0.0365102C15.2915 0.42415 11.7282 2.19696 8.65714 5.16304C7.19798 6.57239 6.09116 8.03423 5.41393 9.44654C3.82777 12.7544 3.32053 15.2126 3.31983 19.594L3.31954 21.4704L3.05908 21.623C2.69497 21.8364 2.26335 22.3314 2.12528 22.6938C1.98925 23.0509 1.98995 23.0502 1.56963 23.1869C0.919367 23.3983 0.376589 23.9366 0.141173 24.6036L0.00135745 24.9998L0.0001334 28.832C-0.00103173 32.5351 0.00293009 32.6761 0.117579 33.0165C0.272426 33.4761 0.451041 33.7523 0.781939 34.0435C1.09198 34.3165 1.45224 34.4992 1.87035 34.5957C2.10157 34.6491 2.1815 34.6994 2.25222 34.8362C2.43072 35.1813 2.84329 35.5514 3.27568 35.7541L3.69821 35.9521L5.85371 35.9704C7.25694 35.9823 8.08249 35.9671 8.21928 35.9269C8.50154 35.8438 8.96235 35.4286 9.09407 35.1387C9.19555 34.9153 9.20097 34.5893 9.20219 28.64C9.20347 22.3861 9.2033 22.3762 9.08102 22.1444C8.90695 21.8144 8.70025 21.6128 8.36516 21.4457C8.07679 21.302 8.0575 21.3005 6.54761 21.3005C5.26252 21.3005 5.01627 21.287 4.98877 21.2153C4.93797 21.0829 5.05338 18.963 5.15381 18.1838C5.58287 14.8554 6.83621 11.8376 8.7225 9.5909C11.2323 6.60152 15.0686 4.58461 19.0348 4.16936C19.8878 4.08005 22.0194 4.12922 22.8355 4.25703C23.668 4.38741 24.8762 4.69647 25.7193 4.99468C27.3111 5.55779 29.431 6.81532 30.5546 7.86295C30.6186 7.92272 30.7544 8.03615 30.8563 8.11509C31.0451 8.26131 32.1563 9.48919 32.482 9.91137C33.4567 11.1751 34.1195 12.3809 34.7148 13.9735C35.4493 15.9387 35.8511 18.0171 35.9255 20.2373L35.9612 21.3005L34.6561 21.3011C33.4118 21.3016 33.3372 21.308 33.0592 21.4375C32.7414 21.5854 32.4211 21.91 32.295 22.2119C32.2287 22.3706 32.2151 23.4804 32.2162 28.6536C32.2174 34.5808 32.2229 34.9155 32.3239 35.1365C32.4584 35.4311 32.7591 35.7311 33.0596 35.8705C33.2728 35.9694 33.4711 35.9788 35.3938 35.9799C37.6686 35.9813 37.8396 35.9623 38.3746 35.6494C38.6306 35.4997 39.121 34.995 39.2191 34.7804C39.2586 34.694 39.3687 34.6364 39.5887 34.5872C40.4121 34.4029 41.0223 33.8431 41.3008 33.0165C41.4154 32.6764 41.4194 32.5333 41.4194 28.8478C41.4194 25.1316 41.4162 25.0217 41.2974 24.6598C41.0747 23.9814 40.48 23.3757 39.8465 23.182C39.4322 23.0554 39.4301 23.0535 39.2931 22.6938C39.088 22.1555 38.494 21.6094 37.907 21.4195L37.6859 21.348L37.7322 20.6106C37.7963 19.588 37.7766 17.3866 37.6963 16.5817C37.427 13.886 36.7856 11.5827 35.6979 9.40524C34.5029 7.01322 32.8246 5.01967 30.7002 3.46876C28.3762 1.77215 25.4547 0.555695 22.6608 0.121275C21.9558 0.0116938 19.6883 -0.0402722 18.9615 0.0365102ZM18.3731 21.149L18.175 21.3471V28.4078V35.4685L18.3731 35.6666C18.5421 35.8357 18.6112 35.8647 18.845 35.8647C19.0787 35.8647 19.1478 35.8357 19.3168 35.6666L19.5149 35.4685V28.4078V21.3471L19.3168 21.149C19.1478 20.98 19.0787 20.951 18.845 20.951C18.6112 20.951 18.5421 20.98 18.3731 21.149ZM13.9467 22.1245C13.8801 22.1569 13.7818 22.2574 13.7283 22.348C13.6391 22.499 13.631 23.0034 13.631 28.3787C13.631 33.7471 13.6392 34.2586 13.728 34.4088C13.7813 34.4992 13.8874 34.6016 13.9637 34.6363C14.2987 34.7889 14.7776 34.6521 14.9077 34.3668C14.9518 34.27 14.9709 32.458 14.9709 28.3704C14.9709 23.0098 14.9627 22.4988 14.8739 22.3485C14.8205 22.2582 14.7144 22.1558 14.6381 22.1211C14.4678 22.0435 14.1101 22.0453 13.9467 22.1245ZM15.9263 23.3628L15.7282 23.5609V28.4078V33.2548L15.9263 33.4529C16.0864 33.6129 16.1696 33.6509 16.3605 33.6509C16.6674 33.6509 16.8511 33.5635 16.9711 33.3602C17.0595 33.2106 17.0681 32.7706 17.0681 28.4078C17.0681 24.045 17.0595 23.605 16.9711 23.4554C16.8511 23.2522 16.6674 23.1647 16.3605 23.1647C16.1696 23.1647 16.0864 23.2027 15.9263 23.3628ZM20.8793 23.2314C20.8126 23.2638 20.7144 23.3643 20.6608 23.4549C20.572 23.6052 20.5635 24.0394 20.5635 28.4078C20.5635 32.7706 20.5722 33.2106 20.6605 33.3602C20.7806 33.5635 20.9643 33.6509 21.2712 33.6509C21.462 33.6509 21.5453 33.6129 21.7054 33.4529L21.9034 33.2548V28.4078V23.5609L21.7054 23.3628C21.5387 23.1961 21.4671 23.1654 21.2539 23.1687C21.1145 23.1708 20.9459 23.199 20.8793 23.2314ZM24.6314 23.2645C24.5457 23.3176 24.4474 23.423 24.4129 23.4987C24.3698 23.5933 24.3502 25.137 24.3502 28.4455V33.2548L24.5483 33.4529C24.7099 33.6145 24.7909 33.6509 24.9881 33.6509C25.2909 33.6509 25.5303 33.5303 25.6205 33.3321C25.6727 33.2177 25.6901 31.9747 25.6901 28.3701V23.5609L25.492 23.3628C25.3267 23.1974 25.2521 23.165 25.0406 23.1663C24.9011 23.1671 24.7171 23.2113 24.6314 23.2645ZM29.0341 25.5183L28.836 25.7164V28.4952V31.2741L29.0341 31.4721C29.2031 31.6412 29.2722 31.6702 29.5059 31.6702C29.7397 31.6702 29.8088 31.6412 29.9778 31.4721L30.1759 31.2741V28.4952V25.7164L29.9778 25.5183C29.8088 25.3492 29.7397 25.3202 29.5059 25.3202C29.2722 25.3202 29.2031 25.3492 29.0341 25.5183ZM11.5582 25.9112C11.4916 25.9436 11.3933 26.0441 11.3397 26.1347C11.2536 26.2806 11.2425 26.5466 11.2425 28.4663V30.6332L11.4405 30.8313C11.6006 30.9914 11.6839 31.0294 11.8747 31.0294C12.1816 31.0294 12.3653 30.9419 12.4854 30.7387C12.5711 30.5936 12.5824 30.3272 12.5824 28.4453C12.5824 27.0384 12.5609 26.269 12.5192 26.1773C12.3899 25.8938 11.8833 25.7534 11.5582 25.9112ZM22.7435 25.9112C22.6769 25.9436 22.5786 26.0441 22.525 26.1347C22.4389 26.2806 22.4277 26.5466 22.4277 28.4663V30.6332L22.6258 30.8313C22.7881 30.9936 22.868 31.0294 23.0683 31.0294C23.354 31.0294 23.615 30.8928 23.7044 30.6966C23.7917 30.5051 23.7917 26.3688 23.7044 26.1773C23.5752 25.8938 23.0686 25.7534 22.7435 25.9112ZM26.6869 25.9259C26.3991 26.0853 26.3935 26.1332 26.3912 28.428C26.3894 30.3284 26.4003 30.5933 26.4862 30.7387C26.6503 31.0165 27.067 31.1162 27.4103 30.9598C27.7209 30.8183 27.7291 30.7524 27.7291 28.4049V26.2407L27.531 26.0426C27.3654 25.8769 27.2915 25.8449 27.0795 25.8466C26.9401 25.8477 26.7635 25.8834 26.6869 25.9259Z" fill="white"/>
</svg>`;

const defaultLogoSVG = `<svg width="247" height="115" viewBox="0 0 247 115" fill="none" xmlns="http://www.w3.org/2000/svg">
<g filter="url(#filter0_d_4486_1323)">
<path d="M58.8286 1.50397C59.0856 1.08808 59.5777 0.57603 59.9218 0.366171C60.7223 -0.121889 61.9857 -0.12209 62.7858 0.365768C63.1298 0.575425 63.8519 1.27818 64.3905 1.92731C66.3795 4.32447 69.1905 6.86919 72.9835 9.70623C77.8345 13.3345 78.2199 13.6547 80.7507 16.1595C84.1012 19.4749 86.0536 22.5621 87.1775 26.3206C87.8954 28.721 88.0726 32.871 87.5723 35.5643C86.6955 40.2848 84.6683 44.7598 81.5099 48.9461C79.9468 51.0181 76.3632 54.6295 75.1077 55.3979C74.3902 55.8372 74.3176 55.8451 73.8477 55.5373C73.0365 55.0056 73.0635 54.9442 75.6369 51.4753C79.5625 46.1835 81.6083 41.3317 81.9431 36.5199C82.3965 30.0053 77.9806 22.6137 71.307 18.7159C69.8414 17.8601 66.0045 16.3121 65.3485 16.3121C64.9967 16.3121 64.985 17.3987 65.0429 44.888C65.1122 77.8894 65.0907 78.5266 63.7503 82.7373C60.8366 91.8899 51.9649 98.6703 42.3035 99.1282C40.3827 99.1282 38.159 98.2594 36.9061 96.5054L35.8837 94.9775C34.7858 93.4357 33.9619 89.5155 33.9889 85.9629C34.0337 80.1084 35.8851 75.3642 39.582 71.6325C41.1223 70.0776 41.6856 69.6591 43.3114 68.8618C45.7584 67.6617 47.1619 67.3146 49.5528 67.3184C52.682 67.3233 55.6702 68.2758 57.3678 69.8093C57.8131 70.2117 58.2119 70.5409 58.2538 70.5409C58.2959 70.5409 58.3373 67.1162 58.3457 62.9307C58.3597 56.1059 58.334 55.4659 58.0976 56.7299C57.7285 58.7017 56.8392 60.3937 55.5129 61.6482C51.3331 65.6014 44.5898 64.8186 41.4884 60.0203C39.8888 57.5451 39.6106 53.9618 40.8183 51.386C42.5547 47.6829 46.5482 45.5283 50.5184 46.1526C54.3993 46.7631 57.418 49.666 58.1141 53.4572C58.2933 54.4329 58.347 48.8232 58.3532 28.4879L58.3611 2.26035L58.8286 1.50397Z" fill="white"/>
<path fill-rule="evenodd" clip-rule="evenodd" d="M26.6969 24.6688C22.4961 25.7721 18.9394 29.2391 17.6429 33.4944C17.1258 35.1918 17.0702 38.3828 17.5262 40.1843C18.543 44.2014 21.7595 47.6955 25.7279 49.0939C27.6783 49.7811 30.8369 49.9511 32.7472 49.4713C35.1088 48.8784 36.9089 47.843 38.7107 46.0414C41.1978 43.5541 42.4142 40.6677 42.4142 37.2531C42.4142 31.431 38.2708 26.0848 32.652 24.6565C31.1554 24.2761 28.1688 24.2823 26.6969 24.6688Z" fill="white"/>
<path d="M36.446 95.3995C36.446 95.3995 37.6971 96.5741 38.8787 97.224C40.0603 97.8739 43.2264 99.1022 43.2264 99.1022C43.2264 99.1022 34.3726 99.2219 32.1387 98.9594C25.9351 98.2299 20.0532 96.142 16.2412 93.3162C14.5634 92.0722 12.1499 89.5738 11.1167 88.0113C10.011 86.3386 8.84433 83.7816 8.23914 81.7034C7.58618 79.4615 7.34084 74.8147 7.73355 72.1283C8.4363 67.3219 10.518 62.9013 13.6937 59.4712C17.1557 55.732 21.4234 53.6564 26.0909 53.4421C28.7636 53.3193 30.4054 53.6175 32.4609 54.5985C35.4499 56.0249 38.1777 59.6389 38.5196 62.6253C38.6752 63.9861 38.1735 64.4671 36.5982 64.4671C35.0929 64.4671 32.6534 65.094 31.0092 65.9034C27.21 67.7738 24.4769 72.1787 23.8577 77.4294C23.4418 80.9565 24.3151 85.2966 26.0357 88.2518C27.0195 89.9415 29.6634 92.5887 31.3324 93.5547C32.6165 94.2982 34.899 95.1215 36.446 95.3995Z" fill="white"/>
<path d="M95.2383 67.2345C95.2383 53.4207 95.2677 52.0524 95.5719 51.7164C95.8862 51.369 96.4587 51.3477 105.428 51.3477C114.199 51.3477 114.983 51.3755 115.377 51.7004C115.763 52.0194 115.808 52.2833 115.848 54.4439C115.91 57.8569 116.51 57.5971 108.572 57.5969L102.193 57.5965L102.253 60.8224L102.313 64.0481H108.018C113.329 64.0481 113.746 64.0741 114.063 64.4241C114.349 64.7408 114.394 65.1768 114.346 67.1905C114.291 69.5113 114.274 69.5883 113.785 69.8385C113.41 70.0304 111.862 70.0931 107.737 70.0838C104.688 70.0768 102.216 70.1221 102.244 70.1844C102.271 70.2465 102.294 71.7036 102.294 73.4222V76.5469H108.824C116.96 76.5469 116.308 76.2586 116.298 79.8525C116.293 81.6194 116.214 82.4639 116.036 82.6419C115.839 82.8393 113.558 82.9098 105.987 82.9532C97.4141 83.0022 96.1332 82.9703 95.7155 82.6966L95.2383 82.3839V67.2345Z" fill="white"/>
<path d="M119.282 67.9213C119.201 61.0595 119.227 60.1478 119.517 59.7064C119.837 59.2169 119.883 59.2098 122.71 59.2129C124.288 59.2147 125.714 59.302 125.881 59.4068C126.137 59.5689 126.198 60.7055 126.284 66.9131C126.382 74.0705 126.395 74.2494 126.856 75.1847C127.436 76.3635 128.163 76.9005 129.582 77.1981C131.193 77.5359 132.737 77.1497 133.724 76.1621C135.029 74.8576 135.154 74.0119 135.154 66.4912C135.154 62.395 135.231 59.8455 135.363 59.5997C135.555 59.2411 135.812 59.2098 138.581 59.2098C141.35 59.2098 141.607 59.2411 141.799 59.5997C141.936 59.8551 142.008 63.8517 142.008 71.1801V82.3704L141.56 82.6841C141.213 82.927 140.55 82.9979 138.628 82.9979C136.259 82.9979 136.121 82.975 135.649 82.503C135.34 82.1944 135.154 81.7775 135.154 81.3943C135.154 80.6447 135.078 80.6365 134.402 81.3124C134.109 81.6049 133.274 82.1266 132.547 82.4716C131.276 83.0733 131.117 83.0987 128.602 83.0987C126.319 83.0987 125.816 83.036 124.696 82.6111C123.075 81.9962 121.267 80.3728 120.534 78.8747C119.421 76.6003 119.379 76.2264 119.282 67.9213Z" fill="white"/>
<path d="M172.551 52.3968C172.631 51.97 172.837 51.6636 173.119 51.5499C173.362 51.4519 174.708 51.3658 176.109 51.3587C178.297 51.3479 178.722 51.3987 179.116 51.7176L179.575 52.0891L179.647 62.1436C179.692 68.5033 179.799 72.4965 179.937 73.01C180.661 75.698 182.4 76.9826 185.355 77.0104C188.145 77.0368 190.056 75.948 191.07 73.753C191.491 72.8422 191.506 72.5217 191.604 62.3932C191.683 54.2292 191.762 51.9137 191.966 51.7087C192.148 51.5265 193.07 51.4271 195 51.3819C197.521 51.3229 197.818 51.3533 198.267 51.717L198.761 52.1169L198.747 62.2648C198.731 73.649 198.681 74.1699 197.321 76.9485C194.978 81.7352 188.986 84.246 182.634 83.1024C177.787 82.2299 174.24 79.1191 172.916 74.5812C172.624 73.5797 172.567 72.0254 172.501 63.2431C172.46 57.6455 172.482 52.7647 172.551 52.3968Z" fill="white"/>
<path d="M210.191 61.1385C210.936 60.2345 212.156 59.5118 213.583 59.1282C216.502 58.3438 220.036 59.1588 221.986 61.0663L222.834 61.8961L223.73 61.0705C225.569 59.3749 227.632 58.7097 230.598 58.8546C233.912 59.0167 236.024 60.0803 237.322 62.2404C238.641 64.4346 238.65 64.5109 238.729 73.6355C238.817 83.7713 239.125 82.8619 235.568 82.9669C232.845 83.0473 232.248 82.9598 231.996 82.4438C231.9 82.2486 231.777 78.6419 231.721 74.4286C231.627 67.2309 231.596 66.7267 231.217 66.0852C230.656 65.1339 229.66 64.6513 228.26 64.6513C226.383 64.6513 225.442 65.1946 224.596 66.768C224.18 67.5407 224.157 67.8844 224.061 74.9995C223.965 82.0543 223.94 82.4389 223.569 82.7105C223.284 82.9185 222.544 82.9955 220.847 82.9935C218.233 82.9905 217.709 82.9016 217.475 82.422C217.386 82.2389 217.266 78.7326 217.209 74.6302C217.113 67.6911 217.078 67.1151 216.703 66.3674C216.09 65.1454 215.201 64.6513 213.616 64.6513C211.869 64.6513 210.787 65.2585 210.12 66.614C209.656 67.5564 209.645 67.7139 209.546 75.0674C209.491 79.1884 209.37 82.6357 209.278 82.728C209.186 82.8201 207.888 82.9254 206.394 82.9619C204.163 83.0161 203.589 82.9703 203.185 82.705L202.692 82.3823V71.1851C202.692 63.8523 202.764 59.8535 202.9 59.5981C203.091 59.2423 203.346 59.2082 205.816 59.2082C208.933 59.2082 209.219 59.3461 209.463 60.9667L209.596 61.8596L210.191 61.1385Z" fill="white"/>
<path d="M154.909 64.1475C154.909 61.4931 154.946 61.1873 155.312 60.8212C155.648 60.4851 155.984 60.418 157.328 60.418C159.717 60.418 159.747 60.4655 159.747 64.1475V67.0706H162.377C164.931 67.0706 165.022 67.0855 165.524 67.5875C165.998 68.0614 166.034 68.2189 165.963 69.4877C165.841 71.6328 165.723 71.7072 162.438 71.7072H159.747V74.5919C159.747 76.6318 159.671 77.5807 159.487 77.8327C159.189 78.2407 157.367 78.4877 156.231 78.2744C154.976 78.0391 154.909 77.8543 154.909 74.616V71.7072L152.339 71.7042C150.925 71.7024 149.669 71.6345 149.547 71.553C149.085 71.2448 148.861 70.4811 148.861 69.2151C148.861 68.0413 148.916 67.863 149.393 67.4885C149.865 67.1169 150.2 67.0706 152.416 67.0706H154.909V64.1475Z" fill="white"/>
</g>
<defs>
<filter id="filter0_d_4486_1323" x="9.53674e-07" y="0" width="246.32" height="114.219" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
<feFlood flood-opacity="0" result="BackgroundImageFix"/>
<feColorMatrix in="SourceAlpha" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0" result="hardAlpha"/>
<feOffset dy="7.54492"/>
<feGaussianBlur stdDeviation="3.77246"/>
<feComposite in2="hardAlpha" operator="out"/>
<feColorMatrix type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.25 0"/>
<feBlend mode="normal" in2="BackgroundImageFix" result="effect1_dropShadow_4486_1323"/>
<feBlend mode="normal" in="SourceGraphic" in2="effect1_dropShadow_4486_1323" result="shape"/>
</filter>
</defs>
</svg>`;

// Função para converter SVG em imagem
function svgToImage(svgString, width, height) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(svgBlob);
        img.onload = () => {
            URL.revokeObjectURL(url);
            resolve(img);
        };
        img.onerror = reject;
        img.src = url;
    });
}

// Função para carregar logo da compositor.top branca
async function loadCompositorLogo(width, height) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        // Tentar logo-branca-1000.svg primeiro (como na prévia HTML)
        img.onload = () => resolve(img);
        img.onerror = () => {
            // Fallback para logo-250.png
            const fallbackImg = new Image();
            fallbackImg.crossOrigin = 'anonymous';
            fallbackImg.onload = () => resolve(fallbackImg);
            fallbackImg.onerror = () => {
                // Último fallback para logo.png
                const lastFallbackImg = new Image();
                lastFallbackImg.crossOrigin = 'anonymous';
                lastFallbackImg.onload = () => resolve(lastFallbackImg);
                lastFallbackImg.onerror = reject;
                lastFallbackImg.src = "/images/logo.png";
            };
            fallbackImg.src = "/images/logo-250.png";
        };
        img.src = "/images/logo-branca-1000.svg";
    });
}

function parseTimeInput(value, fallback = 0) {
    if (value === null || value === undefined) return fallback;
    if (typeof value === 'number' && !isNaN(value)) return value;
    const str = value.toString().trim().toLowerCase();
    if (!str) return fallback;

    if (/^\d+:\d+(:\d+)?$/.test(str)) {
        const parts = str.split(':').map(p => parseFloat(p || '0'));
        let seconds = 0;
        let multiplier = 1;
        for (let i = parts.length - 1; i >= 0; i--) {
            const num = isNaN(parts[i]) ? 0 : parts[i];
            seconds += num * multiplier;
            multiplier *= 60;
        }
        return seconds;
    }

    const timeRegex = /(\d+(?:\.\d+)?)(h|m|s)/g;
    let match;
    let total = 0;
    let found = false;
    while ((match = timeRegex.exec(str)) !== null) {
        found = true;
        const valueNum = parseFloat(match[1]);
        if (isNaN(valueNum)) continue;
        if (match[2] === 'h') total += valueNum * 3600;
        else if (match[2] === 'm') total += valueNum * 60;
        else total += valueNum;
    }
    if (found) return total;

    const numeric = parseFloat(str.replace(/[^\d.]/g, ''));
    return isNaN(numeric) ? fallback : numeric;
}


// Logo já está no HTML com os estilos iniciais
// Apenas garantir que a imagem existe e está configurada corretamente
const logoPreviewEl = document.getElementById('logoPreview');
if (logoPreviewEl) {
    // Aplicar estilos iniciais se ainda não estiverem aplicados
    if (!logoPreviewEl.style.width || logoPreviewEl.style.width === '') {
        logoPreviewEl.style.width = '50%';
        logoPreviewEl.style.height = '100%';
        logoPreviewEl.style.objectFit = 'contain';
        logoPreviewEl.style.opacity = '0.7';
        logoPreviewEl.style.paddingLeft = '20px';
        logoPreviewEl.style.position = 'absolute';
    }
}

// Carregar compositores no preview inicial
const barTextPreviewInit = document.getElementById('barTextPreview');
if (barTextPreviewInit && compInput) {
    const compostoresRaw = compInput.value || '';
    const composersMeta = compostoresRaw.replace(/,\s*/g, ' \/ ');
    barTextPreviewInit.textContent = composersMeta || 'Digite os compositores acima';
}

// Função para converter string de tempo (ex: "1:30" ou "90s") em segundos
function parseTimeToSeconds(timeStr) {
    if (!timeStr || typeof timeStr !== 'string') return 0;

    // Formato MM:SS ou M:SS
    const timeMatch = timeStr.match(/^(\d+):(\d+)$/);
    if (timeMatch) {
        const minutes = parseInt(timeMatch[1]) || 0;
        const seconds = parseInt(timeMatch[2]) || 0;
        return minutes * 60 + seconds;
    }

    // Formato com sufixo (ex: "90s", "2m", "1h")
    const suffixMatch = timeStr.match(/^(\d+(?:\.\d+)?)([hms])$/i);
    if (suffixMatch) {
        const value = parseFloat(suffixMatch[1]) || 0;
        const unit = suffixMatch[2].toLowerCase();
        if (unit === 'h') return value * 3600;
        if (unit === 'm') return value * 60;
        if (unit === 's') return value;
    }

    // Tentar parsear como número direto
    const numeric = parseFloat(timeStr);
    if (!isNaN(numeric)) return numeric;

    return 0;
}

// v2.61: Map to track resize observers to prevent duplicates and loops
const rangeResizeObservers = new WeakMap();

// Função para atualizar slider range duplo (baseado no exemplo fornecido)
const rangeFill = document.getElementById('rangeFill');

// Elementos mobile
const rangeStartMobile = document.getElementById('rangeStartMobile');
const rangeEndMobile = document.getElementById('rangeEndMobile');
const rangeDurationMobile = document.getElementById('rangeDurationMobile');
const rangeStartDecrease = document.getElementById('rangeStartDecrease');
const rangeStartIncrease = document.getElementById('rangeStartIncrease');
const rangeEndDecrease = document.getElementById('rangeEndDecrease');
const rangeEndIncrease = document.getElementById('rangeEndIncrease');

// v2.51: Render markers for each scene/slot on the range slider
function renderRangeMarkers(container) {
    if (!container) return;

    // v2.54: Recalcular tempos antes de renderizar marcadores para snapping preciso
    if (typeof recalculateTimes === 'function') recalculateTimes();

    const type = (container.id === 'backgroundImagesOnlyContainer' || container.querySelector('#backgroundImagesOnlyContainer')) ? 'image' :
        ((container.id === 'backgroundCaptionsContainer' || container.id === 'rangeCaptionsContainer' || container.closest('#backgroundCaptionsContainer')) ? 'video_with_captions' : 'color');

    if (type !== 'video_with_captions') {
        // v3.05: Limpar marcadores se não estiver no modo legendas
        const mk = container.querySelector('.range-markers-container');
        if (mk) mk.innerHTML = '';
        return;
    }

    const rangeWrap = container.querySelector('.range-wrap-compact');
    if (!rangeWrap) return;

    let markersContainer = rangeWrap.querySelector('.range-markers-container');
    if (!markersContainer) {
        markersContainer = document.createElement('div');
        markersContainer.className = 'range-markers-container';
        rangeWrap.appendChild(markersContainer);
    }
    markersContainer.innerHTML = '';

    if (typeof backgroundImages === 'undefined' || backgroundImages.length === 0 || !audioDuration) return;

    const currentRange = typeof getActiveRange === 'function' ? getActiveRange() : { start: 0, end: audioDuration };

    backgroundImages.forEach((img, i) => {
        const marker = document.createElement('div');
        marker.className = 'range-marker';
        marker.dataset.number = i + 1;
        const s = parseFloat(img.startTime || 0);
        const d = parseFloat(img.duration || 0);
        marker.dataset.start = s;
        marker.dataset.end = s + d;

        // v2.96: Posicionamento fixo para Captions (relativo ao arquivo) vs Compensado para Imagem
        // No modo imagem, o img.startTime é 0-relative ao trecho, então somamos currentRange.start
        const absoluteStartTime = (type === 'image') ? (currentRange.start + s) : s;
        const posPercent = (absoluteStartTime / audioDuration) * 100;

        marker.style.left = posPercent + '%';
        // v2.52: Tooltip with scene info
        const startTimeStr = typeof formatTime === 'function' ? formatTime(absoluteStartTime) : absoluteStartTime.toFixed(2);
        const durationStr = typeof formatTime === 'function' ? formatTime(d) : d.toFixed(2);
        marker.title = `Cena ${i + 1} | Início: ${startTimeStr} | Duração: ${durationStr}s`;

        markersContainer.appendChild(marker);
    });

    // v2.55: Trigger immediate state update for correct disabled status
    // v2.58: Pass skipRender=true to break infinite recursion (renderImagesList -> renderRangeMarkers -> updateRangeSlider -> renderImagesList)
    updateRangeSlider(container, true);
}

function updateRangeSlider(container, skipRender = false) {
    if (!audioDuration || audioDuration <= 0) return;

    let selectedType;

    if (container) {
        if (container.id === 'backgroundImagesOnlyContainer' || container.closest('#backgroundImagesOnlyContainer')) selectedType = 'image';
        else if (container.id === 'backgroundCaptionsContainer' || container.id === 'rangeCaptionsContainer' || container.closest('#backgroundCaptionsContainer')) selectedType = 'video_with_captions';
        else if (container.id === 'backgroundTemplatesContainer' || container.closest('#backgroundTemplatesContainer')) selectedType = 'templates';
        else selectedType = 'color';
    } else {
        selectedType = document.querySelector('input[name="backgroundType"]:checked')?.value || 'color';
        const containerId = selectedType === 'color' ? 'backgroundColorContainer' : (selectedType === 'image' ? 'backgroundImagesOnlyContainer' : (selectedType === 'templates' ? 'backgroundTemplatesContainer' : 'backgroundCaptionsContainer'));
        container = document.getElementById(containerId);
        // Se não encontrar pelo ID base, tenta pelo container de range renameado
        if (selectedType === 'video_with_captions' && !container) {
            container = document.getElementById('rangeCaptionsContainer');
        }
        if (selectedType === 'templates' && !container) {
            container = document.getElementById('rangeTemplatesContainer');
        }
    }

    if (!container) return;

    const rStart = container.querySelector('.rs-start');
    const rEnd = container.querySelector('.rs-end');
    const displayStart = container.querySelector('.rs-display-start');
    const displayEnd = container.querySelector('.rs-display-end');
    const displayDur = container.querySelector('.rs-display-duration');
    const rangeWrap = container.querySelector('.range-wrap-compact');

    // v2.61: Auto-resize observer to recalculate fill width when container changes
    if (rangeWrap && !rangeResizeObservers.has(rangeWrap)) {
        const ro = new ResizeObserver(() => {
            requestAnimationFrame(() => updateRangeSlider(container, true)); // skipRender=true to avoid loop
        });
        ro.observe(rangeWrap);
        rangeResizeObservers.set(rangeWrap, ro);
    }

    // v2.61: Auto-resize observer to recalculate fill width when container changes
    if (rangeWrap && !rangeResizeObservers.has(rangeWrap)) {
        const ro = new ResizeObserver(() => {
            requestAnimationFrame(() => updateRangeSlider(container, true)); // skipRender=true to avoid loop
        });
        ro.observe(rangeWrap);
        rangeResizeObservers.set(rangeWrap, ro);
    }

    // v2.57: Null guards for all mandatory UI elements
    if (!rStart || !rEnd || !rangeWrap) {
        console.warn('updateRangeSlider: Required UI elements missing in container', container.id);
        return;
    }

    // Garantir que o elemento de preenchimento existe
    let rangeFill = rangeWrap.querySelector('.range-fill-highlight');
    if (!rangeFill) {
        rangeFill = document.createElement('div');
        rangeFill.className = 'range-fill-highlight';
        rangeWrap.appendChild(rangeFill);
    }

    let startVal = parseFloat(rStart.value) || 0;
    let endVal = parseFloat(rEnd.value) || audioDuration;

    // v2.50/v2.95: Snap to "Cenas" boundaries ONLY in Captions Mode.
    // In Image Mode, snapping is disabled to avoid recalculation loops.
    if (selectedType === 'video_with_captions' && typeof backgroundImages !== 'undefined' && backgroundImages.length > 0) {
        // Collect all valid slot start/end points
        const snapPoints = [0];
        backgroundImages.forEach(img => {
            const s = parseFloat(img.startTime || 0);
            const d = parseFloat(img.duration || 0);
            snapPoints.push(s);
            snapPoints.push(s + d);
        });
        if (audioDuration) snapPoints.push(audioDuration);

        // De-duplicate and sort
        const sortedPoints = [...new Set(snapPoints)].map(p => parseFloat(p.toFixed(2))).sort((a, b) => a - b);

        const findNearest = (val) => {
            return sortedPoints.reduce((prev, curr) => {
                return (Math.abs(curr - val) < Math.abs(prev - val) ? curr : prev);
            });
        };

        if (rStart.dataset.last === 'true') {
            startVal = findNearest(startVal);
            rStart.value = startVal;
        } else if (rEnd.dataset.last === 'true') {
            endVal = findNearest(endVal);
            rEnd.value = endVal;
        }
    }

    // Impedir cruzamento
    if (startVal >= endVal) {
        if (rStart.dataset.last === 'true') {
            startVal = Math.max(0, endVal - 0.1);
            rStart.value = startVal;
        } else {
            endVal = Math.min(audioDuration, startVal + 0.1);
            rEnd.value = endVal;
        }
    }

    // Atualizar display local
    if (displayStart) displayStart.textContent = formatTime(startVal);
    if (displayEnd) displayEnd.textContent = formatTime(endVal);
    if (displayDur) displayDur.textContent = formatTime(endVal - startVal);

    // Atualizar visual do preenchimento (marrom)
    const wrapWidth = rangeWrap.clientWidth;
    const usableWidth = wrapWidth - 18; // Desconto dos 9px de padding (raio da bolinha de 18px)
    const leftPos = (startVal / audioDuration) * usableWidth + 9;
    const widthPos = ((endVal - startVal) / audioDuration) * usableWidth;
    rangeFill.style.left = leftPos + 'px';
    rangeFill.style.width = widthPos + 'px';

    // Atualizar estado global do modo
    modeRanges[selectedType] = { start: startVal, end: endVal };

    // v1.60: Sincronizar inputs antigos para compatibilidade
    if (inicioInput) inicioInput.value = secondsToTimeFormat(startVal);
    if (fimInput) fimInput.value = secondsToTimeFormat(endVal);

    // Reset flags
    rStart.dataset.last = 'false';
    rEnd.dataset.last = 'false';

    // v2.51: Update markers disabled state
    const markersContainer = rangeWrap.querySelector('.range-markers-container');
    if (markersContainer) {
        markersContainer.querySelectorAll('.range-marker').forEach(m => {
            const s = parseFloat(m.dataset.start);
            const e = parseFloat(m.dataset.end);
            // Selection logic: Start-Time Containment (Strict)
            // Scene must START within the selected range [start, end)
            const sFloor = Math.floor(s);
            const rangeStartFloor = Math.floor(startVal);
            const rangeEndFloor = Math.floor(endVal);

            // v2.65/v2.95: Selection logic (Captions Mode Only)
            // In Image Mode, all scenes are always enabled as they are equally distributed.
            if (selectedType === 'image') {
                m.classList.remove('disabled');
            } else {
                const isSelected = sFloor >= rangeStartFloor && sFloor < rangeEndFloor;
                if (isSelected) m.classList.remove('disabled');
                else m.classList.add('disabled');
            }
        });
    }

    // v1.60: Re-renderizar lista para aplicar filtros
    // v2.58: Respect skipRender to break infinite loop
    if (!skipRender && (selectedType === 'image' || selectedType === 'video_with_captions')) {
        renderImagesList();
    }
}

// v1.60: Inicializar listeners para todos os ranges de abas
function initTabRanges() {
    document.querySelectorAll('.tab-range-container').forEach(container => {
        const rsStart = container.querySelector('.rs-start');
        const rsEnd = container.querySelector('.rs-end');

        if (rsStart) {
            rsStart.addEventListener('input', () => {
                rsStart.dataset.last = 'true';
                updateRangeSlider(container);

                // Sincronizar player de áudio com a posição do início do range durante o arraste
                if (audioPlayer && audioPlayer.src) {
                    const val = parseFloat(rsStart.value) || 0;
                    audioPlayer.currentTime = val;
                    if (audioSeekBar) audioSeekBar.value = val;
                }
            });
            rsStart.addEventListener('mouseup', () => {
                if (typeof checkAudioTrimChange === 'function') checkAudioTrimChange();
                // Tocar automaticamente o trecho ao soltar
                if (audioPlayer && audioPlayer.src) {
                    audioPlayer.play().catch(() => { });
                    if (playPauseBtn) playPauseBtn.textContent = '⏸ Pause';
                }
            });
        }
        if (rsEnd) {
            rsEnd.addEventListener('input', () => {
                rsEnd.dataset.last = 'true';
                updateRangeSlider(container);
            });
            rsEnd.addEventListener('mouseup', () => {
                if (typeof checkAudioTrimChange === 'function') checkAudioTrimChange();
                // Sincronizar player com o fim (opcional, mas bom feedback)
                if (audioPlayer && audioPlayer.src) {
                    const val = parseFloat(rsEnd.value) || 0;
                    audioPlayer.currentTime = Math.max(0, val - 1); // 1s antes do fim
                    if (audioSeekBar) audioSeekBar.value = audioPlayer.currentTime;
                    audioPlayer.play().catch(() => { });
                    if (playPauseBtn) playPauseBtn.textContent = '⏸ Pause';
                }
            });
        }
    });
}

// v1.60: Atualizar dados de legenda a partir do Slot
window.updateCaptionDataBySlot = (slotIndex, field, value) => {
    const img = backgroundImages[slotIndex];
    if (!img) return;

    if (field === 'start_time' || field === 'end_time') {
        const val = parseFloat(value);
        if (isNaN(val)) return;

        if (field === 'start_time') {
            // Se mudar o start, o end deve ser preservado? 
            // O usuário modificou o 'FIM' ou 'INÍCIO'. 
            // Na nossa estrutura duration = end - start.
            const currentEnd = img.startTime + img.duration;
            img.startTime = val;
            img.duration = Math.max(0.1, currentEnd - val);
        } else {
            // Mudou o 'FIM'
            img.duration = Math.max(0.1, val - img.startTime);
        }
    } else {
        if (value === '') value = INSTRUMENTAL_PLACEHOLDER;
        img.caption = value;
    }

    // Sync com currentCaptions se necessário? 
    // Sim, applyCaptionsToImages recria backgroundImages a partir de currentCaptions.
    // Então devemos atualizar currentCaptions também para persistência.
    if (currentCaptions[slotIndex]) {
        if (field === 'start_time') currentCaptions[slotIndex].start_time = img.startTime;
        else if (field === 'end_time') currentCaptions[slotIndex].end_time = img.startTime + img.duration;
        else currentCaptions[slotIndex].text = img.caption;
    }

    // v1.37: Sync preview after update
    if (typeof updateStaticPreview === 'function') {
        setTimeout(updateStaticPreview, 50);
    }
};


if (rangeStartMobile) {
    rangeStartMobile.addEventListener('blur', () => {
        const val = timeFormatToSeconds(rangeStartMobile.value);
        const type = document.querySelector('input[name="backgroundType"]:checked')?.value || 'color';
        const containerId = type === 'color' ? 'backgroundColorContainer' : (type === 'image' ? 'backgroundImagesOnlyContainer' : (type === 'templates' ? 'backgroundTemplatesContainer' : 'backgroundCaptionsContainer'));
        const container = document.getElementById(containerId);
        const rsStart = container?.querySelector('.rs-start');
        if (rsStart && !isNaN(val)) {
            rsStart.value = val;
            rsStart.dataset.last = 'true';
            updateRangeSlider();
        }
    });
    rangeStartMobile.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') e.target.blur();
    });
}

if (rangeEndMobile) {
    rangeEndMobile.addEventListener('blur', () => {
        const val = timeFormatToSeconds(rangeEndMobile.value);
        const containerId = document.querySelector('input[name="backgroundType"]:checked')?.value === 'color' ? 'backgroundColorContainer' : (document.querySelector('input[name="backgroundType"]:checked')?.value === 'image' ? 'backgroundImagesOnlyContainer' : 'backgroundCaptionsContainer');
        const container = document.getElementById(containerId);
        const rsEnd = container?.querySelector('.rs-end');
        if (rsEnd && !isNaN(val)) {
            rsEnd.value = val;
            rsEnd.dataset.last = 'true';
            updateRangeSlider();
        }
    });
    rangeEndMobile.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') e.target.blur();
    });
}

// Botões de incremento/decremento mobile vinculados à aba ativa
if (rangeStartDecrease) {
    rangeStartDecrease.addEventListener('click', () => {
        const type = document.querySelector('input[name="backgroundType"]:checked')?.value || 'color';
        const cont = document.getElementById(type === 'color' ? 'backgroundColorContainer' : (type === 'image' ? 'backgroundImagesOnlyContainer' : 'backgroundCaptionsContainer'));
        const rsStart = cont?.querySelector('.rs-start');
        if (rsStart) {
            const currentVal = parseFloat(rsStart.value) || 0;
            let targetVal = Math.max(0, currentVal - 0.5);

            if ((type === 'video_with_captions' || type === 'image') && typeof backgroundImages !== 'undefined' && backgroundImages.length > 0) {
                const snapPoints = [0, audioDuration].concat(backgroundImages.flatMap(img => {
                    const s = parseFloat(img.startTime || 0);
                    const d = parseFloat(img.duration || 0);
                    return [s, s + d];
                }));
                const sortedPoints = [...new Set(snapPoints.map(p => parseFloat(p.toFixed(2))))].sort((a, b) => a - b);
                const prevPoint = [...sortedPoints].reverse().find(p => p < currentVal - 0.05);
                if (prevPoint !== undefined) targetVal = prevPoint;
            }

            rsStart.value = targetVal;
            rsStart.dataset.last = 'true';
            updateRangeSlider();
            setTimeout(() => checkAudioTrimChange(), 100);
        }
    });
}
if (rangeStartIncrease) {
    rangeStartIncrease.addEventListener('click', () => {
        const type = document.querySelector('input[name="backgroundType"]:checked')?.value || 'color';
        const cont = document.getElementById(type === 'color' ? 'backgroundColorContainer' : (type === 'image' ? 'backgroundImagesOnlyContainer' : 'backgroundCaptionsContainer'));
        const rsStart = cont?.querySelector('.rs-start');
        const rsEnd = cont?.querySelector('.rs-end');
        if (rsStart && rsEnd) {
            const endVal = parseFloat(rsEnd.value) || audioDuration;
            const currentVal = parseFloat(rsStart.value) || 0;
            let targetVal = Math.min(endVal - 0.1, currentVal + 0.5);

            if ((type === 'video_with_captions' || type === 'image') && typeof backgroundImages !== 'undefined' && backgroundImages.length > 0) {
                const snapPoints = [0, audioDuration].concat(backgroundImages.flatMap(img => {
                    const s = parseFloat(img.startTime || 0);
                    const d = parseFloat(img.duration || 0);
                    return [s, s + d];
                }));
                const sortedPoints = [...new Set(snapPoints.map(p => parseFloat(p.toFixed(2))))].sort((a, b) => a - b);
                const nextPoint = sortedPoints.find(p => p > currentVal + 0.05 && p < endVal - 0.05);
                if (nextPoint !== undefined) targetVal = nextPoint;
            }

            rsStart.value = targetVal;
            rsStart.dataset.last = 'true';
            updateRangeSlider();
            setTimeout(() => checkAudioTrimChange(), 100);
        }
    });
}
if (rangeEndDecrease) {
    rangeEndDecrease.addEventListener('click', () => {
        const type = document.querySelector('input[name="backgroundType"]:checked')?.value || 'color';
        const cont = document.getElementById(type === 'color' ? 'backgroundColorContainer' : (type === 'image' ? 'backgroundImagesOnlyContainer' : 'backgroundCaptionsContainer'));
        const rsStart = cont?.querySelector('.rs-start');
        const rsEnd = cont?.querySelector('.rs-end');
        if (rsStart && rsEnd) {
            const startVal = parseFloat(rsStart.value) || 0;
            const currentVal = parseFloat(rsEnd.value) || audioDuration;
            let targetVal = Math.max(startVal + 0.1, currentVal - 0.5);

            if ((type === 'video_with_captions' || type === 'image') && typeof backgroundImages !== 'undefined' && backgroundImages.length > 0) {
                const snapPoints = [0, audioDuration].concat(backgroundImages.flatMap(img => {
                    const s = parseFloat(img.startTime || 0);
                    const d = parseFloat(img.duration || 0);
                    return [s, s + d];
                }));
                const sortedPoints = [...new Set(snapPoints.map(p => parseFloat(p.toFixed(2))))].sort((a, b) => a - b);
                const prevPoint = [...sortedPoints].reverse().find(p => p < currentVal - 0.05 && p > startVal + 0.05);
                if (prevPoint !== undefined) targetVal = prevPoint;
            }

            rsEnd.value = targetVal;
            rsEnd.dataset.last = 'true';
            updateRangeSlider();
            setTimeout(() => checkAudioTrimChange(), 100);
        }
    });
}
if (rangeEndIncrease) {
    rangeEndIncrease.addEventListener('click', () => {
        const type = document.querySelector('input[name="backgroundType"]:checked')?.value || 'color';
        const cont = document.getElementById(type === 'color' ? 'backgroundColorContainer' : (type === 'image' ? 'backgroundImagesOnlyContainer' : 'backgroundCaptionsContainer'));
        const rsEnd = cont?.querySelector('.rs-end');
        if (rsEnd) {
            const currentVal = parseFloat(rsEnd.value) || 0;
            let targetVal = Math.min(audioDuration || 100, currentVal + 0.5);

            if ((type === 'video_with_captions' || type === 'image') && typeof backgroundImages !== 'undefined' && backgroundImages.length > 0) {
                const snapPoints = [0, audioDuration].concat(backgroundImages.flatMap(img => {
                    const s = parseFloat(img.startTime || 0);
                    const d = parseFloat(img.duration || 0);
                    return [s, s + d];
                }));
                const sortedPoints = [...new Set(snapPoints.map(p => parseFloat(p.toFixed(2))))].sort((a, b) => a - b);
                const nextPoint = sortedPoints.find(p => p > currentVal + 0.05);
                if (nextPoint !== undefined) targetVal = nextPoint;
            }

            rsEnd.value = targetVal;
            rsEnd.dataset.last = 'true';
            updateRangeSlider();
            setTimeout(() => checkAudioTrimChange(), 100);
        }
    });
}

// Os listeners originais do rangeStart/rangeEnd (globais) foram removidos 
// pois esses elementos agora estão ocultos e substituídos por ranges em cada aba.


// Atualizar preview quando compositores forem digitados
const composersInputMain = document.getElementById('compositoresInput') || document.getElementById('compositores');
if (composersInputMain) {
    composersInputMain.addEventListener('input', () => {
        updatePreviewSize();
    });
}

// Atualizar preview quando telefone for alterado
if (telefoneInput) {
    const updateTelefonePreview = () => {
        updatePreviewSize();
    };
    telefoneInput.addEventListener('input', updateTelefonePreview);
    // Também atualizar quando o país mudar
    const countryCodeEl = document.getElementById('countryCode-telefone');
    if (countryCodeEl) {
        const observer = new MutationObserver(updateTelefonePreview);
        observer.observe(countryCodeEl, { childList: true, characterData: true, subtree: true });
    }
}

// Carregar scripts necessários para telefone internacionalizado
function loadPhoneSystem() {
    // countriesData já está carregado via script no <head>
    // Carregar phoneMasks
    if (!window.phoneMasks) {
        fetch('/js/phone-masks.json')
            .then(r => r.json())
            .then(data => {
                window.phoneMasks = data;
                window.phoneMasksLoaded = true;
                window.dispatchEvent(new Event('phoneMasksLoaded'));
                if (window.countriesData && window.initPhone) {
                    window.initPhone('telefone');
                }
            })
            .catch(err => {
                console.error('Erro ao carregar phone-masks.json:', err);
            });
    } else {
        window.phoneMasksLoaded = true;
        window.dispatchEvent(new Event('phoneMasksLoaded'));
        // Se já tiver phoneMasks e countriesData, inicializar imediatamente
        if (window.countriesData && window.initPhone) {
            window.initPhone('telefone');
        }
    }

    // Função initPhone (mesma implementação do sistema de rifas)
    if (!window.initPhone) {
        window.initPhone = function (id) {
            const wrap = document.getElementById('phone-wrap-' + id);
            if (!wrap) {
                return;
            }
            const btn = document.getElementById('countrySelector-' + id);
            const flag = document.getElementById('countryFlag-' + id);
            const code = document.getElementById('countryCode-' + id);
            const dd = document.getElementById('countryDropdown-' + id);
            const srch = document.getElementById('countrySearch-' + id);
            const list = document.getElementById('countryList-' + id);
            const input = document.getElementById(id);
            if (!input) {
                return;
            }
            if (!btn || !flag || !code || !dd || !srch || !list) {
                return;
            }

            let countriesArray = Array.isArray(window.countriesData) ? window.countriesData : Object.values(window.countriesData || {});
            if (!countriesArray || countriesArray.length === 0) {
                console.warn('countriesData não disponível para initPhone:', id);
                return;
            }
            let countriesData = {};
            countriesArray.forEach(c => countriesData[c.iso2] = c);

            function toInputmaskFormat(maskStr) {
                return (maskStr || '').replace(/0/g, '9');
            }

            function applyMask(inputEl, iso) {
                const key = (iso || '').toLowerCase();
                const raw = window.phoneMasks && window.phoneMasks[key] ? window.phoneMasks[key] : (window.phoneMasks && window.phoneMasks['default'] ? window.phoneMasks['default'] : '');
                inputEl.setAttribute('placeholder', raw);
                const imMask = toInputmaskFormat(raw);
                if (!imMask) {
                    return;
                }

                // Tentar usar Inputmask vanilla primeiro (mais moderno)
                if (window.Inputmask) {
                    try {
                        window.Inputmask.remove(inputEl);
                        const im = new window.Inputmask(imMask, {
                            showMaskOnHover: false, showMaskOnFocus: true, clearIncomplete: false,
                            clearMaskOnLostFocus: false, insertMode: true, autoUnmask: false,
                            jitMasking: true, greedy: false, rightAlign: false
                        });
                        im.mask(inputEl);
                        return;
                    } catch (e) {
                    }
                }

                // Fallback para jQuery Inputmask
                if (window.jQuery && $.fn.inputmask && raw) {
                    try {
                        $(inputEl).inputmask('remove');
                    } catch (_) {
                    }
                    $(inputEl).val('');
                    $(inputEl).inputmask(imMask, {
                        showMaskOnHover: false, showMaskOnFocus: true, clearIncomplete: false,
                        clearMaskOnLostFocus: false, insertMode: true, autoUnmask: false,
                        jitMasking: true, greedy: false, rightAlign: false
                    });
                } else {
                }
            }

            function populate(listEl, filter) {
                listEl.innerHTML = '';
                let filtered = countriesArray.filter(c =>
                    !filter ||
                    c.name.toLowerCase().includes(filter.toLowerCase()) ||
                    c.dialCode.includes(filter) ||
                    c.iso2.toLowerCase().includes(filter.toLowerCase())
                );
                filtered.forEach(c => {
                    const row = document.createElement('div');
                    row.style.cssText = 'padding:12px 16px; cursor:pointer; display:flex; align-items:center; gap:12px; border-bottom:1px solid var(--border);';
                    row.style.cssText += 'transition:background 0.2s; color:var(--text);';
                    row.onmouseover = () => row.style.background = '#f8f9fa';
                    row.onmouseout = () => row.style.background = '';
                    row.dataset.iso2 = c.iso2;
                    row.style.background = '';
                    row.innerHTML = `
                <span class="flag-loader-wrapper" style="position:relative; display:inline-block; width:24px; height:20px; flex-shrink:0;">
                    <img src="${c.flagSvg}" alt="${c.iso2}" width="24" style="border-radius:3px; height:auto; opacity:0; transition:opacity 0.3s; display:block;" 
                         onload="this.style.opacity=1; if(this.nextElementSibling) this.nextElementSibling.style.display='none';" 
                         onerror="this.style.opacity=1; if(this.nextElementSibling) this.nextElementSibling.style.display='none';">
                    <i class="fas fa-circle-notch fa-spin flag-list-loader" style="position:absolute; top:2px; left:4px; font-size:14px; color:#BA560D;"></i>
                </span>
                <span style="flex:1; font-weight:500;">${c.name}</span>
                <span style="color:var(--muted); font-weight:600;">+${c.dialCode}</span>
              `;
                    listEl.appendChild(row);
                });
            }

            let current = 'br';

            function select(iso) {
                const c = countriesData[iso];
                if (!c) return;
                current = iso;
                const isoLower = iso.toLowerCase();
                const loader = btn.querySelector('.fa-spinner, .fa-circle-notch, .fa-sync, .fa-spin');
                if (loader) loader.remove();
                input.setAttribute('data-selected-country', isoLower);
                flag.src = c.flagSvg;
                flag.alt = iso;
                code.textContent = `+${c.dialCode}`;
                dd.style.display = 'none';

                try {
                    if ($.fn.inputmask) {
                        $(input).inputmask('remove');
                    }
                } catch (_) {
                }
                input.value = '';
                applyMask(input, iso);
                // Focar automaticamente no campo de telefone após selecionar país
                setTimeout(() => {
                    try {
                        input.focus();
                        input.selectionStart = input.selectionEnd = input.value.length;
                    } catch (_) {
                    }
                }, 0);
            }

            btn && btn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                populate(list, srch.value);
                dd.style.display = dd.style.display === 'block' ? 'none' : 'block';
                srch.focus();
            });
            document.addEventListener('click', (e) => {
                if (dd.style.display === 'block' && !dd.contains(e.target) && !btn.contains(e.target))
                    dd.style.display = 'none';
            });
            list && list.addEventListener('click', (e) => {
                const el = e.target.closest('[data-iso2]');
                if (!el) return;
                select(el.dataset.iso2);
            });
            srch && srch.addEventListener('input', () => populate(list, srch.value));
            select('br');
        };
    }

    // Inicializar após carregar dados
    // countriesData já está disponível (carregado no <head>)
    const tryInit = () => {
        if (window.countriesData && window.phoneMasksLoaded && window.initPhone) {
            setTimeout(() => {
                try {
                    window.initPhone('telefone');
                } catch (err) {
                    console.error('Erro ao inicializar initPhone:', err);
                }
            }, 100);
        }
    };

    // Tentar inicializar periodicamente até conseguir (máximo 5 segundos)
    const initInterval = setInterval(() => {
        if (window.countriesData && window.phoneMasksLoaded && window.initPhone) {
            tryInit();
            clearInterval(initInterval);
        }
    }, 200);

    // Timeout de segurança
    setTimeout(() => clearInterval(initInterval), 5000);

    // Tentar inicializar imediatamente se já tiver os dados
    if (window.countriesData && window.phoneMasksLoaded && window.initPhone) {
        tryInit();
    }
}

// Carregar sistema de telefone quando DOM estiver pronto
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', loadPhoneSystem);
} else {
    loadPhoneSystem();
}

// Carregar contagem de vídeos ao carregar a página
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        setTimeout(loadVideoCount, 500);
    });
} else {
    setTimeout(loadVideoCount, 500);
}

// Tentar inicializar quando phoneMasks for carregado
// countriesData já está disponível (carregado no <head>)
window.addEventListener('phoneMasksLoaded', () => {
    if (window.countriesData && window.initPhone) {
        window.initPhone('telefone');
    }
});

// Se countriesData já estiver disponível e phoneMasks também, inicializar imediatamente
if (window.countriesData && window.phoneMasksLoaded && window.initPhone) {
    setTimeout(() => {
        window.initPhone('telefone');
    }, 100);
}


function log(msg) {
    // Atualizar status no modal de progresso se estiver aberto
    const modalStatus = document.getElementById('modalProgressStatus');
    if (modalStatus) {
        modalStatus.textContent = msg;
    }
}


// Função para formatar tempo (segundos para MM:SS)
function formatTime(seconds) {
    if (isNaN(seconds) || !isFinite(seconds)) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
}

// ============================================
// SISTEMA DE LEGENDAS AUTOMÁTICAS (Web Speech API + Web Audio API)
// ============================================
let subtitlesData = [];
window.subtitlesData = subtitlesData; // v1.171 Expor globalmente para sincronização
let currentSubtitle = '';
let speechRecognition = null;
let isRecognizing = false;
let audioContext = null;
let mediaStreamDestination = null;
let audioSourceNode = null;
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const hasSpeechSupport = !!SpeechRecognition;

function initSpeechRecognition() {
    if (!hasSpeechSupport) return null;
    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'pt-BR';
    recognition.maxAlternatives = 1;
    return recognition;
}

// Função para criar MediaStream a partir do elemento <audio>
async function createAudioStreamFromElement(audioElement) {
    try {
        if (!audioContext) {
            audioContext = new (window.AudioContext || window.webkitAudioContext)();
        }

        // Criar MediaStreamDestination para capturar o áudio
        if (!mediaStreamDestination) {
            mediaStreamDestination = audioContext.createMediaStreamDestination();
        }

        // Criar source a partir do elemento <audio>
        if (audioSourceNode) {
            audioSourceNode.disconnect();
        }
        audioSourceNode = audioContext.createMediaElementSource(audioElement);

        // Conectar o source ao destination (que cria um MediaStream)
        audioSourceNode.connect(mediaStreamDestination);
        audioSourceNode.connect(audioContext.destination); // Também conectar ao output para ouvir

        return mediaStreamDestination.stream;
    } catch (e) {
        console.error('Erro ao criar stream do áudio:', e);
        return null;
    }
}

async function startSpeechRecognition(audioElement, startTime, audioFile = null) {
    subtitlesData = [];
    currentSubtitle = '';

    // Verificar se temos um arquivo de áudio ou se é microfone
    // Primeiro tenta usar o arquivo passado como parâmetro, depois tenta pegar do input
    let fileToTranscribe = audioFile;
    if (!fileToTranscribe) {
        const audioInput = document.getElementById('audioInput');
        fileToTranscribe = audioInput?.files?.[0] || null;
    }

    const hasAudioFile = !!fileToTranscribe;
    if (hasAudioFile && fileToTranscribe) {
        // Verificar tamanho do arquivo (limite de 100MB)
        const maxSize = 100 * 1024 * 1024; // 100MB
        const fileSizeMB = (fileToTranscribe.size / 1024 / 1024).toFixed(2);

        if (fileToTranscribe.size > maxSize) {
            const errorMsg = `Arquivo muito grande (${fileSizeMB}MB). Limite: 100MB`;
            console.error(errorMsg);
            updateSubtitlesStatus(`❌ ${errorMsg}`, '#f44336');
            throw new Error(errorMsg);
        }

        // Para arquivos de áudio, usar AssemblyAI API
        updateSubtitlesStatus(`🎵 Processando áudio (${fileSizeMB}MB) com AssemblyAI...`, '#4CAF50');

        try {
            const formData = new FormData();
            formData.append('audio', fileToTranscribe);


            // Rota movida para api.php, não precisa de CSRF token
            const response = await fetch('/api/subtitle/transcribe', {
                method: 'POST',
                body: formData,
                headers: {
                    'Accept': 'application/json'
                },
                credentials: 'same-origin' // Incluir cookies da sessão
            });
            if (!response.ok) {
                // Tratamento especial para erro 413
                if (response.status === 413) {
                    const errorMsg = `Limite do servidor excedido. Arquivo: ${fileSizeMB}MB. O servidor precisa ter upload_max_filesize e post_max_size configurados para pelo menos 10MB no PHP.`;
                    console.error('Erro 413:', errorMsg);
                    updateSubtitlesStatus(`❌ ${errorMsg}`, '#f44336');
                    throw new Error(errorMsg);
                }

                // Tentar obter mensagem de erro do servidor
                let errorData;
                try {
                    errorData = await response.json();
                } catch (e) {
                    errorData = { error: `Erro HTTP ${response.status}` };
                }

                console.error('Erro na resposta:', errorData);
                const errorMsg = errorData.error || errorData.message || `Erro ao processar transcrição (${response.status})`;
                updateSubtitlesStatus(`❌ ${errorMsg}`, '#f44336');
                throw new Error(errorMsg);
            }

            // Fazer parse do JSON (tentar mesmo se Content-Type não for application/json)
            let data;
            try {
                // Tentar fazer parse do JSON diretamente
                data = await response.json();
            } catch (jsonError) {
                // Se falhar, tentar ler como texto e verificar se é JSON válido
                const textResponse = await response.text();

                // Verificar se começa com { ou [ (JSON válido)
                const trimmedResponse = textResponse.trim();
                if (trimmedResponse.startsWith('{') || trimmedResponse.startsWith('[')) {
                    try {
                        // Tentar fazer parse manual do JSON
                        data = JSON.parse(trimmedResponse);
                    } catch (parseError) {
                        console.error('[Transcrição] Erro ao fazer parse manual do JSON:', parseError);
                        throw new Error(`Resposta parece ser JSON mas não foi possível fazer parse: ${parseError.message}. Resposta: ${textResponse.substring(0, 200)}`);
                    }
                } else {
                    // Não é JSON, provavelmente HTML
                    console.error('[Transcrição] Resposta não é JSON (primeiros 1000 chars):', textResponse.substring(0, 1000));
                    throw new Error(`Servidor retornou HTML em vez de JSON. Verifique se a rota /api/subtitle/transcribe está configurada corretamente. Resposta: ${textResponse.substring(0, 200)}`);
                }
            }
            if (data.success && data.subtitles) {
                // Converter legendas para o formato esperado
                // As legendas vêm com timestamps absolutos do arquivo
                // Precisamos ajustar para o trecho selecionado
                // Obter duração do trecho selecionado
                const rangeEndEl = document.getElementById('rangeEnd');
                const rangeStartEl = document.getElementById('rangeStart');
                const endTimeTrecho = rangeEndEl ? parseFloat(rangeEndEl.value) || 0 : 0;
                const startTimeTrecho = rangeStartEl ? parseFloat(rangeStartEl.value) || 0 : 0;
                const duracaoTrecho = endTimeTrecho - startTimeTrecho;
                // Ajustar todas as legendas para tempo relativo ao trecho
                // Filtrar apenas as que estão dentro do range do trecho
                // v1.260: ALWAYS sync currentCaptions when subtitlesData is updated
                subtitlesData = data.subtitles
                    .filter(sub => {
                        // Manter legendas que estão dentro ou parcialmente dentro do trecho
                        return (sub.startTime >= startTimeTrecho && sub.startTime < endTimeTrecho) ||
                            (sub.endTime > startTimeTrecho && sub.endTime <= endTimeTrecho) ||
                            (sub.startTime <= startTimeTrecho && sub.endTime >= endTimeTrecho);
                    })
                    .map(sub => {
                        // v5.14: Keep absolute timestamps relative to audio file start
                        // Normalizing to zero here was breaking sync in preview/export
                        return {
                            text: sub.text,
                            startTime: sub.startTime,
                            endTime: sub.endTime,
                            start_time: sub.startTime, // v1.260: Ensure both formats exist
                            end_time: sub.endTime,
                            words: sub.words || [] // v1.260: Ensure words are preserved
                        };
                    })
                    .filter(sub => sub.startTime >= 0 && sub.endTime > sub.startTime); // Remover inválidas

                // Sync currentCaptions (modern source of truth)
                if (typeof currentCaptions !== 'undefined') {
                    currentCaptions.splice(0, currentCaptions.length, ...subtitlesData);
                    window.currentCaptions = currentCaptions;
                }
                window.subtitlesData = subtitlesData;

                // Verificando se subtitlesData foi preenchido
                updateSubtitlesStatus(`✅ ${subtitlesData.length} legendas geradas com sucesso!`, '#4CAF50');
                isRecognizing = true; // Marcar como processado

                // Garantir que retornamos após preencher
                return; // Retornar explicitamente após preencher subtitlesData
            } else {
                console.error('Resposta inválida:', data);
                throw new Error('Resposta inválida da API');
            }
        } catch (error) {
            console.error('[Transcrição] Erro ao transcrever áudio:', error);
            console.error('[Transcrição] Stack trace:', error.stack);
            updateSubtitlesStatus(`❌ Erro: ${error.message}`, '#f44336');

            // NÃO fazer fallback para microfone se já tivermos legendas
            // Isso pode estar limpando o subtitlesData
            if (subtitlesData.length > 0) {
                return; // Retornar mantendo as legendas já processadas
            }

            // Fallback: tentar usar Web Speech API com microfone
            if (hasSpeechSupport) {
                updateSubtitlesStatus('🔄 Tentando método alternativo (microfone)...', '#ff9800');
                if (audioElement && audioElement.paused) {
                    audioElement.play().catch(e => {
                    });
                }
                speechRecognition = initSpeechRecognition();
                if (speechRecognition) {
                    setupRecognitionHandlers(startTime);
                    try {
                        speechRecognition.start();
                    } catch (e) {
                    }
                }
            }
        }
    } else {
        // Usar microfone normalmente (Web Speech API)
        if (!hasSpeechSupport) {
            updateSubtitlesStatus('⚠️ Web Speech API não suportada', '#ff9800');
            return;
        }
        speechRecognition = initSpeechRecognition();
        if (!speechRecognition) {
            console.error('Não foi possível inicializar reconhecimento de fala');
            return;
        }

        setupRecognitionHandlers(startTime);
        try {
            speechRecognition.start();
        } catch (e) {
            console.error('Erro ao iniciar reconhecimento:', e);
        }
    }
}

function setupRecognitionHandlers(startTime) {
    speechRecognition.onstart = () => {
        isRecognizing = true;
        updateSubtitlesStatus('🎤 Reconhecendo fala...', '#4CAF50');
    };

    speechRecognition.onresult = (event) => {
        let interimTranscript = '';
        let finalTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
            const result = event.results[i];
            const transcript = result[0].transcript;
            if (result.isFinal) {
                finalTranscript += transcript;
                const audioPlayer = document.getElementById('audioPlayer');
                const currentTime = audioPlayer ? audioPlayer.currentTime : 0;
                subtitlesData.push({
                    text: transcript.trim(),
                    startTime: currentTime - startTime,
                    endTime: currentTime - startTime + 3
                });
            } else {
                interimTranscript += transcript;
            }
        }
        currentSubtitle = finalTranscript || interimTranscript;
    };

    speechRecognition.onerror = (event) => {
        if (event.error === 'no-speech') {
            updateSubtitlesStatus('🔇 Sem fala detectada', '#ff9800');
        } else if (event.error === 'audio-capture') {
            updateSubtitlesStatus('🎤 Microfone não disponível', '#f44336');
        } else {
            updateSubtitlesStatus(`⚠️ Erro: ${event.error}`, '#ff9800');
        }
    };

    speechRecognition.onend = () => {
        isRecognizing = false;
        if (currentGeneration && !currentGeneration.cancelled) {
            try {
                speechRecognition.start();
            } catch (e) {
            }
        }
    };
}

function stopSpeechRecognition() {
    if (speechRecognition && isRecognizing) {
        try {
            speechRecognition.stop();
        } catch (e) {
        }
        isRecognizing = false;
    }

    // Parar áudio se estiver tocando apenas para reconhecimento
    const audioInput = document.getElementById('audioInput');
    const audioPlayer = document.getElementById('audioPlayer');
    if (audioInput && audioInput.files && audioInput.files.length > 0 && audioPlayer && !audioPlayer.paused) {
        // Verificar se o áudio foi iniciado apenas para reconhecimento
        // (não pausar se o usuário estava ouvindo antes)
        audioPlayer.pause();
    }

    // Limpar recursos de áudio
    if (audioSourceNode) {
        try {
            audioSourceNode.disconnect();
            audioSourceNode = null;
        } catch (e) {
        }
    }
    if (mediaStreamDestination) {
        try {
            mediaStreamDestination.disconnect();
            mediaStreamDestination = null;
        } catch (e) {
        }
    }
}

function updateSubtitlesStatus(text, color) {
    const statusEl = document.getElementById('subtitlesStatusText');
    const statusContainer = document.getElementById('subtitlesStatus');
    if (statusEl) {
        statusEl.textContent = text;
        statusEl.style.color = color || 'var(--text)';
    }
    if (statusContainer) statusContainer.style.display = 'block';
}

function getSubtitleAtTime(time) {
    if (subtitlesData.length === 0) {
        return null;
    }

    // Buscar legenda que corresponde ao tempo atual
    for (let i = 0; i < subtitlesData.length; i++) {
        const sub = subtitlesData[i];
        const subStart = typeof sub.startTime !== 'undefined' ? sub.startTime : sub.start_time;
        const subEnd = typeof sub.endTime !== 'undefined' ? sub.endTime : sub.end_time;
        if (time >= subStart && time <= subEnd) {
            return sub; // Retornar o objeto completo, não apenas o texto
        }
    }

    return null;
}

function drawSubtitle(ctx, subtitle, width, height, composersBoxBottom, currentTime = 0) {
    if (!subtitle) return;

    const text = typeof subtitle === 'string' ? subtitle : subtitle.text;
    if (!text || text.trim() === '') return;

    // v6.22: Patch Instrumental Icon também para drawSubtitle (caso fallback)
    const rawText = String(text);
    const cleanText = rawText.trim().toUpperCase().replace(/[.,;!]/g, '');
    const isInstrumental = cleanText === 'INSTRUMENTAL' ||
        rawText === (typeof INSTRUMENTAL_PLACEHOLDER !== 'undefined' ? INSTRUMENTAL_PLACEHOLDER : 'INSTRUMENTAL') ||
        cleanText.includes('INSTRUMENTAL');

    if (isInstrumental) {
        // v6.23: Ocultar ícone 1 segundo antes do fim
        // drawSubtitle recebe 'subtitle' objeto que pode ter endTime
        let subEnd = subtitle.endTime || subtitle.end_time;
        // Se não tiver no objeto direto, tentar inferir das palavras
        if (!subEnd && subtitle.words && subtitle.words.length > 0) {
            const lastWord = subtitle.words[subtitle.words.length - 1];
            subEnd = lastWord.endTime || lastWord.end_time || lastWord.end;
        }

        if (subEnd && currentTime > subEnd - 1.0) return;

        const iconColor = '#ffffff';
        const iconSize = width * 0.15; // 15% da largura
        // Centralizar verticalmente na área de legenda (composersBoxBottom é o fundo da caixa de compositores, legenda fica abaixo?)
        // drawSubtitle é chamado com `composersBoxBottom` usualmente para posicionar ABAIXO.
        // Mas o texto normal é desenhado com textBaseline top.
        // Vamos usar um y aproximado.
        const yPos = height * 0.85;

        if (typeof drawInstrumentalIcon === 'function') {
            drawInstrumentalIcon(ctx, width / 2, yPos, iconSize, iconColor);
        } else {
            // Fallback inline simples se a funcao nao estiver no escopo
            ctx.fillStyle = iconColor;
            ctx.font = `bold ${iconSize}px Arial`;
            ctx.textAlign = 'center';
            ctx.fillText('♪', width / 2, yPos);
        }
        return;
    }

    const wordsData = subtitle.words || [];
    const refSize = Math.min(width, height);
    const fontSize = Math.round(refSize * 0.035);
    const padding = Math.round(refSize * 0.02);
    const boxMargin = Math.round(refSize * 0.03);

    ctx.save();
    ctx.font = `bold ${fontSize}px 'Segoe UI', Arial, sans-serif`;
    ctx.textAlign = 'left'; // Mudado para left para facilitar desenho palavra por palavra
    ctx.textBaseline = 'top';

    const maxWidth = width * 0.85;
    const words = text.split(' ');
    const lines = [];
    let currentLine = [];
    let currentLineWidth = 0;
    const spaceWidth = ctx.measureText(' ').width;

    for (let i = 0; i < words.length; i++) {
        const wordText = words[i];
        const wordWidth = ctx.measureText(wordText).width;

        if (currentLineWidth + wordWidth > maxWidth && currentLine.length > 0) {
            lines.push({ words: currentLine, width: currentLineWidth - spaceWidth });
            currentLine = [];
            currentLineWidth = 0;
        }

        // Tentar associar palavra com metadata de tempo
        // Sincronização básica por índice se os textos baterem
        const wordMeta = (wordsData.length === words.length) ? wordsData[i] : null;

        currentLine.push({
            text: wordText,
            width: wordWidth,
            startTime: wordMeta ? wordMeta.start : null,
            endTime: wordMeta ? wordMeta.end : null
        });

        currentLineWidth += wordWidth + spaceWidth;
    }
    if (currentLine.length > 0) {
        lines.push({ words: currentLine, width: currentLineWidth - spaceWidth });
    }

    const lineHeight = fontSize * 1.3;
    const boxHeight = lines.length * lineHeight + padding * 2;
    let maxBoxWidth = 0;
    for (const line of lines) {
        if (line.width > maxBoxWidth) maxBoxWidth = line.width;
    }
    maxBoxWidth += padding * 2;

    const boxX = (width - maxBoxWidth) / 2;
    const boxY = composersBoxBottom + boxMargin;

    // Desenhar Background
    ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, maxBoxWidth, boxHeight, Math.round(refSize * 0.01));
    ctx.fill();

    // Desenhar Palavras
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        let startX = (width - line.width) / 2;
        const y = boxY + padding + i * lineHeight;

        for (const wordObj of line.words) {
            // Efeito Karaoke: destacar se o tempo atual estiver no range da palavra
            const wStart = (typeof wordObj.startTime !== 'undefined' && wordObj.startTime !== null) ? wordObj.startTime : wordObj.start;
            const wEnd = (typeof wordObj.endTime !== 'undefined' && wordObj.endTime !== null) ? wordObj.endTime : wordObj.end;

            const isHighlight = (typeof wStart !== 'undefined' && wStart !== null) &&
                currentTime >= wStart &&
                currentTime <= wEnd;

            // Outline/Sombra para melhor contraste
            ctx.strokeStyle = 'rgba(0,0,0,0.8)';
            ctx.lineWidth = Math.round(fontSize * 0.1);
            ctx.lineJoin = 'round'; // v1.140: Arredondar bordas
            ctx.lineCap = 'round';
            ctx.strokeText(wordObj.text, startX, y);

            ctx.fillStyle = isHighlight ? '#ffeb3b' : '#ffffff'; // Amarelo para destaque
            ctx.fillText(wordObj.text, startX, y);

            startX += wordObj.width + spaceWidth;
        }
    }
    ctx.restore();
}

// Função para converter tempo formatado para segundos
function timeToSeconds(timeStr) {
    if (!timeStr) return 0;
    // Remove 's' se houver e converte
    const cleaned = timeStr.toString().replace(/s$/, '');
    const parts = cleaned.split(':');
    if (parts.length === 2) {
        return parseInt(parts[0]) * 60 + parseFloat(parts[1]);
    }
    return parseFloat(cleaned) || 0;
}

// Função para converter segundos para formato do input (ex: 40s ou 1:20)
function secondsToTimeFormat(seconds) {
    if (seconds < 60) {
        return `${Math.floor(seconds)}s`;
    }
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
}

// Configurar player de áudio
const audioTrimContainer = document.getElementById('audioTrimContainer');

audioInput.addEventListener('change', (e) => {
    resetGeneratedVideos(); // Limpar vídeos gerados de áudios anteriores
    const file = e.target.files[0];
    if (file) {
        currentAudioFileName = file.name; // Store filename for caption preservation
        window.currentAudioFileName = file.name;
        const url = URL.createObjectURL(file);
        audioPlayer.src = url;
        audioPlayerContainer.style.display = 'block';

        // v5.70: Decodificar áudio para extrair waveform real
        window.audioWaveformData = null; // Limpar dados anteriores
        (async () => {
            try {

                const response = await fetch(url);
                const arrayBuffer = await response.arrayBuffer();
                const offlineCtx = new (window.OfflineAudioContext || window.AudioContext)(1, 44100, 44100);
                const audioBuffer = await offlineCtx.decodeAudioData(arrayBuffer);
                await window.generateWaveformData(audioBuffer, 150); // Extrair 150 picos
                console.log('[Waveform] Dados reais extraídos com sucesso');
                if (typeof forceTemplatePreviewUpdate === 'function') forceTemplatePreviewUpdate();
            } catch (err) {
                console.error('[Waveform] Erro ao extrair dados reais:', err);
                window.audioWaveformData = null;
            }
        })();

        if (generateCaptionsBtn) generateCaptionsBtn.style.display = 'flex';
        const tGenBtn = document.getElementById('templateGenerateCaptionsBtn');
        if (tGenBtn) tGenBtn.style.display = 'flex';

        // v12.9.5: Ultra-Robust Normalization Helper (Strips extensions and numeric prefixes)
        const normalizeName = (str) => {
            if (!str || typeof str !== 'string') return '';
            const lastDot = str.lastIndexOf('.');
            let base = lastDot !== -1 ? str.substring(0, lastDot) : str;
            base = base.replace(/^\d+[\s.\-_]+/, '').replace(/_v\d+$/i, '');
            return base.normalize("NFD")
                .replace(/[\u0300-\u036f]/g, "")
                .replace(/[^a-z0-9]/gi, '')
                .toLowerCase();
        };

        const currentFileNameNorm = normalizeName(currentAudioFileName);
        const importedFileNameNorm = normalizeName(window._importedAudioFileName);
        const importedMusicNameNorm = normalizeName(window._importedMusicName);

        const shouldPreserveByFilename = importedFileNameNorm &&
            (currentFileNameNorm === importedFileNameNorm || currentFileNameNorm.includes(importedFileNameNorm) || importedFileNameNorm.includes(currentFileNameNorm));

        const shouldPreserveByMusicName = importedMusicNameNorm &&
            (currentFileNameNorm === importedMusicNameNorm || currentFileNameNorm.includes(importedMusicNameNorm) || importedMusicNameNorm.includes(currentFileNameNorm));

        // v12.9.5: Multi-Source Caption Check (Check all arrays and window properties)
        const hasCaptions = (currentCaptions && currentCaptions.length > 0) ||
            (window.currentCaptions && window.currentCaptions.length > 0) ||
            (typeof subtitlesData !== 'undefined' && subtitlesData.length > 0) ||
            (window.subtitlesData && window.subtitlesData.length > 0) ||
            (window.templateConfig?.captions?.data && window.templateConfig.captions.data.length > 0);

        const shouldPreserveCaptions = (shouldPreserveByFilename || shouldPreserveByMusicName) && hasCaptions;

        if (hasCaptions) {
            console.log(`[AudioMatch] current: ${currentFileNameNorm} (Original: ${currentAudioFileName})`);
            console.log(`[AudioMatch] importedFile: ${importedFileNameNorm}, match: ${shouldPreserveByFilename}`);
            console.log(`[AudioMatch] importedMusic: ${importedMusicNameNorm}, match: ${shouldPreserveByMusicName}`);
        }

        if (!shouldPreserveCaptions) {
            currentCaptions = [];
            window.currentCaptions = currentCaptions; // v12.9 Sync global reference

            if (typeof subtitlesData !== 'undefined') {
                subtitlesData = [];
                window.subtitlesData = subtitlesData;
            }

            if (viewCaptionsBtn) viewCaptionsBtn.style.display = 'none';
            const tEditBtn = document.getElementById('templateEditCaptionsBtn');
            if (tEditBtn) tEditBtn.style.display = 'none';
        } else {
            console.log('[AudioImport] Preserving captions - positive match found.');

            const bestSource = (window.currentCaptions?.length > 0) ? window.currentCaptions :
                (window.templateConfig?.captions?.data?.length > 0) ? window.templateConfig.captions.data :
                    (currentCaptions?.length > 0) ? currentCaptions :
                        (window.subtitlesData?.length > 0) ? window.subtitlesData : [];

            if (bestSource !== currentCaptions && bestSource.length > 0) {
                currentCaptions.splice(0, currentCaptions.length, ...bestSource);
                window.currentCaptions = currentCaptions;
            }
            if (typeof subtitlesData !== 'undefined' && bestSource !== subtitlesData && bestSource.length > 0) {
                subtitlesData.splice(0, subtitlesData.length, ...bestSource);
                window.subtitlesData = subtitlesData;
            }

            if (viewCaptionsBtn) viewCaptionsBtn.style.display = 'flex';
            const tEditBtn = document.getElementById('templateEditCaptionsBtn');
            if (tEditBtn) tEditBtn.style.display = 'flex';
            const expandBtn = document.getElementById('expandBtn');
            if (expandBtn) expandBtn.style.display = 'flex';
        }
        // v1.65: Removido reset para 'color' para manter a aba selecionada pelo usuário
        // const colorRadio = document.querySelector('input[name="backgroundType"][value="color"]');
        // if (colorRadio) colorRadio.checked = true;

        audioPlayer.addEventListener('loadedmetadata', () => {
            audioDuration = audioPlayer.duration;
            window.audioDuration = audioPlayer.duration;
            durationEl.textContent = formatTime(audioDuration);
            audioSeekBar.max = audioDuration || 100;

            // v1.60: Inicializar todos os sliders das abas com a duração do áudio
            document.querySelectorAll('.tab-range-container').forEach(container => {
                const rsStart = container.querySelector('.rs-start');
                const rsEnd = container.querySelector('.rs-end');
                if (rsStart) {
                    rsStart.max = audioDuration;
                    rsStart.step = '0.01';
                    rsStart.value = 0;
                }
                if (rsEnd) {
                    rsEnd.max = audioDuration;
                    rsEnd.step = '0.01';
                    rsEnd.value = audioDuration;
                }
            });

            // Atualizar estado global de ranges
            ['color', 'image', 'video_with_captions', 'templates'].forEach(m => {
                modeRanges[m] = { start: 0, end: audioDuration };
            });

            // v3.06: Inicializar referência de trim para sincronização da timeline
            lastAudioTrim = { start: 0, end: audioDuration };

            // v2.53: Force refresh markers now that we have duration
            if (typeof renderImagesList === 'function') {
                renderImagesList();
            } else if (typeof window.renderImagesList === 'function') {
                window.renderImagesList();
            }

            // Inicializar último trecho conhecido labels
            updateRangeSlider();

            // Atualizar timeline se houver imagens
            if (backgroundImages.length > 0) {
                if (typeof renderTimeline === 'function') {
                    renderTimeline();
                } else if (typeof window.renderTimeline === 'function') {
                    window.renderTimeline();
                }
            }

            // Inicializar último trecho conhecido
            lastAudioTrim.start = 0;
            lastAudioTrim.end = audioDuration;

            // Habilitar range sliders em todas as abas
            document.querySelectorAll('.tab-range-container .rs-start, .tab-range-container .rs-end').forEach(inp => {
                inp.disabled = false;
                inp.style.pointerEvents = 'auto';
                inp.style.opacity = '1';
            });
        });

        audioPlayer.addEventListener('timeupdate', () => {
            const current = audioPlayer.currentTime;
            const duration = audioPlayer.duration;
            if (typeof currentTimeEl !== 'undefined' && currentTimeEl) {
                currentTimeEl.textContent = formatTime(current);
            }
            if (duration && typeof audioSeekBar !== 'undefined' && audioSeekBar) {
                audioSeekBar.value = current;
                audioSeekBar.max = duration;
            }

            // v1.60: Verificar se chegou ao fim do trecho selecionado na aba atual
            const activeRange = getActiveRange();
            const currentEnd = activeRange.end || duration;

            if (current >= currentEnd) {
                audioPlayer.pause();
                audioPlayer.currentTime = currentEnd;
                if (typeof playPauseBtn !== 'undefined' && playPauseBtn) {
                    playPauseBtn.textContent = '▶ Play';
                }
                if (typeof audioSeekBar !== 'undefined' && audioSeekBar) {
                    audioSeekBar.value = currentEnd;
                }
            }

            // v1.60: Refactored timing for consistent duration
            const textDisplayDuration = window.getTextDisplayDuration();
            const range = getActiveRange();
            const startOffset = parseFloat(range.start) || 0;
            const timeInClip = Math.max(0, current - startOffset);

            if (current > startOffset && (textDisplayDuration > 60 || textDisplayDuration === 0) && !window._overlayDebug) {
                console.log('[OverlayDebug] Time:', current.toFixed(2), 'Duration:', textDisplayDuration, 'InClip:', timeInClip.toFixed(2));
                window._overlayDebug = true;
                setTimeout(() => window._overlayDebug = false, 2000);
            }
            const selectedBackgroundType = document.querySelector('input[name="backgroundType"]:checked')?.value || 'color';

            const animIn = 1.0;     // Takes 1s to fade in
            const animOut = 1.0;    // Takes 1s to fade out
            let op = 0;

            // v2.90: Removed animDelay - text starts immediately with fade in
            if (textDisplayDuration === 0) {
                // Permanent text - fade in and stay
                op = Math.min(1, timeInClip / animIn);
            } else {
                // totalVisibleTime = animIn + userDuration + animOut
                // The user duration is the "stable" time.
                const stableStart = animIn;
                const stableEnd = stableStart + textDisplayDuration;
                const fadeOutEnd = stableEnd + animOut;

                if (timeInClip <= stableStart) {
                    op = timeInClip / animIn;
                } else if (timeInClip <= stableEnd) {
                    op = 1;
                } else if (timeInClip <= fadeOutEnd) {
                    op = 1 - (timeInClip - stableEnd) / animOut;
                } else {
                    op = 0;
                }
            }

            // v12.4: High-priority debug for 2s disappearance
            if (current > 0 && current < 10) {
                if (!window._highResLog || Date.now() - window._highResLog > 1000) {
                    console.log(`[TimeUpdateDebug] T: ${current.toFixed(2)}, Dur: ${textDisplayDuration}, Op: ${op.toFixed(2)}`);
                    window._highResLog = Date.now();
                }
            }


            const hitPreview = document.getElementById('hitTextPreview');
            const phoneLinePreview = document.getElementById('phoneLinePreview');
            const barPreview = document.getElementById('barTextPreview');

            if (hitPreview) hitPreview.style.opacity = op;
            if (phoneLinePreview) phoneLinePreview.style.opacity = op;
            if (barPreview) barPreview.style.opacity = op;
        });

        audioPlayer.addEventListener('ended', () => {
            playPauseBtn.textContent = '▶ Play';
            // Voltar para o início do trecho selecionado da aba atual
            const currentStart = getActiveRange().start || 0;
            audioPlayer.currentTime = currentStart;
            audioSeekBar.value = currentStart;
        });
    } else {
        audioPlayerContainer.style.display = 'none';
        if (audioTrimContainer) audioTrimContainer.style.display = 'none';
        audioPlayer.src = '';
    }
});

// Controles do player
playPauseBtn.addEventListener('click', () => {
    if (audioPlayer.paused) {
        // Começar do início do trecho selecionado
        const startVal = getActiveRange().start;
        audioPlayer.currentTime = startVal;
        if (audioSeekBar) {
            audioSeekBar.value = startVal;
        }
        audioPlayer.play();
        playPauseBtn.textContent = '⏸ Pause';
    } else {
        audioPlayer.pause();
        playPauseBtn.textContent = '▶ Play';
    }
});

audioSeekBar.addEventListener('input', (e) => {
    const time = parseFloat(e.target.value);
    audioPlayer.currentTime = time;
    currentTimeEl.textContent = formatTime(time);
});


// Alternar entre cor e imagem de fundo

// Handler para tabs de tipo de fundo
const bgTypeTabs = document.querySelectorAll('.bg-type-tab');
const videoWithCaptionsControls = document.getElementById('videoWithCaptionsControls');

function updateTabStyles(activeValue) {
    bgTypeTabs.forEach(tab => {
        const icon = tab.querySelector('i');
        if (tab.dataset.value === activeValue) {
            tab.classList.add('active');
            // Aba ativa: branca, conectada à área de conteúdo
            tab.style.background = '#ffffff';
            tab.style.color = '#333';
            tab.style.fontWeight = '600';
            tab.style.zIndex = '2';
            tab.style.border = '1px solid #e0e0e0';
            tab.style.borderBottom = '1px solid #ffffff';
            tab.style.boxShadow = '0 -2px 4px rgba(0,0,0,0.05)';
            if (icon) icon.style.color = '#d97706';
        } else {
            tab.classList.remove('active');
            // Aba inativa: bege/creme
            tab.style.background = '#e8e4d9';
            tab.style.color = '#666';
            tab.style.fontWeight = '500';
            tab.style.zIndex = '1';
            tab.style.border = '1px solid #d5d1c4';
            tab.style.borderBottom = 'none';
            tab.style.boxShadow = 'none';
            if (icon) icon.style.color = '#888';
        }
    });

    // Mostrar/ocultar controles de video_with_captions
    if (videoWithCaptionsControls) {
        videoWithCaptionsControls.style.display = activeValue === 'video_with_captions' ? 'flex' : 'none';
    }

    // v5.10: Sincronizar visibilidade dos containers principais
    const containers = {
        'image': document.getElementById('backgroundImagesOnlyContainer'),
        'video_with_captions': document.getElementById('backgroundCaptionsContainer'),
        'templates': document.getElementById('backgroundTemplatesContainer')
    };

    Object.keys(containers).forEach(key => {
        const container = containers[key];
        if (container) {
            container.style.display = (key === activeValue) ? 'block' : 'none';
        }
    });
}

bgTypeTabs.forEach(tab => {
    tab.addEventListener('click', () => {
        const value = tab.dataset.value;

        // Atualizar radio input hidden
        const radio = document.querySelector(`input[name="backgroundType"][value="${value}"]`);
        if (radio) {
            radio.checked = true;
            radio.dispatchEvent(new Event('change', { bubbles: true }));
        }

    });
});

// Inicializar estado do sistema de fundo
const activeRadio = document.querySelector('input[name="backgroundType"]:checked');
if (activeRadio) {
    activeRadio.dispatchEvent(new Event('change', { bubbles: true }));
}

backgroundTypeRadios.forEach(radio => {
    radio.addEventListener('change', (e) => {
        const selectedType = e.target.value;
        // v1.40: Save state of previous mode before switching
        if (previousBackgroundType === 'image' || previousBackgroundType === 'video_with_captions') {
            backgroundModeStates[previousBackgroundType] = [...backgroundImages];
        }

        // Load state of new mode
        if (selectedType === 'image' || selectedType === 'video_with_captions') {
            const newState = backgroundModeStates[selectedType] || [];
            // v1.233: FIXED Pointer Decoupling - Always update in-place using splice
            backgroundImages.splice(0, backgroundImages.length, ...newState);
            window.backgroundImages = backgroundImages;
        }

        previousBackgroundType = selectedType;

        // v1.160: Sincronizar UI, containers e preview
        updateTabStyles(selectedType);
        if (typeof previewRenderer !== 'undefined' && previewRenderer.updateMode) {
            previewRenderer.updateMode(selectedType);
        }

        // v1.60: Sincronizar UI baseado no modo
        if (selectedType === 'video_with_captions') {
            if (typeof onUseCaptionsChange === 'function') {
                onUseCaptionsChange();
            }
        } else {
            // Para 'color' e 'image', renderImagesList cuidará da visibilidade
            renderImagesList();
        }

        // Controlar visibilidade da timeline baseado na aba selecionada
        // Ocultar timeline na aba 'templates'
        const timelineContainer = document.getElementById('imagesTimelineContainer');
        if (timelineContainer) {
            if (selectedType === 'templates') {
                timelineContainer.style.display = 'none';
            } else if ((selectedType === 'image' || selectedType === 'video_with_captions') && backgroundImages.length > 0) {
                timelineContainer.style.display = 'block';
            }
        }

        // v1.60: Sincronizar o range slider com o estado do modo selecionado
        setTimeout(() => {
            const containerId = selectedType === 'color' ? 'backgroundColorContainer' :
                (selectedType === 'image' ? 'backgroundImagesOnlyContainer' :
                    (selectedType === 'templates' ? 'backgroundTemplatesContainer' : 'backgroundCaptionsContainer'));
            const container = document.getElementById(containerId);
            if (container && audioDuration) {
                const rStart = container.querySelector('.rs-start');
                const rEnd = container.querySelector('.rs-end');
                if (rStart && rEnd) {
                    rStart.max = audioDuration;
                    rEnd.max = audioDuration;
                    rStart.value = modeRanges[selectedType].start;
                    rEnd.value = modeRanges[selectedType].end;
                    updateRangeSlider(container);
                }
            }
            if (selectedType === 'video_with_captions') {
                const cont = document.getElementById('backgroundCaptionsContainer');
                renderRangeMarkers(cont);
            }
        }, 50);

        updatePreviewSize();
    });
});

// v1.60: Inicializar ranges no load
initTabRanges();

// Atualizar preview quando cor mudar
if (backgroundColorInput) {
    backgroundColorInput.addEventListener('input', () => {
        updatePreviewSize();
        // Atualizar estado do preview renderer
        if (typeof previewRenderer !== 'undefined') {
            previewRenderer.state.color.backgroundColor = backgroundColorInput.value;
        }
    });
    backgroundColorInput.addEventListener('change', () => {
        updatePreviewSize();
        // Atualizar estado do preview renderer
        if (typeof previewRenderer !== 'undefined') {
            previewRenderer.state.color.backgroundColor = backgroundColorInput.value;
        }
    });
}

// Atualizar preview quando opções de exibição de textos mudarem
const showHitTextCheckbox = document.getElementById('showHitText');
const showPhoneTextCheckbox = document.getElementById('showPhoneText');
const showComposersTextCheckbox = document.getElementById('showComposersText');

if (showHitTextCheckbox) {
    showHitTextCheckbox.addEventListener('change', () => updatePreviewSize());
}
if (showPhoneTextCheckbox) {
    showPhoneTextCheckbox.addEventListener('change', () => updatePreviewSize());
}
if (showComposersTextCheckbox) {
    showComposersTextCheckbox.addEventListener('change', () => updatePreviewSize());
}

// ============================================================================
// SISTEMA DE TEMPLATES - v4.0
// ============================================================================

// Inicializar window.templateConfig
window.templateConfig = {
    isActive: false,
    logo: {
        url: null,
        visible: true,
        // Posicionamento
        horizontalAlign: 'right', // 'left', 'center', 'right'
        x: 0.85, // Calculado baseado em horizontalAlign
        y: 0.05,
        // Tamanho
        width: 0.1, // Percentual da largura do vídeo (5-60%)
        aspectRatio: 1,
        // Estilo
        borderRadius: 0, // 0-50%
        border: {
            type: 'none', // 'none', 'solid', 'dashed', 'dotted'
            width: 0, // px
            color: '#ffffff'
        },
        shadow: {
            offsetX: 0,
            offsetY: 0,
            blur: 0,
            color: 'rgba(0,0,0,0.5)'
        },
        brightness: 100, // 50-150%
        opacity: 0.95, // 0-1
        element: null,
        // Animações v5.60
        entryAnimation: 'none', // 'none', 'fade', 'zoom', 'slide_up', 'slide_down'
        smoothMove: false, // Efeito de ondas (mar)
        smoothIntensity: 1.0 // v5.80: Intensidade do balanço
    },
    background: {
        mode: 'static', // v5.41: static por padrão
        animationId: 'liquid_blobs',
        params: {},
        manualFile: null,
        manualType: 'image',
        loop: true,
        staticUrl: null,
        staticElement: null,
        offsetX: 0,
        offsetY: 0,
        staticScale: 1.0,
        canvasBgColor: '#0b1220',
        // Animações v5.60
        entryAnimation: 'none', // 'none', 'fade', 'zoom'
        smoothMove: false, // Efeito de ondas (mar)
        smoothIntensity: 1.0, // v5.80: Intensidade do balanço
        // v1.171: Ajustes de Imagem
        exposure: 0,
        contrast: 0,
        saturation: 0,
        temp: 0,
        tint: 0,
        highlights: 0,
        shadows: 0
    },
    waveform: {
        enabled: false,
        colorPrimary: '#ffffff',
        colorSecondary: 'rgba(255,255,255,0.25)',
        y: 0.8,
        style: 'bars'
    },
    captions: {
        enabled: true,
        mode: 'phrase', // 'phrase' ou 'word'
        fontSize: 35, // Padrão
        fontFamily: 'Arial',
        isBold: true,
        color: '#ffffff',
        textCase: 'normal', // 'normal', 'uppercase', 'lowercase'
        y: 0.5, // Posição vertical (0-1)
        data: []
    }
};

// Schema de parâmetros para cada animação
const ANIMATION_PARAMS = {
    liquid_blobs: {
        color1: { type: 'color', default: '#667eea', label: 'Cor Principal' },
        color2: { type: 'color', default: '#764ba2', label: 'Cor Secundária' },
        speed: { type: 'slider', min: 0.1, max: 2, default: 1, step: 0.1, label: 'Velocidade' },
        blobCount: { type: 'slider', min: 3, max: 10, default: 5, step: 1, label: 'Quantidade' }
    },
    cosmic_voyage: {
        starColor: { type: 'color', default: '#ffffff', label: 'Cor das Estrelas' },
        speed: { type: 'slider', min: 0.5, max: 3, default: 1.5, step: 0.1, label: 'Velocidade' },
        density: { type: 'slider', min: 50, max: 300, default: 150, step: 10, label: 'Densidade' }
    },
    overlapping_waves: {
        color1: { type: 'color', default: '#00d2ff', label: 'Cor 1' },
        color2: { type: 'color', default: '#3a7bd5', label: 'Cor 2' },
        color3: { type: 'color', default: '#00d2ff', label: 'Cor 3' },
        amplitude: { type: 'slider', min: 20, max: 100, default: 50, step: 5, label: 'Amplitude' },
        frequency: { type: 'slider', min: 0.5, max: 3, default: 1, step: 0.1, label: 'Frequência' }
    },
    equalizer_bars: {
        barColor: { type: 'color', default: '#10b981', label: 'Cor das Barras' },
        backgroundColor: { type: 'color', default: '#1f2937', label: 'Cor de Fundo' },
        barCount: { type: 'slider', min: 16, max: 128, default: 64, step: 8, label: 'Quantidade' },
        smoothing: { type: 'slider', min: 0, max: 0.9, default: 0.7, step: 0.1, label: 'Suavização' },
        heightScale: { type: 'slider', min: 0.1, max: 1.0, default: 1.0, step: 0.05, label: 'Altura das Barras' }
    }
};

// Função para atualizar UI de parâmetros dinâmicos
function updateAnimationParamsUI() {
    const animationId = document.getElementById('templateAnimationSelect').value;
    const container = document.getElementById('templateParamsContainer');

    if (!container || !animationId || !ANIMATION_PARAMS[animationId]) return;

    container.innerHTML = '';
    const params = ANIMATION_PARAMS[animationId];

    Object.keys(params).forEach(paramKey => {
        const param = params[paramKey];
        const paramDiv = document.createElement('div');
        paramDiv.style.cssText = 'margin-bottom:12px';

        const label = document.createElement('label');
        label.style.cssText = 'display:block;margin-bottom:6px;font-size:13px;font-weight:600;color:var(--text)';
        label.textContent = param.label;

        let input;
        if (param.type === 'color') {
            input = document.createElement('input');
            input.type = 'color';
            input.value = param.default;
            input.style.cssText = 'width:100%;height:40px;border:1px solid #d1d5db;border-radius:8px;cursor:pointer';
        } else if (param.type === 'slider') {
            const sliderContainer = document.createElement('div');
            sliderContainer.style.cssText = 'display:flex;align-items:center;gap:12px';

            input = document.createElement('input');
            input.type = 'range';
            input.min = param.min;
            input.max = param.max;
            input.value = param.default;
            input.step = param.step || 1;
            input.style.cssText = 'flex:1;cursor:pointer';

            const valueDisplay = document.createElement('span');
            valueDisplay.style.cssText = 'min-width:50px;text-align:right;font-size:13px;font-weight:600;color:#d97706';
            valueDisplay.textContent = param.default;

            input.addEventListener('input', (e) => {
                valueDisplay.textContent = e.target.value;
                window.templateConfig.background.params[paramKey] = parseFloat(e.target.value);
                updatePreviewSize();
                // v5.17: Force immediate preview render
                if (window.previewRenderer && typeof window.previewRenderer.render === 'function') {
                    window.previewRenderer.render();
                }
            });

            sliderContainer.appendChild(input);
            sliderContainer.appendChild(valueDisplay);
            paramDiv.appendChild(label);
            paramDiv.appendChild(sliderContainer);
        } else {
            input = document.createElement('input');
            input.type = 'text';
            input.value = param.default;
            input.style.cssText = 'width:100%;padding:8px;border:1px solid #d1d5db;border-radius:8px;font-size:13px';
        }

        if (param.type !== 'slider') {
            input.addEventListener('input', (e) => {
                window.templateConfig.background.params[paramKey] = e.target.value;
                updatePreviewSize();
            });
            paramDiv.appendChild(label);
            paramDiv.appendChild(input);
        }

        container.appendChild(paramDiv);

        // Inicializar valor no config
        window.templateConfig.background.params[paramKey] = param.type === 'slider' ? parseFloat(param.default) : param.default;
    });
}

// Handler para upload de logo
const templateLogoInput = document.getElementById('templateLogoInput');
const templateLogoPreview = document.getElementById('templateLogoPreview');
const templateLogoImg = document.getElementById('templateLogoImg');
const templateLogoVisible = document.getElementById('templateLogoVisible');
const templateLogoRemove = document.getElementById('templateLogoRemove');

if (templateLogoInput) {
    templateLogoInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file && file.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onload = (event) => {
                const url = event.target.result;
                templateLogoImg.src = url;
                templateLogoPreview.style.display = 'block';
                window.templateConfig.logo.url = url;

                // Criar elemento de imagem para obter aspect ratio
                const img = new Image();
                img.onload = () => {
                    window.templateConfig.logo.aspectRatio = img.width / img.height;
                    // Forçar atualização imediata do preview
                    if (typeof forceTemplatePreviewUpdate === 'function') {
                        forceTemplatePreviewUpdate();
                    }
                    updatePreviewSize();
                };
                img.src = url;
            };
            reader.readAsDataURL(file);
        }
    });
}

if (templateLogoVisible) {
    templateLogoVisible.addEventListener('change', (e) => {
        window.templateConfig.logo.visible = e.target.checked;
        // Forçar atualização imediata do preview
        if (typeof forceTemplatePreviewUpdate === 'function') {
            forceTemplatePreviewUpdate();
        }
        updatePreviewSize();
    });
}

if (templateLogoRemove) {
    templateLogoRemove.addEventListener('click', () => {
        templateLogoInput.value = '';
        templateLogoPreview.style.display = 'none';
        window.templateConfig.logo.url = null;
        // Forçar atualização imediata do preview
        if (typeof forceTemplatePreviewUpdate === 'function') {
            forceTemplatePreviewUpdate();
        }
        updatePreviewSize();
    });
}

// v5.60: Animações de Entrada e Movimento Suave da Logo
const logoEntryAnim = document.getElementById('templateLogoEntryAnimation');
const logoSmoothMove = document.getElementById('templateLogoSmoothMove');

if (logoEntryAnim) {
    logoEntryAnim.addEventListener('change', (e) => {
        window.templateConfig.logo.entryAnimation = e.target.value;
        window._logoAnimStart = Date.now() / 1000; // v5.80: Forçar reinício da animação no preview
        if (typeof forceTemplatePreviewUpdate === 'function') forceTemplatePreviewUpdate();
        updatePreviewSize();
    });
}

if (logoSmoothMove) {
    const intensityContainer = document.getElementById('templateLogoSmoothIntensityContainer');
    const intensitySlider = document.getElementById('templateLogoSmoothIntensity');
    const intensityValue = document.getElementById('templateLogoSmoothIntensityValue');

    logoSmoothMove.addEventListener('change', (e) => {
        window.templateConfig.logo.smoothMove = e.target.checked;
        if (e.target.checked) {
            window._logoAnimStart = Date.now() / 1000;
        }
        if (intensityContainer) intensityContainer.style.display = e.target.checked ? 'block' : 'none';
        if (typeof forceTemplatePreviewUpdate === 'function') forceTemplatePreviewUpdate();
        updatePreviewSize();
    });

    if (intensitySlider) {
        intensitySlider.addEventListener('input', (e) => {
            const val = parseFloat(e.target.value);
            window.templateConfig.logo.smoothIntensity = val;
            if (intensityValue) intensityValue.textContent = val.toFixed(1);
            if (typeof forceTemplatePreviewUpdate === 'function') forceTemplatePreviewUpdate();
            updatePreviewSize();
        });
    }
}

// ============================================================================
// CONTROLES SIMPLIFICADOS DE LOGO + ARRASTAR E SOLTAR - v5.0
// ============================================================================

// Aguardar DOM estar pronto antes de registrar event listeners
document.addEventListener('DOMContentLoaded', () => {
    // v5.16: Expor funções necessárias globalmente para evitar ReferenceErrors entre closures
    window.renderTimeline = renderTimeline;
    window.renderImagesList = renderImagesList;
    window.renderTimelineMobile = typeof renderTimelineMobile !== 'undefined' ? renderTimelineMobile : null;

    console.log('[Logo Controls] Inicializando controles simplificados de logo + drag and drop');
    // v5.9: Sincronização de Indicadores de Tamanho de Fonte e Visibilidade Inicial
    const fontInputs = [
        { input: 'hitTextFontSize', value: 'hitTextFontSizeValue', config: 'hitTextSize' },
        { input: 'musicNameFontSize', value: 'musicNameFontSizeValue', config: 'musicNameSize' },
        { input: 'phoneFontSize', value: 'phoneFontSizeValue', config: 'phoneSize' },
        { input: 'composersFontSize', value: 'composersFontSizeValue', config: 'composersSize' }
    ];

    fontInputs.forEach(item => {
        const inp = document.getElementById(item.input);
        const val = document.getElementById(item.value);
        if (inp && val) {
            inp.addEventListener('input', (e) => {
                val.textContent = e.target.value;
                // Atualizar config se necessário (embora renderUniversalStack leia do DOM ou de texts?)
                // O renderUniversalStack lê de 'texts' que são passados.
                // Precisamos atualizar window.previewRenderer.texts[item.config]???
                // NÃO. O updatePreviewSize chama getTextsConfig() que lê dos inputs!
                // Então apenas chamar updatePreviewSize() é suficiente.
                if (typeof updatePreviewSize === 'function') updatePreviewSize();
                if (typeof forceTemplatePreviewUpdate === 'function') forceTemplatePreviewUpdate();
            });
            // Inicializar valor visual
            val.textContent = inp.value;
        }
    });

    // Forçar atualização inicial para garantir visibilidade
    setTimeout(() => {
        if (typeof updatePreviewSize === 'function') updatePreviewSize();
        if (typeof forceTemplatePreviewUpdate === 'function') forceTemplatePreviewUpdate();
    }, 500);


    // Tamanho (único controle mantido)
    const logoSizeInput = document.getElementById('templateLogoSize');
    const logoSizeValue = document.getElementById('templateLogoSizeValue');
    if (logoSizeInput && logoSizeValue) {
        logoSizeInput.addEventListener('input', (e) => {
            const value = parseInt(e.target.value);
            logoSizeValue.textContent = `${value}%`;
            window.templateConfig.logo.width = value / 100;

            // Forçar atualização imediata do preview
            if (typeof forceTemplatePreviewUpdate === 'function') {
                forceTemplatePreviewUpdate();
            }
            updatePreviewSize();
        });
    }

    // Arredondamento
    const logoBorderRadiusInput = document.getElementById('templateLogoBorderRadius');
    const logoBorderRadiusValue = document.getElementById('templateLogoBorderRadiusValue');
    if (logoBorderRadiusInput && logoBorderRadiusValue) {
        logoBorderRadiusInput.addEventListener('input', (e) => {
            const value = parseInt(e.target.value);
            logoBorderRadiusValue.textContent = `${value}%`;
            window.templateConfig.logo.borderRadius = value;

            // Forçar atualização imediata do preview
            if (typeof forceTemplatePreviewUpdate === 'function') {
                forceTemplatePreviewUpdate();
            }
            updatePreviewSize();
        });
    }

    // Opacidade
    const logoOpacityInput = document.getElementById('templateLogoOpacity');
    const logoOpacityValue = document.getElementById('templateLogoOpacityValue');
    if (logoOpacityInput && logoOpacityValue) {
        logoOpacityInput.addEventListener('input', (e) => {
            const value = parseInt(e.target.value);
            logoOpacityValue.textContent = `${value}%`;
            window.templateConfig.logo.opacity = value / 100;

            // Forçar atualização imediata do preview
            if (typeof forceTemplatePreviewUpdate === 'function') {
                forceTemplatePreviewUpdate();
            }
            updatePreviewSize();
        });
    }

    // --- Controles de Legenda (v1.130) ---
    const captionModeInputs = document.querySelectorAll('input[name="templateCaptionMode"]');
    captionModeInputs.forEach(input => {
        input.addEventListener('change', (e) => {
            window.templateConfig.captions.mode = e.target.value;
            forceTemplatePreviewUpdate();
        });
    });

    const captionFontSizeInput = document.getElementById('templateCaptionFontSize');
    const captionFontSizeValue = document.getElementById('templateCaptionFontSizeValue');
    if (captionFontSizeInput && captionFontSizeValue) {
        captionFontSizeInput.addEventListener('input', (e) => {
            const val = parseInt(e.target.value);
            captionFontSizeValue.textContent = `${val}%`;
            window.templateConfig.captions.fontSize = val;
            forceTemplatePreviewUpdate();
        });
    }

    const captionFontFamilySelect = document.getElementById('templateCaptionFontFamily');
    if (captionFontFamilySelect) {
        captionFontFamilySelect.addEventListener('change', (e) => {
            window.templateConfig.captions.fontFamily = e.target.value;
            forceTemplatePreviewUpdate();
        });
    }

    const captionColorInput = document.getElementById('templateCaptionColor');
    if (captionColorInput) {
        captionColorInput.addEventListener('input', (e) => {
            window.templateConfig.captions.color = e.target.value;
            forceTemplatePreviewUpdate();
        });
    }

    const captionBoldCheckbox = document.getElementById('templateCaptionBold');
    if (captionBoldCheckbox) {
        captionBoldCheckbox.addEventListener('change', (e) => {
            window.templateConfig.captions.isBold = e.target.checked;
            forceTemplatePreviewUpdate();
        });
    }

    const captionTextCaseSelect = document.getElementById('templateCaptionTextCase');
    if (captionTextCaseSelect) {
        captionTextCaseSelect.addEventListener('change', (e) => {
            window.templateConfig.captions.textCase = e.target.value;
            forceTemplatePreviewUpdate();
        });
    }


    // ========================================================================
    // ARRASTAR E SOLTAR NO CANVAS
    // ========================================================================

    let isDragging = false;
    let dragOffsetX = 0;
    let dragOffsetY = 0;

    const canvas = document.getElementById('universalPreviewCanvas');
    if (canvas) {
        function isMouseOverLogo(mouseX, mouseY) {
            if (!window.templateConfig.logo.visible || !window.templateConfig.logo.url) return false;
            const logoImg = document.getElementById('templateLogoImg');
            if (!logoImg || !logoImg.complete) return false;
            const logo = window.templateConfig.logo;
            const logoWidth = canvas.width * logo.width;
            const aspectRatio = logo.aspectRatio || (logoImg.naturalWidth / logoImg.naturalHeight);
            const logoHeight = logoWidth / aspectRatio;
            const lx = logo.x * canvas.width - logoWidth / 2;
            const ly = logo.y * canvas.height;
            return mouseX >= lx && mouseX <= lx + logoWidth && mouseY >= ly && mouseY <= ly + logoHeight;
        }

        function isMouseOverCaption(mouseX, mouseY) {
            if (!window.templateConfig.captions.enabled || !currentCaptions || currentCaptions.length === 0) return false;
            const captions = window.templateConfig.captions;
            const capY = canvas.height * captions.y;
            const capHeight = canvas.height * 0.15;
            return mouseX >= canvas.width * 0.05 && mouseX <= canvas.width * 0.95 &&
                mouseY >= capY - capHeight / 2 && mouseY <= capY + capHeight / 2;
        }

        function isMouseOverWaveform(mouseX, mouseY) {
            if (!window.templateConfig?.waveform?.enabled) return false;
            const waveY = canvas.height * (window.templateConfig.waveform.y || 0.8);
            const waveHeight = 60; // Área de clique um pouco maior que a barra
            return mouseX >= canvas.width * 0.1 && mouseX <= canvas.width * 0.9 &&
                mouseY >= waveY - waveHeight / 2 && mouseY <= waveY + waveHeight / 2;
        }


        function getMouseOverTextSegment(mouseX, mouseY) {
            const texts = window.previewRenderer?.texts;
            if (!texts || !window.lastTextSegments) return null;
            for (const seg of window.lastTextSegments) {
                if (mouseX >= canvas.width * 0.05 && mouseX <= canvas.width * 0.95 &&
                    mouseY >= seg.globalY && mouseY <= seg.globalY + seg.globalHeight) {
                    return seg.id;
                }
            }
            return null;
        }
        function isMouseOverCommonTexts(mouseX, mouseY) {
            return getMouseOverTextSegment(mouseX, mouseY) !== null;
        }

        let dragTarget = null;
        canvas.addEventListener('mousedown', (e) => {
            const rect = canvas.getBoundingClientRect();
            const mouseX = (e.clientX - rect.left) * (canvas.width / rect.width);
            const mouseY = (e.clientY - rect.top) * (canvas.height / rect.height);
            if (isMouseOverLogo(mouseX, mouseY)) {
                isDragging = true; dragTarget = 'logo';
                if (typeof templatePreviewState !== 'undefined') templatePreviewState.isDraggingLogo = true;
                dragOffsetX = mouseX - (canvas.width * window.templateConfig.logo.x);
                dragOffsetY = mouseY - (canvas.height * window.templateConfig.logo.y);
            } else if (isMouseOverCaption(mouseX, mouseY)) {
                isDragging = true; dragTarget = 'caption';
                if (typeof templatePreviewState !== 'undefined') templatePreviewState.isDraggingCaption = true;
                dragOffsetY = mouseY - (canvas.height * window.templateConfig.captions.y);
            } else if (isMouseOverWaveform(mouseX, mouseY)) {
                isDragging = true;
                dragTarget = 'waveform';
                dragOffsetY = mouseY - (canvas.height * (window.templateConfig.waveform.y || 0.8));
            } else if (isMouseOverCommonTexts(mouseX, mouseY)) {
                isDragging = true; dragTarget = getMouseOverTextSegment(mouseX, mouseY);
                dragOffsetY = mouseY - ((window.previewRenderer.texts[dragTarget + 'YOffset'] || 0) * canvas.height);
            } else if (window.templateConfig.background.mode === 'static' && window.templateConfig.background.staticUrl) {
                // v5.31: Fallback para arrastar o fundo
                isDragging = true;
                dragTarget = 'background';
                dragOffsetX = mouseX; // Usaremos como ponto inicial
                dragOffsetY = mouseY;
                // Salvar offsets iniciais
                window._initialBgOffsetX = window.templateConfig.background.offsetX || 0;
                window._initialBgOffsetY = window.templateConfig.background.offsetY || 0;
            }

            if (isDragging) { canvas.style.cursor = 'grabbing'; e.preventDefault(); }
        });


        canvas.addEventListener('mousemove', (e) => {
            const rect = canvas.getBoundingClientRect();
            const mouseX = (e.clientX - rect.left) * (canvas.width / rect.width);
            const mouseY = (e.clientY - rect.top) * (canvas.height / rect.height);

            // v5.12: Update Global Hover State for Rendering (Including captions)
            let hoveredSeg = getMouseOverTextSegment(mouseX, mouseY);
            if (!hoveredSeg && isMouseOverCaption(mouseX, mouseY)) hoveredSeg = 'captions';
            window.hoveredTextSegment = hoveredSeg;


            if (isDragging) {
                if (dragTarget === 'logo') {
                    let newX = (mouseX - dragOffsetX) / canvas.width;
                    let newY = (mouseY - dragOffsetY) / canvas.height;
                    const logo = window.templateConfig.logo;
                    const logoImg = document.getElementById('templateLogoImg');
                    const aspectRatio = logo.aspectRatio || (logoImg?.naturalWidth / logoImg?.naturalHeight) || 1;
                    const logoHeight = (logo.width * canvas.width) / aspectRatio / canvas.height;

                    // X Snap
                    if (Math.abs(newX - 0.5) < 0.02) {
                        newX = 0.5;
                        if (typeof templatePreviewState !== 'undefined') templatePreviewState.isLogoSnappedX = true;
                    } else {
                        if (typeof templatePreviewState !== 'undefined') templatePreviewState.isLogoSnappedX = false;
                    }

                    // Y Snap
                    if (Math.abs(newY + logoHeight / 2 - 0.5) < 0.02) {
                        newY = 0.5 - (logoHeight / 2);
                        if (typeof templatePreviewState !== 'undefined') templatePreviewState.isLogoSnappedY = true;
                    } else {
                        if (typeof templatePreviewState !== 'undefined') templatePreviewState.isLogoSnappedY = false;
                    }

                    logo.x = Math.max(0, Math.min(1, newX));
                    logo.y = Math.max(0, Math.min(1 - logoHeight, newY));
                } else if (dragTarget === 'caption') {
                    let newY = (mouseY - dragOffsetY) / canvas.height;
                    newY = Math.max(0.1, Math.min(0.9, newY));
                    if (Math.abs(newY - 0.5) < 0.03) newY = 0.5;
                    window.templateConfig.captions.y = newY;
                } else if (dragTarget === 'waveform') {
                    // v5.45: Arraste vertical do mostrador
                    let newY = (mouseY - dragOffsetY) / canvas.height;
                    newY = Math.max(0.1, Math.min(0.9, newY));
                    window.templateConfig.waveform.y = newY;
                } else if (['hitText', 'musicName', 'phone', 'composers'].includes(dragTarget)) {
                    let newYOffset = (mouseY - dragOffsetY) / canvas.height;
                    window.previewRenderer.texts[dragTarget + 'YOffset'] = Math.max(-0.6, Math.min(0.6, newYOffset));
                } else if (dragTarget === 'background') {
                    // v5.32: Lógica de arrasto do fundo integrada
                    const dx = mouseX - dragOffsetX;
                    const dy = mouseY - dragOffsetY;
                    window.templateConfig.background.offsetX = (window._initialBgOffsetX || 0) + dx;
                    window.templateConfig.background.offsetY = (window._initialBgOffsetY || 0) + dy;
                }
                if (typeof forceTemplatePreviewUpdate === 'function') forceTemplatePreviewUpdate();
            } else {
                if (isMouseOverLogo(mouseX, mouseY) || isMouseOverCaption(mouseX, mouseY) || isMouseOverWaveform(mouseX, mouseY) || isMouseOverCommonTexts(mouseX, mouseY)) {
                    canvas.style.cursor = 'grab';
                    // Force redraw to show hover effect
                    if (typeof forceTemplatePreviewUpdate === 'function') forceTemplatePreviewUpdate();
                } else {
                    canvas.style.cursor = 'default';
                    // Force redraw to clear hover effect
                    if (typeof forceTemplatePreviewUpdate === 'function') forceTemplatePreviewUpdate();
                }
            }
        });

        canvas.addEventListener('mouseup', () => {
            if (isDragging) {
                isDragging = false; dragTarget = null;
                if (typeof templatePreviewState !== 'undefined') {
                    templatePreviewState.isDraggingLogo = false;
                    templatePreviewState.isDraggingCaption = false;
                }
                canvas.style.cursor = 'grab';
                if (typeof forceTemplatePreviewUpdate === 'function') forceTemplatePreviewUpdate();
            }
        });
    }
    console.log('[Logo Controls] Event listeners registrados com sucesso (Tamanho + Drag and Drop)');

    // Handler para seleção de animação
    const templateAnimationSelect = document.getElementById('templateAnimationSelect');
    if (templateAnimationSelect) {
        templateAnimationSelect.addEventListener('change', (e) => {
            window.templateConfig.background.animationId = e.target.value;
            updateAnimationParamsUI();
            forceTemplatePreviewUpdate();
        });
    }

    // v1.150: Handlers para Tipo de Fundo (Animação vs Estático)
    const templateBgTypeRadios = document.querySelectorAll('input[name="templateBgType"]');
    const animControls = document.getElementById('templateBgAnimationControls');
    const staticControls = document.getElementById('templateBgStaticControls');
    const colorControls = document.getElementById('templateBgColorControls');
    const staticInput = document.getElementById('templateBgStaticInput');
    const staticPreview = document.getElementById('templateBgStaticPreview');
    const staticImg = document.getElementById('templateBgStaticImg');
    const staticRemove = document.getElementById('templateBgStaticRemove');
    const colorInput = document.getElementById('templateBgColorInput');

    templateBgTypeRadios.forEach(radio => {
        radio.addEventListener('change', (e) => {
            const mode = e.target.value;
            window.templateConfig.background.mode = mode;

            if (animControls) animControls.style.display = (mode === 'animation') ? 'block' : 'none';
            if (staticControls) staticControls.style.display = (mode === 'static') ? 'block' : 'none';
            if (colorControls) colorControls.style.display = (mode === 'color') ? 'block' : 'none';

            forceTemplatePreviewUpdate();
        });
    });

    if (colorInput) {
        colorInput.addEventListener('input', (e) => {
            window.templateConfig.background.color = e.target.value;
            forceTemplatePreviewUpdate();
        });
    }

    const bgCanvasColor = document.getElementById('templateBgCanvasColor');
    if (bgCanvasColor) {
        bgCanvasColor.addEventListener('input', (e) => {
            window.templateConfig.background.canvasBgColor = e.target.value;
            forceTemplatePreviewUpdate();
        });
    }

    if (staticInput) {
        staticInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (!file) return;

            const url = URL.createObjectURL(file);
            const img = new Image();
            img.onload = () => {
                window.templateConfig.background.staticUrl = url;
                window.templateConfig.background.staticElement = img;
                window.templateConfig.background.offsetX = 0;
                window.templateConfig.background.offsetY = 0;
                window.templateConfig.background.staticScale = 1.1;

                if (staticImg) staticImg.src = url;
                if (staticPreview) staticPreview.style.display = 'block';

                // v1.168: Escala inicial de 110% para segurança em movimentos de balanço
                const scaleContainer = document.getElementById('templateBgScaleContainer');
                const scaleSlider = document.getElementById('templateBgStaticScale');
                const scaleValue = document.getElementById('templateBgStaticScaleValue');
                if (scaleContainer) scaleContainer.style.display = 'block';
                if (scaleSlider) scaleSlider.value = 110;
                if (scaleValue) scaleValue.textContent = '110%';

                forceTemplatePreviewUpdate();
            };
            img.src = url;
        });
    }

    // v5.20: Galeria de Templates
    const galleryItems = document.querySelectorAll('.gallery-item');
    if (galleryItems) {
        galleryItems.forEach(item => {
            item.addEventListener('click', () => {
                const url = item.getAttribute('data-url');
                if (!url) return;

                // Estilo de seleção
                galleryItems.forEach(i => i.style.borderColor = 'transparent');
                item.style.borderColor = '#d97706';

                const img = new Image();
                img.onload = () => {
                    window.templateConfig.background.staticUrl = url;
                    window.templateConfig.background.staticElement = img;
                    window.templateConfig.background.offsetX = 0;
                    window.templateConfig.background.offsetY = 0;
                    window.templateConfig.background.staticScale = 1.1;

                    if (staticImg) staticImg.src = url;
                    if (staticPreview) staticPreview.style.display = 'block';

                    // v1.168: Escala inicial de 110% para segurança
                    const scaleContainer = document.getElementById('templateBgScaleContainer');
                    const scaleSlider = document.getElementById('templateBgStaticScale');
                    const scaleValue = document.getElementById('templateBgStaticScaleValue');
                    if (scaleContainer) scaleContainer.style.display = 'block';
                    if (scaleSlider) scaleSlider.value = 110;
                    if (scaleValue) scaleValue.textContent = '110%';

                    forceTemplatePreviewUpdate();
                };
                img.src = url;
            });
        });
    }

    // v5.26: Slider de Escala do Fundo
    const scaleSlider = document.getElementById('templateBgStaticScale');
    const scaleValue = document.getElementById('templateBgStaticScaleValue');
    const resetScaleBtn = document.getElementById('resetBgScale');

    if (scaleSlider) {
        scaleSlider.addEventListener('input', (e) => {
            const val = parseInt(e.target.value);
            if (scaleValue) scaleValue.textContent = val + '%';
            window.templateConfig.background.staticScale = val / 100;
            forceTemplatePreviewUpdate();
        });
    }

    if (resetScaleBtn) {
        resetScaleBtn.addEventListener('click', () => {
            if (scaleSlider) {
                scaleSlider.value = 110;
                if (scaleValue) scaleValue.textContent = '110%';
                window.templateConfig.background.staticScale = 1.1;
                forceTemplatePreviewUpdate();
            }
        });
    }


    if (staticRemove) {
        staticRemove.addEventListener('click', () => {
            window.templateConfig.background.staticUrl = null;
            window.templateConfig.background.staticElement = null;
            window.templateConfig.background.offsetX = 0;
            window.templateConfig.background.offsetY = 0;
            if (staticInput) staticInput.value = '';
            if (staticPreview) staticPreview.style.display = 'none';

            // v5.30: Esconder escala
            const scaleContainer = document.getElementById('templateBgScaleContainer');
            if (scaleContainer) scaleContainer.style.display = 'none';

            // Remover borda da galeria
            if (galleryItems) galleryItems.forEach(i => i.style.borderColor = 'transparent');

            forceTemplatePreviewUpdate();
        });
    }

    // v5.60: Animações do Fundo
    const bgEntryAnim = document.getElementById('templateBgEntryAnimation');
    const bgSmoothMove = document.getElementById('templateBgSmoothMove');

    if (bgEntryAnim) {
        bgEntryAnim.addEventListener('change', (e) => {
            window.templateConfig.background.entryAnimation = e.target.value;
            window._bgAnimStart = Date.now() / 1000; // v5.80: Forçar reinício da animação no preview
            forceTemplatePreviewUpdate();
        });
    }

    if (bgSmoothMove) {
        const intensityContainer = document.getElementById('templateBgSmoothIntensityContainer');
        const intensitySlider = document.getElementById('templateBgSmoothIntensity');
        const intensityValue = document.getElementById('templateBgSmoothIntensityValue');

        bgSmoothMove.addEventListener('change', (e) => {
            window.templateConfig.background.smoothMove = e.target.checked;
            if (e.target.checked) {
                window._bgAnimStart = Date.now() / 1000;
            }
            if (intensityContainer) intensityContainer.style.display = e.target.checked ? 'block' : 'none';
            forceTemplatePreviewUpdate();
        });

        if (intensitySlider) {
            intensitySlider.addEventListener('input', (e) => {
                const val = parseFloat(e.target.value);
                window.templateConfig.background.smoothIntensity = val;
                if (intensityValue) intensityValue.textContent = val.toFixed(1);
                forceTemplatePreviewUpdate();
            });
        }

        // v1.171: Listeners para Ajustes de Imagem
        const bgAdjusts = [
            { id: 'templateBgExposure', config: 'exposure', suffix: '' },
            { id: 'templateBgContrast', config: 'contrast', suffix: '' },
            { id: 'templateBgSaturation', config: 'saturation', suffix: '' },
            { id: 'templateBgTemp', config: 'temp', suffix: '' },
            { id: 'templateBgTint', config: 'tint', suffix: '' },
            { id: 'templateBgHighlights', config: 'highlights', suffix: '' },
            { id: 'templateBgShadows', config: 'shadows', suffix: '' }
        ];

        bgAdjusts.forEach(adj => {
            const input = document.getElementById(adj.id);
            const valueDisp = document.getElementById(adj.id + 'Value');
            if (input) {
                input.addEventListener('input', (e) => {
                    const val = parseInt(e.target.value);
                    window.templateConfig.background[adj.config] = val;
                    if (valueDisp) valueDisp.textContent = val + adj.suffix;
                    forceTemplatePreviewUpdate();
                });
            }
        });

        const resetBgAdjusts = document.getElementById('resetBgAdjusts');
        if (resetBgAdjusts) {
            resetBgAdjusts.addEventListener('click', () => {
                bgAdjusts.forEach(adj => {
                    const input = document.getElementById(adj.id);
                    const valueDisp = document.getElementById(adj.id + 'Value');
                    if (input) {
                        input.value = 0;
                        window.templateConfig.background[adj.config] = 0;
                        if (valueDisp) valueDisp.textContent = '0' + adj.suffix;
                    }
                });
                forceTemplatePreviewUpdate();
            });
        }
    }

    // --- Controles do Mostrador de Progresso (Waveform) (v5.42) ---
    const waveformToggle = document.getElementById('templateWaveformEnabled');
    const waveformControls = document.getElementById('templateWaveformControls');
    const waveformColorPrimary = document.getElementById('templateWaveformColorPrimary');
    const waveformColorSecondary = document.getElementById('templateWaveformColorSecondary');

    if (waveformToggle) {
        waveformToggle.addEventListener('change', (e) => {
            window.templateConfig.waveform.enabled = e.target.checked;
            if (waveformControls) waveformControls.style.display = e.target.checked ? 'block' : 'none';
            forceTemplatePreviewUpdate();
        });
    }

    if (waveformColorPrimary) {
        waveformColorPrimary.addEventListener('input', (e) => {
            window.templateConfig.waveform.colorPrimary = e.target.value;
            forceTemplatePreviewUpdate();
        });
    }

    if (waveformColorSecondary) {
        waveformColorSecondary.addEventListener('input', (e) => {
            window.templateConfig.waveform.colorSecondary = e.target.value;
            forceTemplatePreviewUpdate();
        });
    }

    const waveformStyle = document.getElementById('templateWaveformStyle');
    if (waveformStyle) {
        waveformStyle.addEventListener('change', (e) => {
            window.templateConfig.waveform.style = e.target.value;
            forceTemplatePreviewUpdate();
        });
    }


    /**
     * v5.7: LEGACY PREVIEW SYSTEM - REMOVIDO PARA EVITAR CONFLITOS
     * Agora o previewRenderer unificado assume todos os modos.
     */
    function initTemplatePreview() { return; }
    function startTemplatePreview() { return; }
    function renderTemplatePreview() { return; }
    function stopTemplatePreview() { return; }
    function forceTemplatePreviewUpdate() {
        if (window.previewRenderer) window.previewRenderer.render();
    }
    window.forceTemplatePreviewUpdate = forceTemplatePreviewUpdate;

    /**
     * v2.4: Renderização de legenda no canvas (LEGACY - Removido em favor do PreviewRenderer)
     */
    function renderCaptionOnCanvas() { return; }


    // v5.7: Lógica do botão de Play na Prévia (Mantido do sistema legado mas limpo)
    (function () {
        const playPreviewBtn = document.getElementById('playPreviewBtn');
        const audioPlayer = document.getElementById('audioPlayer');
        if (playPreviewBtn && audioPlayer) {
            playPreviewBtn.addEventListener('click', () => {
                if (!audioPlayer.src) {
                    if (typeof Swal !== 'undefined') {
                        Swal.fire({
                            icon: 'info',
                            title: 'Suba um áudio primeiro',
                            text: 'Para testar o preview live com animações, você precisa carregar um arquivo de áudio.',
                            confirmButtonColor: '#d97706'
                        });
                    } else {
                        alert('Por favor, carregue um arquivo de áudio primeiro.');
                    }
                    return;
                }

                if (audioPlayer.paused) {
                    // v12.4: Forçar hub de sincronização global antes de iniciar
                    if (typeof window.forceGlobalSync === 'function') {
                        window.forceGlobalSync();
                    } else {
                        // Fallback legível
                        if (typeof window.syncAllPreviewTexts === 'function') window.syncAllPreviewTexts();
                        if (window.previewRenderer && window.previewRenderer.syncData) window.previewRenderer.syncData();
                    }

                    const range = (typeof getActiveRange === 'function') ? getActiveRange() : { start: 0, end: audioPlayer.duration };
                    if (audioPlayer.currentTime >= range.end || audioPlayer.currentTime < range.start - 0.1) {
                        audioPlayer.currentTime = range.start;
                    }
                    audioPlayer.play();
                    if (window.previewRenderer) {
                        window.previewRenderer.initAudioAnalysis();
                        if (window.previewRenderer.audioContext && window.previewRenderer.audioContext.state === 'suspended') {
                            window.previewRenderer.audioContext.resume();
                        }
                    }
                } else {
                    audioPlayer.pause();
                }
            });

            const updatePreviewPlayBtn = () => {
                if (audioPlayer.paused) {
                    playPreviewBtn.innerHTML = '<i class="fas fa-play"></i> Testar Prévia';
                    playPreviewBtn.style.background = 'var(--accent)';
                } else {
                    playPreviewBtn.innerHTML = '<i class="fas fa-pause"></i> Pausar Prévia';
                    playPreviewBtn.style.background = '#ef4444';
                }
            };

            audioPlayer.addEventListener('play', () => {
                updatePreviewPlayBtn();
                // Reiniciar loop de renderização para visualização de áudio/tempo
                if (window.previewRenderer) window.previewRenderer.start();
            });
            audioPlayer.addEventListener('pause', updatePreviewPlayBtn);
            audioPlayer.addEventListener('ended', updatePreviewPlayBtn);

            audioPlayer.addEventListener('loadeddata', () => {
                if (window.previewRenderer) window.previewRenderer.start();
            });
        }
    })();

    // Inicializar prévia quando a aba Templates for ativada
    const templatesTab = document.querySelector('.bg-type-tab[data-value="templates"]');
    if (templatesTab) {
        templatesTab.addEventListener('click', () => {
            setTimeout(() => {
                initTemplatePreview();
            }, 100);
        });
    }


    // ========================================
    // SISTEMA UNIFICADO DE PRÉVIA COM CANVAS
    // ========================================

    // v12.5: Stop any existing renderer loop from previous bundle (Vite conflict)
    if (window.previewRenderer && typeof window.previewRenderer.stop === 'function') {
        console.log('[PreviewSystem] Stopping preexisting renderer loop...');
        window.previewRenderer.stop();
    }

    window.previewRenderer = {
        canvas: null,
        ctx: null,
        animationFrameId: null,
        currentMode: 'color',
        imageCache: new Map(),

        // v1.105: Resolução dinâmica
        // v1.159: Debounce para evitar thrashing de layout
        _resizeTimeout: null,

        updateSize() {
            if (!this.canvas) return;

            // Cancelar pendente
            if (this._resizeTimeout) clearTimeout(this._resizeTimeout);

            this._resizeTimeout = setTimeout(() => {
                const dimensions = getVideoDimensions();
                // Só redimensionar se realmente mudou
                if (this.canvas.width !== dimensions.width || this.canvas.height !== dimensions.height) {
                    console.log('[PreviewRenderer] Redimensionando:', dimensions.width, 'x', dimensions.height);
                    this.canvas.width = dimensions.width;
                    this.canvas.height = dimensions.height;
                    // Forçar um frame imediato após resize
                    this.render();
                }
            }, 50); // 50ms debounce
        },

        // Web Audio API
        audioContext: null,
        analyser: null,
        gainNode: null,
        dataArray: null,
        source: null,

        // Estado por modo
        state: {
            totalDuration: 0,
            color: {
                backgroundColor: '#0b1220'
            },
            image: {
                images: [],
                currentIndex: 0,
                transitionProgress: 0
            },
            video_with_captions: {
                captions: [],
                currentCaption: null,
                currentImage: null
            },
            templates: {
                logo: null,
                animation: 'liquid_blobs',
                params: {},
                captions: []
            }
        },

        // Cache de imagens para evitar recriação
        getImage(url) {
            if (!url) return null;
            if (this.imageCache.has(url)) {
                return this.imageCache.get(url);
            }
            const img = new Image();
            img.src = url;
            this.imageCache.set(url, img);
            return img;
        },

        // Helper functions mirrored from export engine
        easeInOutCubic(t) {
            return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        },
        easeInOutQuad(t) {
            return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        },
        calculateSmoothZoom(progress) {
            // v6.0: Zoom Out (Standard Ken Burns) para evitar pixelização
            // Começa em 1.3 (30% crop) e termina em 1.0 (original)
            const t = Math.max(0, Math.min(1, progress));
            return 1.3 - (0.3 * t);
        },
        getUnifiedZoomProgress(idx, time) {
            if (!backgroundImages || !backgroundImages[idx]) return 0;
            const img = backgroundImages[idx];
            const start = img.startTime || 0;
            const dur = img.duration || 5;
            const transIn = idx > 0 ? (backgroundImages[idx - 1].transitionDuration || 1.0) : 0;
            const transOut = (idx < backgroundImages.length - 1 && (backgroundImages[idx].transitionType || backgroundImages[idx].transition) !== 'none') ? (backgroundImages[idx].transitionDuration || 1.0) : 0;

            const totalStart = start - transIn;
            const totalVisibleDur = dur + transIn + transOut;
            return Math.max(0, Math.min((time - totalStart) / totalVisibleDur, 1));
        },
        drawImageWithZoom(ctx, img, pos, zoomProgress, manualZoom = 1.0, manualPanX = 0, manualPanY = 0) {
            if (!img || (img instanceof HTMLImageElement && !img.complete)) return;
            const isVideo = img instanceof HTMLVideoElement;
            let zoom = isVideo ? 1 : this.calculateSmoothZoom(zoomProgress);
            zoom *= manualZoom;

            const scaledWidth = pos.drawWidth * zoom;
            const scaledHeight = pos.drawHeight * zoom;
            const offsetX = manualPanX * pos.drawWidth;
            const offsetY = manualPanY * pos.drawHeight;

            const centerX = pos.drawX + (pos.drawWidth / 2) + offsetX;
            const centerY = pos.drawY + (pos.drawHeight / 2) + offsetY;

            const scaledX = centerX - (scaledWidth / 2);
            const scaledY = centerY - (scaledHeight / 2);

            ctx.drawImage(img, scaledX, scaledY, scaledWidth, scaledHeight);
        },
        applyTransition(ctx, img1, img2, progress, transitionType, pos1, pos2, zp1, zp2, mz1, mz2, px1, py1, px2, py2) {
            const w = this.canvas.width;
            const h = this.canvas.height;
            const easedProgress = this.easeInOutCubic(progress);
            const fadeProgress = this.easeInOutQuad(progress);

            switch (transitionType) {
                case 'none':
                    this.drawImageWithZoom(ctx, img2, pos2, zp2, mz2, px2, py2);
                    break;
                case 'fade':
                    ctx.globalAlpha = 1;
                    this.drawImageWithZoom(ctx, img1, pos1, zp1, mz1, px1, py1);
                    ctx.globalAlpha = fadeProgress;
                    this.drawImageWithZoom(ctx, img2, pos2, zp2, mz2, px2, py2);
                    ctx.globalAlpha = 1;
                    break;
                case 'slideLeft':
                case 'slide-left':
                    const slideL = w * easedProgress;
                    ctx.save();
                    ctx.translate(-slideL, 0);
                    this.drawImageWithZoom(ctx, img1, pos1, zp1, mz1, px1, py1);
                    ctx.restore();
                    ctx.save();
                    ctx.translate(w - slideL, 0);
                    this.drawImageWithZoom(ctx, img2, pos2, zp2, mz2, px2, py2);
                    ctx.restore();
                    break;
                case 'slideRight':
                case 'slide-right':
                    const slideR = w * easedProgress;
                    ctx.save();
                    ctx.translate(slideR, 0);
                    this.drawImageWithZoom(ctx, img1, pos1, zp1, mz1, px1, py1);
                    ctx.restore();
                    ctx.save();
                    ctx.translate(-w + slideR, 0);
                    this.drawImageWithZoom(ctx, img2, pos2, zp2, mz2, px2, py2);
                    ctx.restore();
                    break;
                case 'slideUp':
                case 'slide-up':
                    const slideU = h * easedProgress;
                    ctx.save();
                    ctx.translate(0, -slideU);
                    this.drawImageWithZoom(ctx, img1, pos1, zp1, mz1, px1, py1);
                    ctx.restore();
                    ctx.save();
                    ctx.translate(0, h - slideU);
                    this.drawImageWithZoom(ctx, img2, pos2, zp2, mz2, px2, py2);
                    ctx.restore();
                    break;
                case 'slideDown':
                case 'slide-down':
                    const slideD = h * easedProgress;
                    ctx.save();
                    ctx.translate(0, slideD);
                    this.drawImageWithZoom(ctx, img1, pos1, zp1, mz1, px1, py1);
                    ctx.restore();
                    ctx.save();
                    ctx.translate(0, -h + slideD);
                    this.drawImageWithZoom(ctx, img2, pos2, zp2, mz2, px2, py2);
                    ctx.restore();
                    break;
                case 'zoom-in':
                    ctx.globalAlpha = 1 - fadeProgress;
                    this.drawImageWithZoom(ctx, img1, pos1, zp1, mz1 * (1 + 0.5 * easedProgress), px1, py1);
                    ctx.globalAlpha = fadeProgress;
                    this.drawImageWithZoom(ctx, img2, pos2, zp2, mz2 * (0.5 + 0.5 * easedProgress), px2, py2);
                    ctx.globalAlpha = 1;
                    break;
                case 'zoom-out':
                    ctx.globalAlpha = 1 - fadeProgress;
                    this.drawImageWithZoom(ctx, img1, pos1, zp1, mz1 * (1 - 0.5 * easedProgress), px1, py1);
                    ctx.globalAlpha = fadeProgress;
                    this.drawImageWithZoom(ctx, img2, pos2, zp2, mz2 * (1.5 - 0.5 * easedProgress), px2, py2);
                    ctx.globalAlpha = 1;
                    break;
                case 'wipeLeft':
                    const wipeL = w * (1 - easedProgress);
                    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, wipeL, h); ctx.clip();
                    this.drawImageWithZoom(ctx, img1, pos1, zp1, mz1, px1, py1);
                    ctx.restore();
                    ctx.save(); ctx.beginPath(); ctx.rect(wipeL, 0, w - wipeL, h); ctx.clip();
                    this.drawImageWithZoom(ctx, img2, pos2, zp2, mz2, px2, py2);
                    ctx.restore();
                    break;
                case 'wipeRight':
                    const wipeR = w * easedProgress;
                    ctx.save(); ctx.beginPath(); ctx.rect(wipeR, 0, w - wipeR, h); ctx.clip();
                    this.drawImageWithZoom(ctx, img1, pos1, zp1, mz1, px1, py1);
                    ctx.restore();
                    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, wipeR, h); ctx.clip();
                    this.drawImageWithZoom(ctx, img2, pos2, zp2, mz2, px2, py2);
                    ctx.restore();
                    break;
                default:
                    ctx.globalAlpha = 1 - fadeProgress;
                    this.drawImageWithZoom(ctx, img1, pos1, zp1, mz1, px1, py1);
                    ctx.globalAlpha = fadeProgress;
                    this.drawImageWithZoom(ctx, img2, pos2, zp2, mz2, px2, py2);
                    ctx.globalAlpha = 1;
            }
        },

        syncData() {
            // v5.2: Sincronização completa de textos (DOM -> Renderer) em cada frame
            // Isso garante que mudanças no painel reflitam instantaneamente sem depender apenas de eventos
            const hitInput = document.getElementById('hitTextInput');
            const musicInput = document.getElementById('musicNameInput');
            const prefixInput = document.getElementById('phoneTextPrefix');
            const compInput = document.getElementById('compositoresInput') || document.getElementById('compositores');
            const telInput = document.getElementById('telefone');
            const durationInput = document.getElementById('textDisplayDuration');
            const posSelect = document.getElementById('textPosition');
            const fontSelect = document.getElementById('textFontFamily');

            if (this.texts) {
                this.texts.hitText = hitInput?.value || 'Achou seu hit?';
                this.texts.showHit = document.getElementById('showHitText')?.checked !== false;
                this.texts.musicName = musicInput?.value || '';
                this.texts.showMusicName = document.getElementById('showMusicName')?.checked !== false;
                this.texts.prefix = prefixInput?.value || 'Chama no PV';
                this.texts.showPhone = document.getElementById('showPhoneText')?.checked !== false;
                this.texts.showComposers = document.getElementById('showComposersText')?.checked !== false;
                this.texts.displayDuration = parseFloat(durationInput?.value) || 0;

                if (this.texts.displayDuration > 60 || this.texts.displayDuration === 0) {
                    if (!this._lastSyncLog || Date.now() - this._lastSyncLog > 2000) {
                        console.log('[SyncDataDebug] Duration from DOM:', durationInput?.value, 'Parsed:', this.texts.displayDuration);
                        this._lastSyncLog = Date.now();
                    }
                }
                this.texts.textPosition = posSelect?.value || 'base';
                this.texts.fontFamily = fontSelect?.value || 'Outfit, Arial, sans-serif';
                this.texts.entryAnimation = document.getElementById('textEntryAnimation')?.value || 'slideZoomRight';
                this.texts.exitAnimation = document.getElementById('textExitAnimation')?.value || 'fadeOut';

                // v1.140: Sincronizar tamanhos individuais
                this.texts.hitTextSize = parseFloat(document.getElementById('hitTextFontSize')?.value) || 50;
                this.texts.musicNameSize = parseFloat(document.getElementById('musicNameFontSize')?.value) || 70;
                this.texts.phoneSize = parseFloat(document.getElementById('phoneFontSize')?.value) || 50;
                this.texts.composersSize = parseFloat(document.getElementById('composersFontSize')?.value) || 40;
                this.texts.captionSize = parseFloat(document.getElementById('templateCaptionFontSize')?.value) || 35;

                // Compositores com formatação
                if (compInput) {
                    const raw = compInput.value || '';
                    this.texts.compositores = raw.replace(/,\s*/g, ' / ') || 'Digite os compositores acima';
                }

                // Telefone com DDI
                if (telInput) {
                    const ddi = document.getElementById('countryCode-telefone')?.textContent || '+55';
                    const rawPh = telInput.value.trim();
                    this.texts.telefone = rawPh ? `${ddi} ${rawPh}` : `${ddi} (99) 99999-9999`;
                }
            }

            // Sync backgrounds
            if (typeof backgroundImages !== 'undefined') {
                this.state.image.images = backgroundImages.map(bg => this.getImage(bg.url)).filter(img => img !== null);
            }

            // Sync background color
            const bgColorInput = document.getElementById('backgroundColor');
            if (bgColorInput && this.state.color) {
                this.state.color.backgroundColor = bgColorInput.value;
            }

            // Sync current index for Image mode
            if (typeof currentCarouselIndex !== 'undefined') {
                this.state.image.currentIndex = currentCarouselIndex;
            }

            // v1.260: Robust synchronization for word-level editor
            const bestCaptions = (typeof currentCaptions !== 'undefined' && currentCaptions.length > 0) ? currentCaptions :
                (typeof subtitlesData !== 'undefined' && subtitlesData.length > 0) ? subtitlesData : [];

            if (typeof currentCaptions !== 'undefined' && currentCaptions !== bestCaptions) {
                currentCaptions.splice(0, currentCaptions.length, ...bestCaptions);
            }
            if (typeof subtitlesData !== 'undefined' && subtitlesData !== bestCaptions) {
                subtitlesData.splice(0, subtitlesData.length, ...bestCaptions);
            }

            window.currentCaptions = bestCaptions;
            window.subtitlesData = bestCaptions;
            this.state.video_with_captions.captions = bestCaptions;

            if (typeof backgroundImages !== 'undefined') window.backgroundImages = backgroundImages;
        },

        // Textos comuns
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
            // v1.140: Novos campos para controle fino
            hitTextSize: 50,
            musicNameSize: 70,
            phoneSize: 50,
            composersSize: 40,
            captionSize: 35,
            yOffset: 0 // Offset global do bloco ou individual (veremos)
        },

        init() {
            this.canvas = document.getElementById('universalPreviewCanvas');
            if (!this.canvas) {
                console.error('Canvas universal não encontrado');
                return false;
            }

            // v6.10: Inicializar variáveis de tempo visual para interpolação
            this.visualTime = 0;
            this.lastFrameTime = 0;

            this.ctx = this.canvas.getContext('2d');

            // Detectar modo inicial
            const selectedType = document.querySelector('input[name="backgroundType"]:checked')?.value || 'color';
            this.currentMode = selectedType;

            // v5.7: Sincronizar dados e garantir que o loop está rodando
            this.syncData();
            this.start();

            // v1.110: Sincronizar textos iniciais
            this.syncData();
            if (typeof window.syncAllPreviewTexts === 'function') {
                window.syncAllPreviewTexts();
            }

            // Iniciar renderização
            this.start();

            console.log('[PreviewRenderer] Inicializado com sucesso. Canvas:', this.canvas.id, 'Mode:', this.currentMode);
            return true;
        },
        initAudioAnalysis() {
            if (!audioPlayer || !audioPlayer.src) return;

            try {
                // v5.0: Sistema robusto de análise de áudio
                if (!this.audioContext) {
                    this.audioContext = window._sharedAudioContext || new (window.AudioContext || window.webkitAudioContext)();
                    window._sharedAudioContext = this.audioContext;
                }

                if (this.audioContext.state === 'suspended') {
                    this.audioContext.resume();
                }

                if (!this.analyser) {
                    this.analyser = this.audioContext.createAnalyser();
                    this.analyser.fftSize = 256;
                    this.dataArray = new Uint8Array(this.analyser.frequencyBinCount);
                }

                // v5.1: Garantir conexão do Source (Reconectar se necessário)
                if (!this.source) {
                    try {
                        this.source = this.audioContext.createMediaElementSource(audioPlayer);
                        this.gainNode = this.audioContext.createGain();

                        this.source.connect(this.gainNode);
                        this.gainNode.connect(this.analyser);
                        this.analyser.connect(this.audioContext.destination);

                        console.log('[PreviewRenderer] Áudio roteado com sucesso');
                    } catch (e) {
                        if (e.name === 'InvalidStateError') {
                            console.warn('[PreviewRenderer] MediaElementSource já ativo.');
                        } else {
                            console.error('[PreviewRenderer] Erro conexão áudio:', e);
                        }
                    }
                }
            } catch (error) {
                console.warn('[PreviewRenderer] Falha análise de áudio:', error);
            }
        },

        start() {
            // v5.1: Cancelar qualquer loop anterior antes de iniciar
            if (this.animationFrameId) {
                cancelAnimationFrame(this.animationFrameId);
                this.animationFrameId = null;
            }

            this.isLooping = true;


            const overlay = document.getElementById('previewOverlay');
            if (overlay) overlay.style.display = 'none';

            // v1.118: Garantir que o áudio está inicializado e fluindo
            this.initAudioAnalysis();
            if (this.audioContext && this.audioContext.state === 'suspended') {
                this.audioContext.resume();
            }

            this.render();
        },

        stop() {
            if (this.animationFrameId) {
                cancelAnimationFrame(this.animationFrameId);
                this.animationFrameId = null;
            }
        },

        updateMode(newMode) {
            if (this.currentMode !== newMode) {
                console.log('[PreviewRenderer] Mudando modo:', this.currentMode, '->', newMode);
                this.currentMode = newMode;

                // Reiniciar análise de áudio se necessário
                if (newMode === 'templates' && !this.audioContext) {
                    this.initAudioAnalysis();
                }
            }
        },

        render() {
            if (!this.canvas || !this.ctx) return;

            // v10.0: OTIMIZAÇÃO CRÍTICA
            // Se estivermos gerando vídeo, PAUSAR o loop de preview para economizar CPU
            // Isso evita que o HME (que é síncrono/main-thread) engasgue ou trave a UI
            if (currentGeneration && currentGeneration.isGenerating) {
                this.animationId = requestAnimationFrame(() => this.render());
                return;
            }

            // v5.6: Garantir elementos críticos para evitar ReferenceError
            const audioPlayer = document.getElementById('audioPlayer');

            // v1.118: Sincronizar dados e resolução em cada frame
            this.syncData();
            this.updateSize();

            // v6.10: Calcular visualTime interpolado para suavidade (60fps)
            const now = performance.now() / 1000;
            if (!this.lastFrameTime) this.lastFrameTime = now;
            const dt = now - this.lastFrameTime;
            this.lastFrameTime = now;

            if (audioPlayer && !audioPlayer.paused && !audioPlayer.ended) {
                this.visualTime += dt;
                // Sincronizar se desviar muito (> 0.2s) ou se houver seek
                if (Math.abs(this.visualTime - audioPlayer.currentTime) > 0.2) {
                    this.visualTime = audioPlayer.currentTime;
                }
            } else if (audioPlayer) {
                // Se pausado, usar tempo exato
                this.visualTime = audioPlayer.currentTime;
            } else {
                this.visualTime = 0;
            }

            const width = this.canvas.width;
            const height = this.canvas.height;

            // v5.6: Reset de estado do contexto para garantir limpeza
            this.ctx.setTransform(1, 0, 0, 1, 0, 0);
            this.ctx.globalAlpha = 1.0;
            this.ctx.shadowBlur = 0;
            this.ctx.strokeStyle = 'transparent';

            // Limpar canvas
            this.ctx.clearRect(0, 0, width, height);

            // v5.7: Diagnostic indicators removed as the conflict source was identified

            // v5.7: Indicador de 'Liveness' removido (conflito resolvido)


            // v1.117: Lógica de Timeline e Tempos
            const range = (typeof getActiveRange === 'function') ? getActiveRange() : { start: 0, end: 100 };
            const currentTime = (audioPlayer && audioPlayer.src) ? audioPlayer.currentTime : range.start;
            const relativeTime = Math.max(0, currentTime - range.start);
            const duration = this.state.totalDuration || (range.end - range.start);

            // v12.6: High-priority timeline debug
            if (currentTime > 0 && currentTime < 10 && !window._timelineLog) {
                console.log('[TimelineDebug]', { rel: relativeTime.toFixed(2), total: duration.toFixed(2), rangeEnd: range.end });
                window._timelineLog = true;
                setTimeout(() => window._timelineLog = false, 1000);
            }

            const finalFrameDuration = 1.0;
            const isFinalFrame = relativeTime >= (duration - finalFrameDuration - 0.05);

            // v1.117: Renderizar Tela Final (CTA) se estiver no fim
            if (isFinalFrame && duration >= 2.0) {
                const selectedBackgroundType = document.querySelector('input[name="backgroundType"]:checked')?.value || 'color';
                renderFinalFrame(this.ctx, this.canvas, width, height, relativeTime - (duration - finalFrameDuration), finalFrameDuration, selectedBackgroundType);
            } else {
                // Renderizar baseado no modo normal
                switch (this.currentMode) {
                    case 'color':
                        this.renderColorMode(width, height);
                        break;
                    case 'image':
                        this.renderImageMode(width, height);
                        break;
                    case 'video_with_captions':
                        this.renderCaptionsMode(width, height);
                        break;
                    case 'templates':
                        this.renderTemplatesMode(width, height, this.visualTime);
                        break;
                }
            }

            // v1.118: Lógica de Fade Visual e Sonoro
            const modeIdMap = {
                'color': 'backgroundColorContainer',
                'image': 'backgroundImagesOnlyContainer',
                'video_with_captions': 'backgroundCaptionsContainer',
                'templates': 'backgroundTemplatesContainer'
            };
            const activeContainerId = modeIdMap[this.currentMode] || 'backgroundColorContainer';
            const tabContainer = document.getElementById(activeContainerId);
            const useFadeIn = tabContainer?.querySelector('.tab-fadein')?.checked ?? true;
            const useFadeOut = tabContainer?.querySelector('.tab-fadeout')?.checked ?? true;
            const fadeDur = 2.5;

            // Debug periódico para fades
            if (Math.round(relativeTime * 10) % 20 === 0) {
                // Removed excessive debug logging that was causing performance issues
                // console.log(`[AudioFadeDebug] Mode: ${this.currentMode}, Container: ${activeContainerId}, FadeIn: ${useFadeIn}, FadeOut: ${useFadeOut}`);
            }

            let fadeAlpha = 0; // 0 = sem overlay, 1 = totalmente preto
            let gain = 1.0;

            // Fade In (Início)
            if (useFadeIn && relativeTime < fadeDur) {
                fadeAlpha = 1 - (relativeTime / fadeDur);
                gain = relativeTime / fadeDur;
            }
            // Fade Out (Fim - incluindo tela final)
            else if (useFadeOut && relativeTime > (duration - fadeDur)) {
                fadeAlpha = (relativeTime - (duration - fadeDur)) / fadeDur;
                gain = 1 - fadeAlpha;
            }

            // Aplicar Fade Visual (Apenas se estiver tocando)
            const isPlaying = audioPlayer && !audioPlayer.paused;
            if (fadeAlpha > 0 && isPlaying) {
                this.ctx.save();
                this.ctx.globalAlpha = Math.max(0, Math.min(1, fadeAlpha));
                this.ctx.fillStyle = '#000000';
                this.ctx.fillRect(0, 0, width, height);
                this.ctx.restore();
            }

            // Aplicar Fade Sonoro
            if (this.gainNode) {
                this.gainNode.gain.value = Math.max(0, Math.min(1, gain));

                // Debug: Log gain occasionally (commented out to reduce console spam)
                // if (Math.round(relativeTime * 10) % 5 === 0) {
                //     console.log(`[AudioFade] Time: ${relativeTime.toFixed(2)}, Gain: ${gain.toFixed(2)}, NodeVal: ${this.gainNode.gain.value.toFixed(2)}`);
                // }
            }

            // Continuar loop APENAS se estiver tocando (Event-Driven)
            // Isso economiza CPU/Bateria e evita logs desnecessários quando pausado.
            // Para atualizações estáticas (drag seek, mudança de input), o render() deve ser chamado manualmente pelos event listeners.
            if (this.isLooping && isPlaying) {
                this.animationFrameId = requestAnimationFrame(() => this.render());
            } else {
                this.animationFrameId = null;
            }
        },

        renderColorMode(width, height) {
            // Preencher com cor de fundo
            this.ctx.fillStyle = this.state.color.backgroundColor;
            this.ctx.fillRect(0, 0, width, height);

            // Renderizar textos
            this.renderCommonTexts(width, height);
        },

        renderImageMode(width, height) {
            if (!backgroundImages || backgroundImages.length === 0) {
                this.ctx.fillStyle = '#111827';
                this.ctx.fillRect(0, 0, width, height);
                this.renderCommonTexts(width, height);
                return;
            }

            const audioPlayer = document.getElementById('audioPlayer');
            const range = (typeof getActiveRange === 'function') ? getActiveRange() : { start: 0, end: 100 };
            const baseTime = (audioPlayer && audioPlayer.src) ? audioPlayer.currentTime : range.start;
            const currentTime = Math.max(0, baseTime - range.start);

            // v1.115: Garantir tempos atualizados
            if (typeof recalculateTimes === 'function') recalculateTimes();

            // Encontrar imagem atual pelo tempo
            let imageIndex = backgroundImages.findIndex(img => currentTime >= img.startTime && currentTime <= img.endTime);
            if (imageIndex === -1) {
                if (currentTime < backgroundImages[0].startTime) imageIndex = 0;
                else imageIndex = backgroundImages.length - 1;
            }

            const imgData = backgroundImages[imageIndex];
            const timeInCurrentImage = currentTime - imgData.startTime;
            const currentImageDuration = imgData.duration;

            // Lógica de transição (parity com motor de exportação)
            const transitionDuration = imgData.transitionDuration || 1.0;
            const transitionType = imgData.transitionType || imgData.transition || 'fade';
            const hasTransition = transitionType !== 'none';
            const isInTransition = hasTransition && timeInCurrentImage >= (currentImageDuration - transitionDuration) && imageIndex < backgroundImages.length - 1;

            if (isInTransition) {
                const nextIndex = imageIndex + 1;
                const nextImgData = backgroundImages[nextIndex];
                const transitionProgress = (timeInCurrentImage - (currentImageDuration - transitionDuration)) / transitionDuration;

                const source1 = this.getImage(imgData.url);
                const source2 = this.getImage(nextImgData.url);

                const pos1 = getImagePosition(source1, this.canvas, imgData.alignment || imgData.position || 'center-center');
                const pos2 = getImagePosition(source2, this.canvas, nextImgData.alignment || nextImgData.position || 'center-center');

                const zp1 = this.getUnifiedZoomProgress(imageIndex, currentTime);
                const zp2 = this.getUnifiedZoomProgress(nextIndex, currentTime);

                this.applyTransition(this.ctx, source1, source2, transitionProgress, transitionType, pos1, pos2, zp1, zp2, imgData.manualZoom || 1, nextImgData.manualZoom || 1, imgData.manualPanX || 0, imgData.manualPanY || 0, nextImgData.manualPanX || 0, nextImgData.manualPanY || 0);
            } else {
                const source = this.getImage(imgData.url);
                const pos = getImagePosition(source, this.canvas, imgData.alignment || imgData.position || 'center-center');
                const zp = this.getUnifiedZoomProgress(imageIndex, currentTime);

                this.drawImageWithZoom(this.ctx, source, pos, zp, imgData.manualZoom || 1, imgData.manualPanX || 0, imgData.manualPanY || 0);
            }

            // v1.115: Suporte a legendas na preview de imagens
            const isCaptionsMode = document.querySelector('input[name="backgroundType"][value="video_with_captions"]')?.checked;
            if (isCaptionsMode && window.templateConfig?.captions?.visible !== false) {
                const captionText = imgData.caption;
                if (captionText && captionText !== INSTRUMENTAL_PLACEHOLDER) {
                    const fontSize = width * 0.045;
                    this.ctx.save();
                    this.ctx.font = `bold ${fontSize}px "Outfit", sans-serif`;
                    this.ctx.textAlign = 'center';
                    this.ctx.textBaseline = 'bottom';
                    this.ctx.shadowColor = 'rgba(0,0,0,0.8)';
                    this.ctx.shadowBlur = 10;
                    this.ctx.lineWidth = width * 0.005;
                    this.ctx.strokeStyle = '#000';
                    this.ctx.fillStyle = '#fff';
                    // Assumindo wrapTextBottomUp é global (como drawCaptions sugere)
                    if (typeof wrapTextBottomUp === 'function') {
                        wrapTextBottomUp(this.ctx, captionText, width / 2, height * 0.90, width * 0.70, fontSize * 1.25, 0, true);
                    }
                    this.ctx.restore();
                }
            }

            this.renderCommonTexts(width, height);
        },

        renderCaptionsMode(width, height) {
            const captions = this.state.video_with_captions.captions;
            const audioPlayer = document.getElementById('audioPlayer');
            const range = (typeof getActiveRange === 'function') ? getActiveRange() : { start: 0, end: 100 };
            const currentTime = (audioPlayer && audioPlayer.src) ? audioPlayer.currentTime : range.start; // Encontrar legenda e cena atual baseada no tempo
            let activeCaption = null;
            let activeImage = null;

            if (captions && captions.length > 0) {
                activeCaption = captions.find(cap => currentTime >= cap.start_time && currentTime <= cap.end_time);

                // Se estivermos em captions mode, cada legenda pode ter um background associado
                // No sistema atual, as imagens estão em backgroundImages sincronizado por índice de cena
                if (activeCaption) {
                    const sceneIndex = activeCaption.scene_index || 0;
                    if (typeof backgroundImages !== 'undefined' && backgroundImages[sceneIndex]) {
                        activeImage = this.getImage(backgroundImages[sceneIndex].url);
                    }
                } else if (typeof backgroundImages !== 'undefined' && backgroundImages[0]) {
                    // Fallback para primeira imagem se não houver legenda ativa
                    activeImage = this.getImage(backgroundImages[0].url);
                }
            } else if (typeof backgroundImages !== 'undefined' && backgroundImages[0]) {
                activeImage = this.getImage(backgroundImages[0].url);
            }

            // Renderizar imagem de fundo
            if (activeImage && activeImage.complete) {
                this.ctx.drawImage(activeImage, 0, 0, width, height);
            } else {
                // Sem imagem, fundo preto
                this.ctx.fillStyle = '#111827';
                this.ctx.fillRect(0, 0, width, height);
            }

            // v5.1: Usar engine de legendas unificada
            if (activeCaption && activeCaption.text && window.templateConfig?.captions?.visible !== false) {
                if (activeCaption.text !== (typeof INSTRUMENTAL_PLACEHOLDER !== 'undefined' ? INSTRUMENTAL_PLACEHOLDER : 'Coloque um gatilho curto pra estimular uma liberação')) {
                    // Sincronizar config mínima se não houver templateConfig (Modo Legenda Puro)
                    if (!window.templateConfig.captions) {
                        window.templateConfig.captions = {
                            enabled: true,
                            font: fontFamily,
                            color: '#ffffff',
                            animation: 'none',
                            fullMode: true,
                            fontSize: 100
                        };
                    }
                    drawCaptions(this.ctx, width, height, currentTime);
                }
            }

            // Renderizar textos comuns
            this.renderCommonTexts(width, height);
        },

        renderTemplatesMode(width, height, visualTime) {
            // v5.3: Garantir áudio local para evitar ReferenceError
            const audioPlayer = document.getElementById('audioPlayer');

            // Calcular dados de áudio
            let volume = 0;
            let beat = 0;
            const time = Date.now() / 1000;
            // v6.10: Usar visualTime interpolado se disponível, fallback para currentTime
            const currentTime = (typeof visualTime !== 'undefined') ? visualTime : ((audioPlayer && audioPlayer.src && !audioPlayer.paused) ? audioPlayer.currentTime : 0);

            if (this.analyser && this.dataArray) {
                this.analyser.getByteFrequencyData(this.dataArray);
                const sum = this.dataArray.reduce((a, b) => a + b, 0);
                volume = sum / this.dataArray.length / 255;
                const bassSum = this.dataArray.slice(0, 8).reduce((a, b) => a + b, 0);
                beat = bassSum / 8 / 255;
            }

            // Renderizar fundo (Animação ou Estático)
            const bgConfig = window.templateConfig?.background;
            const mode = bgConfig?.mode || 'animation';

            try {
                if (mode === 'static' && bgConfig?.staticUrl) {
                    const img = bgConfig.staticElement || this.getImage(bgConfig.staticUrl);
                    if (img && (img.complete || img.naturalWidth > 0)) {
                        let topMargin = 0;
                        if (typeof socialFormatSelect !== 'undefined' && socialFormatSelect.value) {
                            const format = VIDEO_FORMATS.find(f => f.id === socialFormatSelect.value);
                            if (format && format.topMargin) topMargin = format.topMargin;
                            else if (socialFormatSelect.value === 'custom') topMargin = 0.10;
                        }
                        const topMarginPx = Math.floor(height * topMargin);
                        const availableHeight = height - topMarginPx;
                        const pos = window.getCoverPosition(img, width, height);

                        // v5.27: Aplicar escala e offsets de arraste
                        const scale = bgConfig.staticScale || 1.0;
                        const sWidth = pos.drawWidth * scale;
                        const sHeight = pos.drawHeight * scale;

                        const centeredX = (width - sWidth) / 2;
                        const centeredY = (height - sHeight) / 2;

                        let finalX = centeredX + (bgConfig.offsetX || 0);
                        let finalY = centeredY + (bgConfig.offsetY || 0);

                        // v1.167: Fill top area with standard background color if needed
                        if (topMarginPx > 0) {
                            const canvasBg = bgConfig.canvasBgColor || this.state.color.backgroundColor || '#0b1220';
                            this.ctx.fillStyle = canvasBg;
                            this.ctx.fillRect(0, 0, width, height);
                        }

                        // v5.80: Animações do Fundo com Intensidade
                        if (bgConfig.smoothMove) {
                            const intensity = bgConfig.smoothIntensity || 1.0;
                            finalX += Math.cos(currentTime * 1.8) * (25 * intensity);
                            finalY += Math.sin(currentTime * 1.5) * (20 * intensity);
                        }

                        if (topMarginPx > 0) {
                            const canvasBg = bgConfig.canvasBgColor || this.state.color.backgroundColor || '#0b1220';
                            this.ctx.fillStyle = canvasBg;
                            this.ctx.fillRect(0, 0, width, height); // Fill whole canvas first as a safety
                            this.ctx.fillRect(0, 0, width, topMarginPx);
                        } else {
                            // Mesmo sem margem, preencher fundo caso a imagem tenha transparência ou escala reduzida
                            this.ctx.fillStyle = bgConfig.canvasBgColor || '#0b1220';
                            this.ctx.fillRect(0, 0, width, height);
                        }

                        this.ctx.save();
                        const entryAnim = bgConfig.entryAnimation || 'none';
                        const entryDuration = 1.2;

                        // v5.80: Usar timestamp forçado se disponível para feedback imediato
                        // v1.230: Garantir visibilidade total securrentTime for 0 e animação já passou
                        const bgTime = (window._bgAnimStart && (time - window._bgAnimStart < entryDuration))
                            ? (time - window._bgAnimStart)
                            : (currentTime === 0 && window._bgAnimStart ? entryDuration : currentTime);

                        if (entryAnim !== 'none' && bgTime < entryDuration) {
                            const p = Math.max(0, bgTime / entryDuration);
                            if (entryAnim === 'fade') {
                                this.ctx.globalAlpha *= p;
                            } else if (entryAnim === 'zoom') {
                                const scale = 1.0 + (0.1 * (1 - p)); // Pequeno zoom out
                                this.ctx.translate(width / 2, height / 2);
                                this.ctx.scale(scale, scale);
                                this.ctx.translate(-width / 2, -height / 2);
                                this.ctx.globalAlpha *= p;
                            }
                        }

                        // v1.171: Aplicar Filtros e Ajustes
                        let filters = [];
                        if (bgConfig.exposure !== 0) filters.push(`brightness(${1 + bgConfig.exposure / 100})`);
                        if (bgConfig.contrast !== 0) filters.push(`contrast(${1 + bgConfig.contrast / 100})`);
                        if (bgConfig.saturation !== 0) filters.push(`saturate(${1 + bgConfig.saturation / 100})`);

                        // Highlights/Shadows simulação simples via brightness/contrast adicional
                        if (bgConfig.highlights !== 0) filters.push(`brightness(${1 + bgConfig.highlights / 300})`);
                        if (bgConfig.shadows !== 0) filters.push(`contrast(${1 + bgConfig.shadows / 300})`);

                        this.ctx.save();
                        if (filters.length > 0) this.ctx.filter = filters.join(' ');

                        this.ctx.drawImage(img, finalX, finalY, sWidth, sHeight);

                        // Temperature / Tint via overlays
                        const temp = bgConfig.temp || 0;
                        const tint = bgConfig.tint || 0;

                        if (temp !== 0 || tint !== 0) {
                            this.ctx.globalCompositeOperation = 'soft-light';
                            if (temp > 0) {
                                this.ctx.fillStyle = `rgba(255, 160, 0, ${temp / 250})`; // Warm
                                this.ctx.fillRect(finalX, finalY, sWidth, sHeight);
                            } else if (temp < 0) {
                                this.ctx.fillStyle = `rgba(0, 100, 255, ${-temp / 250})`; // Cool
                                this.ctx.fillRect(finalX, finalY, sWidth, sHeight);
                            }

                            if (tint > 0) {
                                this.ctx.fillStyle = `rgba(255, 0, 255, ${tint / 300})`; // Magenta
                                this.ctx.fillRect(finalX, finalY, sWidth, sHeight);
                            } else if (tint < 0) {
                                this.ctx.fillStyle = `rgba(0, 255, 0, ${-tint / 300})`; // Green
                                this.ctx.fillRect(finalX, finalY, sWidth, sHeight);
                            }
                        }
                        this.ctx.restore();
                        this.ctx.restore();
                    }
                } else if (mode === 'animation') {
                    const animationId = bgConfig?.animationId || this.state.templates.animation;
                    const params = bgConfig?.params || this.state.templates.params;

                    // v5.16: Atualizar suavização do analisador em tempo real
                    if (this.analyser && animationId === 'equalizer_bars' && params.smoothing !== undefined) {
                        this.analyser.smoothingTimeConstant = parseFloat(params.smoothing);
                    }

                    switch (animationId) {
                        case 'liquid_blobs': if (typeof drawLiquidBlobs === 'function') drawLiquidBlobs(this.ctx, width, height, params, volume, beat, time); break;
                        case 'cosmic_voyage': if (typeof drawCosmicVoyage === 'function') drawCosmicVoyage(this.ctx, width, height, params, volume, beat, time); break;
                        case 'overlapping_waves': if (typeof drawOverlappingWaves === 'function') drawOverlappingWaves(this.ctx, width, height, params, volume, beat, time); break;
                        case 'equalizer_bars': if (typeof drawEqualizerBars === 'function' && this.dataArray) drawEqualizerBars(this.ctx, width, height, params, this.dataArray); break;
                    }
                } else if (mode === 'color') {
                    this.ctx.fillStyle = bgConfig.color || '#0b1220';
                    this.ctx.fillRect(0, 0, width, height);
                }
            } catch (error) {
                console.error('[PreviewRenderer] Erro ao renderizar fundo:', error);
            }

            // v5.0: Renderizar logo usando função unificada
            if (window.templateConfig?.logo?.url) {
                const logoImg = document.getElementById('templateLogoImg');
                // v5.80: Suporte a feedback imediato na logo
                // v1.230: Garantir visibilidade total se currentTime for 0
                const logoTime = (window._logoAnimStart && (time - window._logoAnimStart < 1.0))
                    ? (time - window._logoAnimStart)
                    : (currentTime === 0 && window._logoAnimStart ? 1.0 : currentTime);
                drawTemplateLogo(this.ctx, window.templateConfig.logo, logoImg, width, height, logoTime);
            }

            // Renderizar legendas usando engine unificada
            if (window.templateConfig?.captions?.enabled && currentCaptions && currentCaptions.length > 0 && audioPlayer) {
                drawCaptions(this.ctx, width, height, audioPlayer.currentTime);
            }

            // v5.47: Renderizar Mostrador de Progresso (Waveform) - Garantir visibilidade
            if (window.templateConfig?.waveform?.enabled) {
                // v5.48: Calcular progresso relativo ao trecho selecionado
                const range = (typeof getActiveRange === 'function') ? getActiveRange() : { start: 0, end: 100 };
                const segmentDur = Math.max(0.1, range.end - range.start);
                const currentRelT = audioPlayer ? (audioPlayer.currentTime - range.start) : 0;

                window.drawAudioWaveform(
                    this.ctx,
                    width,
                    height,
                    currentRelT,
                    segmentDur,
                    window.templateConfig.waveform
                );
            }

            // Renderizar textos comuns (v1.101: Garantir em todos os modos)
            this.renderCommonTexts(width, height);
        },

        renderCommonTexts(width, height) {
            const audioPlayer = document.getElementById('audioPlayer');
            const startVal = (typeof getActiveRange === 'function') ? getActiveRange().start : 0;
            const duration = parseFloat(this.texts.displayDuration) || 0;

            // v12.4: Even higher priority log for canvas
            if (audioPlayer && !audioPlayer.paused && audioPlayer.currentTime < 10 && !window._durDebug) {
                console.log('[CanvasDurationDebug]', {
                    current: audioPlayer.currentTime.toFixed(2),
                    rel: (audioPlayer.currentTime - startVal).toFixed(2),
                    textsDur: this.texts.displayDuration,
                    parsedDur: duration,
                    vis: (duration === 0 || (audioPlayer.currentTime - startVal) <= (2 + duration))
                });
                window._durDebug = true;
                setTimeout(() => window._durDebug = false, 1000);
            }

            // v5.3: FORÇAR RENDERIZAÇÃO ESTÁTICA SE PAUSADO OU SEM AUDIO
            const isPaused = !audioPlayer || audioPlayer.paused || !audioPlayer.src;

            if (isPaused) {
                renderUniversalStack(this.ctx, width, height, this.texts, {
                    useAnimation: false,
                    alpha: 1.0
                });
                return;
            }

            const currentTime = audioPlayer.currentTime;
            const relativeTime = currentTime - startVal;

            // v12.5: Resuse duration from above or recalc if needed
            // const duration already declared at L6701
            const showPermanent = (duration === 0);
            const isInVisibleRange = showPermanent || (relativeTime >= 0 && relativeTime < (2.1 + duration));

            if (!showPermanent && relativeTime > (1.1 + duration) && relativeTime < (2.1 + duration)) {
                // Debug visibility during fadeout phase
                if (Math.floor(relativeTime) % 1 === 0 && !this._fadeLog) {
                    console.log(`[FadeOutDebug] Rel: ${relativeTime.toFixed(2)}, Dur: ${duration}, RangeEnd: ${2.1 + duration}`);
                    this._fadeLog = true;
                    setTimeout(() => this._fadeLog = false, 500);
                }
            }

            // v12.4: Diagnostic for visibility range
            if ((duration > 60 || duration === 0) && relativeTime > 0 && relativeTime < 5) {
                if (!this._lastDurationLog || Date.now() - this._lastDurationLog > 5000) {
                    console.log(`[DurationDebug] Rendering Mode: ${showPermanent ? 'PERMANENT' : 'FINITE'}, Dur: ${duration}, RangeEnd: ${2 + duration}, Current: ${relativeTime.toFixed(2)}`);
                    this._lastDurationLog = Date.now();
                }
            }

            if (isInVisibleRange) {
                let progress = 1.0;
                let isEntry = true;

                if (showPermanent) {
                    // Permanent: Fade in during first second, then stay
                    progress = Math.min(1.0, relativeTime / 1.0);
                    isEntry = true;
                } else {
                    // Finite Timeline: 0-1s (entry) -> 1-(1+duration) (stable) -> (1+duration)-(2+duration) (exit)
                    if (relativeTime <= 1) {
                        progress = relativeTime;
                        isEntry = true;
                    } else if (relativeTime <= (1 + duration)) {
                        progress = 1.0;
                        isEntry = true;
                    } else {
                        progress = 1.0 - (relativeTime - (1 + duration));
                        isEntry = false;
                    }
                }

                renderUniversalStack(this.ctx, width, height, this.texts, {
                    useAnimation: true,
                    animationProgress: Math.max(0, Math.min(1, progress)),
                    isEntryPhase: isEntry,
                    entryAnimation: this.texts.entryAnimation || 'slideZoomRight',
                    exitAnimation: this.texts.exitAnimation || 'fadeOut',
                    alpha: 1.0
                });
            }
        },

        renderCaptionText(width, height, text) {
            const fontSize = height * 0.05; // 5% da altura
            const fontFamily = this.texts.fontFamily || 'Arial, sans-serif';
            const maxWidth = width * 0.9;
            const lineHeight = fontSize * 1.2;

            this.ctx.save();
            this.ctx.font = `bold ${fontSize}px ${fontFamily}`;
            this.ctx.fillStyle = '#ffffff';
            this.ctx.strokeStyle = '#000000';
            this.ctx.lineWidth = fontSize * 0.08;
            this.ctx.lineJoin = 'round'; // v1.140: Arredondar bordas
            this.ctx.lineCap = 'round';
            this.ctx.textAlign = 'center';
            this.ctx.textBaseline = 'middle';

            const lines = this.getWrappedLines(text, maxWidth);
            const totalHeight = lines.length * lineHeight;
            const startY = height * 0.5 - totalHeight / 2;

            lines.forEach((line, index) => {
                const y = startY + index * lineHeight;
                this.ctx.strokeText(line, width / 2, y);
                this.ctx.fillText(line, width / 2, y);
            });

            this.ctx.restore();
        }
    };

    // Inicializar sistema de prévia imediatamente
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            console.log('[PreviewRenderer] Inicializando após DOMContentLoaded');
            previewRenderer.init();
        });
    } else {
        // DOM já carregado, inicializar imediatamente
        console.log('[PreviewRenderer] Inicializando imediatamente');
        setTimeout(() => {
            previewRenderer.init();
        }, 100);
    }

    // updateAnimationParamsUI() será chamado quando a aba templates for selecionada

    // Atualizar templateConfig.isActive quando trocar para aba templates
    const originalUpdateTabStyles = updateTabStyles;
    updateTabStyles = function (activeValue) {
        originalUpdateTabStyles(activeValue);
        window.templateConfig.isActive = (activeValue === 'templates');

        // Inicializar parâmetros de animação quando aba templates for ativada
        if (activeValue === 'templates') {
            // Aguardar um momento para garantir que o DOM está pronto
            setTimeout(() => {
                updateAnimationParamsUI();
                // initTemplatePreview(); // v5.7: Desativado - PreviewRenderer unificado assumiu
            }, 50);
        }

        // Sincronizar legendas se disponíveis
        if (activeValue === 'templates' && typeof subtitlesData !== 'undefined' && subtitlesData.length > 0) {
            window.templateConfig.captions.enabled = true;
            window.templateConfig.captions.data = subtitlesData;
        }
    };

    // ============================================================================
    // FIM DO SISTEMA DE TEMPLATES
    // ============================================================================

    // Evento do checkbox de legendas automáticas
    const enableSubtitlesCheckbox = document.getElementById('enableAutoSubtitles');
    const subtitlesStatusContainer = document.getElementById('subtitlesStatus');
    if (enableSubtitlesCheckbox) {
        enableSubtitlesCheckbox.addEventListener('change', function () {
            if (this.checked) {
                if (!hasSpeechSupport) {
                    alert('Seu navegador não suporta reconhecimento de fala. Use Google Chrome para esta funcionalidade.');
                    this.checked = false;
                    return;
                }
                subtitlesStatusContainer.style.display = 'block';
                updateSubtitlesStatus('✅ Legendas ativadas - serão geradas durante a criação do vídeo', '#4CAF50');
            } else {
                subtitlesStatusContainer.style.display = 'none';
            }
        });
    }

    // Função para atualizar preview do nome da música
    function updateMusicNamePreview() {
        const musicNameInput = document.getElementById('musicNameInput');
        const musicNamePreview = document.getElementById('musicNamePreview');
        const showMusicName = document.getElementById('showMusicName')?.checked !== false;

        if (musicNameInput) {
            const musicName = musicNameInput.value.trim();

            // Sync to HTML preview (if it exists)
            if (musicNamePreview) {
                if (showMusicName && musicName) {
                    musicNamePreview.textContent = musicName;
                    musicNamePreview.style.display = 'block';
                } else {
                    musicNamePreview.style.display = 'none';
                }
            }

            // Sync to Canvas Universal
            if (window.previewRenderer) {
                window.previewRenderer.texts.musicName = musicName;
                window.previewRenderer.texts.showMusicName = showMusicName;
            }
        }
    }

    /**
     * v12.4: Central Synchronization Hub
     * Forces all components (Text, Templates, Renderer) to read the current DOM state.
     * Use this after imports or major state changes to ensure consistency.
     */
    window.forceGlobalSync = function () {
        console.log('[GlobalSyncHub] Triggering full application state sync...');

        // 1. Sync Text Data (Position, Animations, DURATION)
        if (typeof window.syncAllPreviewTexts === 'function') {
            window.syncAllPreviewTexts();
        }

        // 2. Sync Renderer Data (Backgrounds, Mode, Duration)
        if (window.previewRenderer && typeof window.previewRenderer.syncData === 'function') {
            window.previewRenderer.syncData();
        }

        // 3. Force Static Template Refresh
        if (typeof window.forceTemplatePreviewUpdate === 'function') {
            window.forceTemplatePreviewUpdate();
        } else if (typeof window.updateStaticPreview === 'function') {
            window.updateStaticPreview();
        }

        // 4. Trigger UI update loop
        if (window.previewRenderer) {
            window.previewRenderer.render();
        }

        console.log('[GlobalSyncHub] Sync complete.');
    };

    window.syncAllPreviewTexts = () => {
        const compInput = document.getElementById('compositoresInput') || document.getElementById('compositores');
        const barTextPreview = document.getElementById('barTextPreview');
        const showComposers = document.getElementById('showComposersText')?.checked !== false;

        if (compInput) {
            const compostoresRaw = compInput.value || '';
            const composersMeta = compostoresRaw.replace(/,\s*/g, ' \/ ');
            const finalComposers = composersMeta || 'Digite os compositores acima';

            if (barTextPreview) {
                barTextPreview.textContent = finalComposers;
                barTextPreview.style.display = showComposers ? 'block' : 'none';
            }

            // Sync to Canvas Universal
            if (window.previewRenderer) {
                window.previewRenderer.texts.compositores = finalComposers;
                window.previewRenderer.texts.showComposers = showComposers;
            }
        }

        const hitTextInput = document.getElementById('hitTextInput');
        const hitTextPreview = document.getElementById('hitTextPreview');
        const showHitText = document.getElementById('showHitText')?.checked !== false;

        if (hitTextInput) {
            const finalHit = hitTextInput.value.trim() || 'Achou seu hit?';
            if (hitTextPreview) {
                hitTextPreview.textContent = finalHit;
                hitTextPreview.style.display = showHitText ? 'block' : 'none';
            }

            // Sync to Canvas Universal
            if (window.previewRenderer) {
                window.previewRenderer.texts.hitText = finalHit;
                window.previewRenderer.texts.showHit = showHitText;
            }
        }

        const phoneTextPrefix = document.getElementById('phoneTextPrefix');
        const phonePrefixPreview = document.getElementById('phonePrefixPreview');
        const telefoneInput = document.getElementById('telefone');
        const telefonePreview = document.getElementById('telefonePreview');
        const phoneLinePreview = document.getElementById('phoneLinePreview');
        const showPhoneText = document.getElementById('showPhoneText')?.checked !== false;

        if (phoneTextPrefix) {
            const finalPrefix = phoneTextPrefix.value.trim() || 'Chama no PV';
            if (phonePrefixPreview) phonePrefixPreview.textContent = finalPrefix;

            // Sync to Canvas Universal
            if (window.previewRenderer) {
                window.previewRenderer.texts.prefix = finalPrefix;
            }
        }
        if (telefoneInput) {
            const countryCode = document.getElementById('countryCode-telefone')?.textContent || '+55';
            const rawPhone = telefoneInput.value.trim();
            const finalPhone = rawPhone ? `${countryCode} ${rawPhone}` : `${countryCode} (99) 99999-9999`;

            if (telefonePreview) telefonePreview.textContent = finalPhone;

            // Sync to Canvas Universal
            if (window.previewRenderer) {
                window.previewRenderer.texts.telefone = finalPhone;
            }
        }
        if (phoneLinePreview) {
            phoneLinePreview.style.display = showPhoneText ? 'block' : 'none';

            // Sync to Canvas Universal
            if (window.previewRenderer) {
                window.previewRenderer.texts.showPhone = showPhoneText;
            }
        }

        updateMusicNamePreview();

        // Sync text position
        const textPosition = document.getElementById('textPosition')?.value || 'base';

        // v1.110: Sync animations and duration
        const entryAnimation = document.getElementById('textEntryAnimation')?.value || 'slideZoomRight';
        const exitAnimation = document.getElementById('textExitAnimation')?.value || 'fadeOut';
        const displayDuration = parseFloat(document.getElementById('textDisplayDuration')?.value) || 0;

        if (window.previewRenderer) {
            window.previewRenderer.texts.textPosition = textPosition;
            window.previewRenderer.texts.entryAnimation = entryAnimation;
            window.previewRenderer.texts.exitAnimation = exitAnimation;
            window.previewRenderer.texts.displayDuration = displayDuration;

            // v12.3: Diagnostic log
            if (displayDuration > 60 || displayDuration === 0) {
                console.log('[SyncDebug] Text Display Duration synced:', displayDuration);
            }
        }
    };

    // Atualizar preview quando textos editáveis mudarem
    const hitTextInputEl = document.getElementById('hitTextInput');
    const phoneTextPrefixEl = document.getElementById('phoneTextPrefix');
    const musicNameInputEl = document.getElementById('musicNameInput');
    const showMusicNameCheckbox = document.getElementById('showMusicName');

    if (hitTextInputEl) {
        hitTextInputEl.addEventListener('input', () => updatePreviewSize());
    }
    if (phoneTextPrefixEl) {
        phoneTextPrefixEl.addEventListener('input', () => updatePreviewSize());
    }
    if (musicNameInputEl) {
        musicNameInputEl.addEventListener('input', () => {
            updateMusicNamePreview();
            updatePreviewSize();
        });
    }
    if (showMusicNameCheckbox) {
        showMusicNameCheckbox.addEventListener('change', () => {
            updateMusicNamePreview();
            updatePreviewSize();
        });
    }

    // v1.110: Novos listeners para animação e duração
    document.getElementById('textDisplayDuration')?.addEventListener('input', () => updatePreviewSize());
    document.getElementById('textEntryAnimation')?.addEventListener('change', () => updatePreviewSize());
    document.getElementById('textExitAnimation')?.addEventListener('change', () => updatePreviewSize());

    // v1.115: Listeners faltantes para Telefone e Compositores (Suporte a auto-fill com 'change')
    const telefoneEl = document.getElementById('telefone');
    if (telefoneEl) {
        ['input', 'change'].forEach(evt => telefoneEl.addEventListener(evt, () => updatePreviewSize()));
    }
    const compositoresEl = document.getElementById('compositoresInput');
    if (compositoresEl) {
        ['input', 'change'].forEach(evt => compositoresEl.addEventListener(evt, () => updatePreviewSize()));
    }

    // Listeners para checkboxes de visibilidade (Garantir em todos os campos)
    ['showHitText', 'showPhoneText', 'showComposersText'].forEach(id => {
        document.getElementById(id)?.addEventListener('change', () => updatePreviewSize());
    });

    // Listener para mudança de fonte - aplica na prévia estática
    const textFontFamilyEl = document.getElementById('textFontFamily');
    if (textFontFamilyEl) {
        // Função para aplicar fonte na prévia
        function applyFontToPreview(fontName) {
            console.log('[Font Change] Aplicando fonte:', fontName);
            const fontFamily = `'${fontName}', Arial, sans-serif`;

            // Aplicar fonte nos textos da prévia estática
            const barTextHit = document.getElementById('barTextHit');
            const barTextPreview = document.getElementById('barTextPreview');
            const musicNamePreview = document.getElementById('musicNamePreview');
            const telefonePreview = document.getElementById('telefonePreview');

            // Aplicar em todos os elementos e seus filhos
            [barTextHit, barTextPreview, musicNamePreview].forEach(el => {
                if (el) {
                    el.style.fontFamily = fontFamily;
                    // Também aplicar em todos os filhos
                    el.querySelectorAll('*').forEach(child => {
                        child.style.fontFamily = fontFamily;
                    });
                    console.log('[Font Change] Aplicado em:', el.id);
                }
            });
            // v1.100: Sync to Canvas Universal
            if (window.previewRenderer) {
                window.previewRenderer.texts.fontFamily = fontFamily;
            }
        }

        textFontFamilyEl.addEventListener('change', (e) => {
            const selectedFont = e.target.value;
            applyFontToPreview(selectedFont);
            // Também atualizar o preview do vídeo
            updatePreviewSize();
        });

        // Aplicar fonte inicial se já houver uma selecionada
        if (textFontFamilyEl.value) {
            applyFontToPreview(textFontFamilyEl.value);
        }
        // Posição do texto
        const textPositionEl = document.getElementById('textPosition');
        if (textPositionEl) {
            textPositionEl.addEventListener('change', () => {
                updatePreviewSize();
            });
        }
    }

    // Função para atualizar preview com cor de fundo
    function updatePreviewBackgroundColor() {
        const thumb = document.getElementById('thumb');
        if (thumb && backgroundColorInput) {
            const color = backgroundColorInput.value;
            thumb.style.backgroundColor = color;
            const thumbBg = document.getElementById('thumbBackground');
            if (thumbBg) {
                thumbBg.style.display = 'none';
            }
        }
    }

    // Funções de IA para Imagens
    let currentAiImageIndex = null;
    let selectedStyleId = null;

    const imageStyleData = {
        "styles": [
            {
                "style_id": "animacao-2d",
                "name": "Animação 2D",
                "icon": "icon-animacao-2d.png",
                "prompt": "2D animation style, flat colors, clean outlines, hand-drawn look, simple shading, cartoon animation, frame-by-frame aesthetic",
                "negative_prompt": "photorealism, 3D render, realistic textures"
            },
            {
                "style_id": "animacao-3d",
                "name": "Animação 3D",
                "icon": "icon-animacao-3d.png",
                "prompt": "3D animation style, stylized characters, smooth surfaces, global illumination, cinematic lighting, high-quality render",
                "negative_prompt": "2D illustration, sketch, flat shading"
            },
            {
                "style_id": "aquarela",
                "name": "Aquarela",
                "icon": "icon-aquarela.png",
                "prompt": "watercolor painting, soft color bleeding, translucent pigments, organic brush strokes, paper texture visible",
                "negative_prompt": "digital sharp edges, photorealism, oil painting"
            },
            {
                "style_id": "arte-abstrata",
                "name": "Abstrata",
                "icon": "icon-arte-abstrata.png",
                "prompt": "abstract art, non-figurative forms, expressive colors, dynamic composition, emotional visual language",
                "negative_prompt": "realism, detailed anatomy, photographic style"
            },
            {
                "style_id": "silhueta",
                "name": "Silhueta",
                "icon": "icon-arte-de-silhueta.png",
                "prompt": "silhouette art, solid black shapes, high contrast, minimal detail, strong negative space, backlit composition",
                "negative_prompt": "textures, facial details, gradients"
            },
            {
                "style_id": "ilustracao",
                "name": "Ilustração",
                "icon": "icon-arte-ilustracao.png",
                "prompt": "illustration art, detailed linework, stylized proportions, editorial illustration style, expressive colors",
                "negative_prompt": "photorealism, 3D render"
            },
            {
                "style_id": "blueprint",
                "name": "Blueprint",
                "icon": "icon-blue-print.png",
                "prompt": "blueprint style, technical drawing, white lines on blue background, architectural schematics, precise geometry",
                "negative_prompt": "textures, shading, colors"
            },
            {
                "style_id": "claymation",
                "name": "Claymation",
                "icon": "icon-claymation.png",
                "prompt": "claymation style, stop-motion aesthetic, clay textures, handcrafted models, visible fingerprints, soft studio lighting",
                "negative_prompt": "smooth plastic, photorealism, CGI polish"
            },
            {
                "style_id": "cyppon",
                "name": "Anime (Japan)",
                "icon": "icon-cyppon.png",
                "prompt": "Japanese anime style, soft pastel colors, clean line art, expressive eyes, minimal shading, modern anime illustration",
                "negative_prompt": "realistic anatomy, western comic style"
            },
            {
                "style_id": "sketch",
                "name": "Esboço",
                "icon": "icon-esboc.png",
                "prompt": "sketch drawing, rough pencil lines, unfinished look, construction lines visible, monochrome",
                "negative_prompt": "clean ink, polished illustration, color fill"
            },
            {
                "style_id": "cinematografico",
                "name": "Cinematográfico",
                "icon": "icon-estilo-cinematografico.png",
                "prompt": "cinematic style, dramatic lighting, shallow depth of field, film color grading, full frame",
                "negative_prompt": "widescreen, letterbox, black bars, flat lighting, cartoon style"
            },
            {
                "style_id": "fotografico",
                "name": "Fotográfico",
                "icon": "icon-estilo-fotografico.png",
                "prompt": "photographic realism, DSLR quality, natural lighting, realistic textures, depth of field",
                "negative_prompt": "illustration, CGI, painting"
            },
            {
                "style_id": "icepunk",
                "name": "Icepunk",
                "icon": "icon-icepunk.png",
                "prompt": "icepunk style, frozen futuristic world, icy textures, cold blue palette, crystalline structures, sci-fi atmosphere",
                "negative_prompt": "warm tones, medieval fantasy"
            },
            {
                "style_id": "impressionismo",
                "name": "Impressionismo",
                "icon": "icon-impressionismo.png",
                "prompt": "impressionist painting, visible brush strokes, soft focus, light-driven colors, atmospheric composition",
                "negative_prompt": "hard edges, photorealism"
            },
            {
                "style_id": "low-poly",
                "name": "Low Poly",
                "icon": "icon-low-poly.png",
                "prompt": "low poly style, geometric shapes, faceted surfaces, minimal textures, polygonal design",
                "negative_prompt": "high detail textures, realism"
            },
            {
                "style_id": "obra-de-arte",
                "name": "Obra de Arte",
                "icon": "icon-obra-de-arte.png",
                "prompt": "fine art painting, gallery-quality artwork, balanced composition, expressive technique, artistic depth",
                "negative_prompt": "cartoon, photorealistic photo"
            },
            {
                "style_id": "origami",
                "name": "Origami",
                "icon": "icon-origamp.png",
                "prompt": "origami art, folded paper shapes, sharp creases, paper texture, minimal color palette",
                "negative_prompt": "cloth, plastic materials"
            },
            {
                "style_id": "pixel-art",
                "name": "Pixel Art",
                "icon": "icon-pixel-arte.png",
                "prompt": "pixel art, 8-bit style, visible pixels, limited color palette, retro game aesthetic",
                "negative_prompt": "smooth gradients, high resolution realism"
            },
            {
                "style_id": "pop-art",
                "name": "Pop Art",
                "icon": "icon-pop-arte.png",
                "prompt": "pop art style, bold colors, high contrast, graphic shapes, poster-like composition, comic influence",
                "negative_prompt": "muted tones, realism"
            },
            {
                "style_id": "recorte-papel",
                "name": "Recorte Papel",
                "icon": "icon-recorte-papel.png",
                "prompt": "paper cut art, layered paper shapes, clean cut edges, depth through layers, soft shadows",
                "negative_prompt": "photorealism, painted textures"
            },
            {
                "style_id": "ukiyoe",
                "name": "Ukiyo-e",
                "icon": "icon-ukiyou-e.png",
                "prompt": "ukiyo-e Japanese woodblock print, flat colors, bold outlines, traditional composition, Edo period aesthetics",
                "negative_prompt": "modern illustration, photorealism"
            },
            {
                "style_id": "vitral",
                "name": "Vitral",
                "icon": "icon-vitral-staintalas.png",
                "prompt": "stained glass art, lead outlines, translucent colored glass, light passing through, gothic or art nouveau style",
                "negative_prompt": "opaque materials, flat illustration"
            }
        ]
    };

    function populateStyleGrid() {
        const grid = document.getElementById('styleGrid');
        if (!grid) return;

        grid.innerHTML = imageStyleData.styles.map(style => `
                            <div class="style-card ${selectedStyleId === style.style_id ? 'active' : ''}" 
                                 onclick="selectStyle('${style.style_id}')" id="style-${style.style_id}">
                                <img src="/images/icons-style-generate/${style.icon}" class="style-card-icon">
                                <div class="style-card-name">${style.name}</div>
                            </div>
                        `).join('');
    }

    window.selectStyle = (styleId) => {
        // Desmarcar anterior
        if (selectedStyleId) {
            const prev = document.getElementById(`style-${selectedStyleId}`);
            if (prev) prev.classList.remove('active');
        }

        // Marcar novo
        selectedStyleId = styleId;
        const next = document.getElementById(`style-${styleId}`);
        if (next) next.classList.add('active');
    };

    window.openPromptModal = (index) => {
        currentAiImageIndex = index;
        const slot = backgroundImages[index];

        // v1.14: Recuperar prompt persistido ou padrão
        let stanzaText = slot.lastPrompt || slot.caption || "";
        if (stanzaText === INSTRUMENTAL_PLACEHOLDER) stanzaText = "";

        const promptInput = document.getElementById('aiPromptInput');
        if (promptInput) {
            promptInput.value = stanzaText;
        }

        const negInput = document.getElementById('aiNegativePromptInput');
        const negRow = document.getElementById('aiNegativePromptRow');
        if (negInput && negRow) {
            negInput.value = slot.lastNegativePrompt || "";
        }

        // Recuperar estilo persistido
        selectedStyleId = slot.lastStyleId || null;

        // Atualizar grid de estilos e UI
        populateStyleGrid();

        const promptModal = document.getElementById('promptModal');
        if (promptModal) {
            promptModal.style.display = 'flex';
        }
    };

    document.addEventListener('DOMContentLoaded', () => {
        console.log('Attaching generateImageFromPromptBtn listener');
        const genBtn = document.getElementById('generateImageFromPromptBtn');
        const refineBtn = document.getElementById('refinePromptBtn');

        if (genBtn) {
            genBtn.addEventListener('click', () => {
                console.log('generateImageFromPromptBtn clicked');
                const userPrompt = document.getElementById('aiPromptInput').value;
                const promptInput = document.getElementById('aiPromptInput');
                const styleGrid = document.getElementById('styleGrid');
                const negInput = document.getElementById('aiNegativePromptInput');

                if (!userPrompt && !selectedStyleId) {
                    Swal.fire('Aviso', 'Escreva algo ou selecione um estilo para gerar a imagem.', 'warning');
                    return;
                }

                let finalPrompt = userPrompt;
                let finalNegativePrompt = negInput ? negInput.value : "";

                // v1.14: Persistir estado no slot antes de gerar
                if (currentAiImageIndex !== null && backgroundImages[currentAiImageIndex]) {
                    backgroundImages[currentAiImageIndex].lastPrompt = userPrompt;
                    backgroundImages[currentAiImageIndex].lastNegativePrompt = finalNegativePrompt;
                    backgroundImages[currentAiImageIndex].lastStyleId = selectedStyleId;
                }

                if (selectedStyleId) {
                    const style = imageStyleData.styles.find(s => s.style_id === selectedStyleId);
                    if (style) {
                        // Combinar prompt: Estilo + Input do Usuário
                        finalPrompt = `${style.prompt}. ${userPrompt}`;
                        // Se já tiver um negativo refinado, combina, se não usa do estilo
                        finalNegativePrompt = finalNegativePrompt || style.negative_prompt;
                    }
                }

                // UI Loading State
                genBtn.disabled = true;
                if (refineBtn) refineBtn.disabled = true;
                genBtn.dataset.originalHtml = genBtn.innerHTML;
                genBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Criando a sua imagem...';

                if (promptInput) promptInput.disabled = true;
                if (styleGrid) {
                    styleGrid.style.pointerEvents = 'none';
                    styleGrid.style.opacity = '0.5';
                }

                generateAiImage(currentAiImageIndex, false, finalPrompt, finalNegativePrompt);
            });
        }

        if (refineBtn) {
            refineBtn.addEventListener('click', refineAiPrompt);
        }

        // v1.11: Listeners para revisão de imagem
        const useBtn = document.getElementById('useImageBtn');
        const discardBtn = document.getElementById('discardImageBtn');
        const cropBtn = document.getElementById('cropImageBtn');
        const applyCropBtn = document.getElementById('applyCropBtn');
        const cancelCropBtn = document.getElementById('cancelCropBtn');

        if (useBtn) useBtn.onclick = useGeneratedImage;
        if (discardBtn) discardBtn.onclick = discardGeneratedImage;
        // v1.23: Use interactive cropper instead of auto-crop
        if (cropBtn) cropBtn.onclick = initializeCropper;
        if (applyCropBtn) applyCropBtn.onclick = applyCrop;
        if (cancelCropBtn) cancelCropBtn.onclick = cancelCrop;
    });

    async function refineAiPrompt() {
        const promptInput = document.getElementById('aiPromptInput');
        const prompt = promptInput.value;
        const refineBtn = document.getElementById('refinePromptBtn');
        const genBtn = document.getElementById('generateImageFromPromptBtn');
        const style = imageStyleData.styles.find(s => s.style_id === selectedStyleId);

        if (!prompt) {
            Swal.fire('Aviso', 'Digite um texto primeiro para que a IA possa melhorá-lo.', 'info');
            return;
        }

        // Desabilitar UI
        refineBtn.disabled = true;
        if (genBtn) genBtn.disabled = true;
        promptInput.disabled = true;

        const originalHtml = refineBtn.innerHTML;
        refineBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Refinando...';

        try {
            const response = await fetch("/gemini/refine-prompt", {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content')
                },
                body: JSON.stringify({
                    prompt: prompt,
                    style_name: style ? style.name : 'Artístico'
                })
            });

            const data = await response.json();

            if (data.success) {
                // Guardar histórico de aprimoramento no slot corrente
                if (currentAiImageIndex !== null && backgroundImages[currentAiImageIndex]) {
                    if (!backgroundImages[currentAiImageIndex].promptRefinementHistory) {
                        backgroundImages[currentAiImageIndex].promptRefinementHistory = [];
                    }
                    backgroundImages[currentAiImageIndex].promptRefinementHistory.push({
                        original: prompt,
                        refined: data.refined_prompt,
                        date: new Date().toISOString()
                    });
                }

                promptInput.value = data.refined_prompt;

                // Efeito visual: piscar verde
                promptInput.classList.add('prompt-refined-success');
                setTimeout(() => {
                    promptInput.classList.remove('prompt-refined-success');
                }, 1500);

                // v1.15: Definir variáveis antes de usar
                const negRow = document.getElementById('aiNegativePromptRow');
                const negInput = document.getElementById('aiNegativePromptInput');

                if (negRow && negInput) {
                    negInput.value = data.negative_prompt;
                }

                // v1.14: Persistir refinamento no estado do slot
                if (currentAiImageIndex !== null && backgroundImages[currentAiImageIndex]) {
                    backgroundImages[currentAiImageIndex].lastPrompt = data.refined_prompt;
                    backgroundImages[currentAiImageIndex].lastNegativePrompt = data.negative_prompt;
                    backgroundImages[currentAiImageIndex].lastStyleId = selectedStyleId;
                }

                log(`Prompt refinado para slot ${currentAiImageIndex} (Português)`);
            } else {
                Swal.fire('Erro', data.error || 'Falha ao refinar prompt.', 'error');
            }
        } catch (error) {
            console.error(error);
            Swal.fire('Erro', 'Conexão falhou ao refinar.', 'error');
        } finally {
            refineBtn.disabled = false;
            if (genBtn) genBtn.disabled = false;
            promptInput.disabled = false;
            refineBtn.innerHTML = originalHtml;
        }
    }


    function formatTimestamp(seconds) {
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        const ms = Math.floor((seconds % 1) * 100);
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}:${ms.toString().padStart(2, '0')}`;
    }

    // v1.27: Fullpage Editor Toggle
    window.toggleFullpageEditor = () => {
        const grid = document.querySelector('.grid');
        if (grid) {
            grid.classList.toggle('wide-mode');
            const isWide = grid.classList.contains('wide-mode');
            const btn = document.getElementById('expandBtn');
            if (btn) {
                btn.innerHTML = isWide ? '<i class="fas fa-compress"></i> Restaurar' : '<i class="fas fa-expand"></i> Expandir';
            }
        }
    };

    // v1.28: Sync First Slot to Static Preview
    // v1.30: Sync First Slot to Static Preview (Robust)
    window.updateStaticPreview = () => {
        const thumbEl = document.getElementById('thumb');
        const previewGrid = document.getElementById('previewGrid');
        if (!thumbEl) return;

        // v1.41: Robust capture of original HTML
        if (!thumbOriginalHTML && thumbEl.innerHTML.includes('id="previewGrid"') && !thumbEl.querySelector('#universalPreviewCanvas')) {
            thumbOriginalHTML = thumbEl.innerHTML;
        }

        // Restore original HTML if it was cleared by generatePreviewPNG
        // v1.100: Ignorar se estiver usando o canvas universal
        if (thumbEl.innerHTML.includes('<img') && !previewGrid && !thumbEl.querySelector('#universalPreviewCanvas')) {
            if (thumbOriginalHTML) {
                thumbEl.innerHTML = thumbOriginalHTML;
            }
        }

        // Cleanup IMEDIATO (Garante que prévia ignore lixo anterior)
        const existingDynamic = thumbEl.querySelector('.dynamic-preview-content');
        if (existingDynamic) existingDynamic.remove();

        // v1.46: Sincronizar textos IMEDIATAMENTE após restauração do HTML ou no início da função
        if (typeof syncAllPreviewTexts === 'function') {
            syncAllPreviewTexts();
        }

        // v1.103: Abortar se o canvas universal estiver ativo (evitar conflitos de DOM)
        if (thumbEl.querySelector('#universalPreviewCanvas')) {
            return;
        }

        // Static background element
        const staticBg = document.getElementById('thumbBackground');
        const previewGridEl = document.getElementById('previewGrid');

        // v1.47: Sempre garantir que a grade de prévia está visível e NO TOPO
        if (previewGridEl) {
            previewGridEl.style.display = 'flex';
            previewGridEl.style.zIndex = '10'; // v3.11: Forçar Z-Index alto
            previewGridEl.style.position = 'relative';

            if (previewGridEl.parentElement) {
                previewGridEl.parentElement.style.display = 'block';
                previewGridEl.parentElement.style.zIndex = '10'; // Reforçar no pai também
                previewGridEl.parentElement.style.position = 'relative';
            }
        }

        if (backgroundImages.length === 0) {
            if (staticBg) staticBg.style.display = 'block';
            if (typeof syncAllPreviewTexts === 'function') syncAllPreviewTexts();
            return;
        }

        const isCaptionsMode = document.querySelector('input[name="backgroundType"][value="video_with_captions"]')?.checked;
        const finalPreviewGrid = document.getElementById('previewGrid');



        // Robust selector for the first slot's visual content
        let slot0Thumb = null;
        if (isCaptionsMode) {
            // v1.70: Select the first *visible* slot (rendered by filter)
            slot0Thumb = document.querySelector('.vertical-image-item:not([style*="display: none"]) .bg-animated-thumb, .vertical-image-item:not([style*="display: none"]) .vertical-image-thumb');
            // Fallback to first if filtering logic is opaque
            if (!slot0Thumb) slot0Thumb = document.querySelector('.vertical-image-item .bg-animated-thumb, .vertical-image-item .vertical-image-thumb');
        } else {
            slot0Thumb = document.querySelector('.image-card[data-index="0"] .image-card-thumb, .image-card-wrapper[data-carousel-index="0"] .image-card-thumb');
        }

        if (slot0Thumb) {
            if (staticBg) staticBg.style.display = 'none';

            const wrapper = document.createElement('div');
            wrapper.className = 'dynamic-preview-content';
            wrapper.style.backgroundColor = '#000000'; // v3.10: Evitar anomalias
            wrapper.style.zIndex = '1'; // Garantir que fique atrás do texto (que será Z=10)
            wrapper.style.position = 'absolute';

            const indexMatch = slot0Thumb.id ? slot0Thumb.id.match(/thumb-(\d+)/) : null;
            const slotIndex = indexMatch ? parseInt(indexMatch[1]) : 0;
            const imgData = backgroundImages[slotIndex];

            const dimensions = getVideoDimensions();
            const canvasAspect = dimensions.width / dimensions.height;

            if (imgData && imgData.useVideo && imgData.videoUrl) {
                const video = document.createElement('video');
                video.src = imgData.videoUrl;
                video.autoplay = true;
                video.loop = true;
                video.muted = true;
                video.playsInline = true;

                video.style.position = 'absolute';
                video.style.left = '50%';
                video.style.top = '50%';

                // v3.03: Aplicar zoom e pan configurado no preview estático
                const zoom = imgData.manualZoom || 1.0;
                const panX = (imgData.manualPanX || 0) * 100;
                const panY = (imgData.manualPanY || 0) * 100;
                // Ordem corrigida: translate (centralização) -> pan -> scale
                video.style.transform = `translate(calc(-50% + ${panX}%), calc(-50% + ${panY}%)) scale(${zoom})`;

                if (canvasAspect < 1) {
                    video.style.width = 'auto';
                    video.style.height = '100%';
                } else {
                    video.style.width = '100%';
                    video.style.height = 'auto';
                }
                wrapper.appendChild(video);
            } else {
                const url = imgData.url || (slot0Thumb.tagName === 'IMG' ? slot0Thumb.src : '');
                if (url) {
                    const bgDiv = document.createElement('div');
                    bgDiv.style.position = 'absolute';
                    bgDiv.style.inset = '0';
                    bgDiv.style.backgroundImage = `url('${url}')`;
                    bgDiv.style.backgroundPosition = 'center center';
                    bgDiv.style.backgroundRepeat = 'no-repeat';
                    bgDiv.style.backgroundSize = 'contain';

                    // v3.03: Aplicar zoom e pan configurado
                    const zoom = imgData.manualZoom || 1.0;
                    const panX = (imgData.manualPanX || 0) * 100;
                    const panY = (imgData.manualPanY || 0) * 100;
                    bgDiv.style.transform = `translate(${panX}%, ${panY}%) scale(${zoom})`;

                    wrapper.appendChild(bgDiv);
                } else {
                    const clone = slot0Thumb.cloneNode(true);
                    clone.style.width = '100%';
                    clone.style.height = '100%';
                    clone.style.position = 'absolute';
                    clone.style.inset = '0';
                    clone.style.borderRadius = '0';
                    wrapper.appendChild(clone);
                }
            }

            if (isCaptionsMode && backgroundImages[0] && backgroundImages[0].caption) {
                const captionOverlay = document.createElement('div');
                const text = backgroundImages[0].caption;
                const isInstrumental = !text || text === 'Instrumental / Gatilho';
                captionOverlay.style.cssText = `
                                    position: absolute; bottom: 12%; left: 5%; right: 5%;
                                    text-align: center; font-size: 16px; font-weight: bold;
                                    color: ${isInstrumental ? '#94a3b8' : '#fff'};
                                    font-style: ${isInstrumental ? 'italic' : 'normal'};
                                    text-shadow: 2px 2px 4px rgba(0,0,0,0.8), -1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000;
                                    z-index: 3; padding: 10px; line-height: 1.2; pointer-events: none;
                                `;
                captionOverlay.textContent = isInstrumental ? 'Instrumental / Gatilho' : text;
                wrapper.appendChild(captionOverlay);
            }
            thumbEl.insertBefore(wrapper, thumbEl.firstChild);
        } else {
            if (staticBg) staticBg.style.display = 'block';
        }
        // v1.42: Ensure all text overlays match current input values
        if (typeof syncAllPreviewTexts === 'function') {
            syncAllPreviewTexts();
        }
    };


    function renderVerticalImagesList(container, countElem, previewContainer) {
        const isCaptionsMode = document.querySelector('input[name="backgroundType"][value="video_with_captions"]')?.checked;
        const countLabel = isCaptionsMode ? ' cena(s) criadas(s)' : ' imagem(ns) selecionada(s)';

        // v1.37: Sync preview after list update
        setTimeout(updateStaticPreview, 50);

        previewContainer.style.display = 'block';

        // v1.60: Filtrar imagens baseado no range da aba ativa (sempre ativo)
        let visibleImages;
        const selectedType = document.querySelector('input[name="backgroundType"]:checked')?.value || 'color';
        const currentRange = modeRanges[selectedType] || { start: 0, end: audioDuration || 100 };
        const rStart = currentRange.start;
        const rEnd = currentRange.end;

        console.log(`[Vertical Filter DEBUG] Modo: ${selectedType}, Alvo: ${rStart.toFixed(2)}s - ${rEnd.toFixed(2)}s`);

        visibleImages = backgroundImages.map((img, originalIndex) => {
            const imgStart = parseFloat(img.startTime || 0);
            const imgDur = parseFloat(img.duration || 0);
            const imgEnd = imgStart + imgDur;
            return { ...img, originalIndex, calculatedStart: imgStart, calculatedEnd: imgEnd };
        }).filter(img => {
            // v2.65: Strict Interval Logic
            // Scene must START within [start, end)
            const sFloor = Math.floor(img.calculatedStart);
            const rangeStartFloor = Math.floor(rStart);
            const rangeEndFloor = Math.floor(rEnd);

            return sFloor >= rangeStartFloor && sFloor < rangeEndFloor;
        });

        // Atualizar contagem para mostrar imagens visíveis vs   total
        if (countElem) {
            countElem.textContent = `${visibleImages.length} de ${backgroundImages.length}`;

            // Garantir que o label de texto esteja correto
            const textNode = countElem.nextSibling;
            if (textNode && textNode.nodeType === Node.TEXT_NODE) {
                textNode.textContent = countLabel;
            }
        }

        // v2.66: Revert to Interval Duration (as requested)
        // "O correto é a duração refletir o intervalo selecionado mesmo"
        const totalVisibleDuration = Math.max(0, rEnd - rStart);

        const displayDur = container.querySelector('.rs-display-duration');
        if (displayDur) {
            displayDur.textContent = formatTime(totalVisibleDuration);
        }

        if (visibleImages.length === 0) {
            container.innerHTML = `
                                <div style="padding:40px;text-align:center;color:#64748b;background:#f8f9fa;border-radius:12px;border:2px dashed #dee2e6;margin:20px 0">
                                    <i class="fas fa-search" style="font-size:24px;margin-bottom:12px;opacity:0.5"></i>
                                    <p style="margin:0;font-size:14px;font-weight:500">Nenhuma cena encontrada neste trecho.</p>
                                    <p style="margin:4px 0 0;font-size:12px;opacity:0.7">Tente ajustar os sliders de início/fim do áudio.</p>
                                </div>
                            `;
            return;
        }

        let html = `
                            <div class="vertical-image-list">
                        `;

        visibleImages.forEach((img, visibleIndex) => {
            const index = img.originalIndex; // Usar índice original para data-index
            const isPlaceholder = !img.file && !img.url;
            const startTime = img.startTime || 0;
            const endTime = startTime + (img.duration || 0);
            const timeRange = `${formatTimestamp(startTime)} - ${formatTimestamp(endTime)}`;

            html += `
                            <div class="vertical-image-item" data-index="${index}">
                                <div class="vertical-image-thumb-wrap">
                                    <div class="vertical-image-number">${index + 1}</div>
                                    <div class="image-loading-overlay" id="loading-${index}"><div class="spinner"></div></div>

                                        <!-- Settings Trigger -->
                                    <button class="slot-settings-trigger" onclick="openSlotSettings(${index})" title="Configurações do Slot">
                                        <i class="fas fa-cog"></i>
                                    </button>

                                    <!-- Settings Modal Overlay -->
                                    <div class="slot-settings-modal" id="slot-settings-${index}">
                                        <div class="slot-settings-title">
                                            <i class="fas fa-cog"></i> Configurações
                                        </div>

                                        <div class="slot-settings-group">
                                            <label class="slot-settings-label">Duração da Transição</label>
                                            <!-- Desktop Slider -->
                                            <div class="slot-settings-slider-wrap slot-settings-duration-desktop">
                                                <input type="range" class="slot-settings-input" id="setting-duration-${index}" min="0.1" max="5.0" step="0.1" value="${img.transitionDuration || 0.5}" oninput="syncDuration(${index}, this.value)">
                                                    <div class="slot-settings-value" id="duration-val-${index}">${img.transitionDuration || 0.5}s</div>
                                            </div>
                                            <!-- Mobile Select -->
                                            <div class="slot-settings-duration-mobile">
                                                <select class="slot-settings-select" id="setting-duration-select-${index}" onchange="syncDuration(${index}, this.value)">
                                                    ${durationOptions.map(d => `<option value="${d.value}" ${parseFloat(img.transitionDuration || 0.5) == d.value ? 'selected' : ''}>${d.label}</option>`).join('')}
                                                    ${!durationOptions.find(d => d.value == (img.transitionDuration || 0.5)) ? `<option value="${img.transitionDuration || 0.5}" selected>${img.transitionDuration || 0.5}s (Atual)</option>` : ''}
                                                </select>
                                            </div>
                                        </div>

                                        <div class="slot-settings-group">
                                            <label class="slot-settings-label">Tipo de Transição</label>
                                            <select class="slot-settings-select" id="setting-transition-${index}">
                                                ${transitionTypes.map(t => `<option value="${t.value}" ${img.transitionType === t.value ? 'selected' : ''}>${t.label}</option>`).join('')}
                                            </select>
                                        </div>

                                        <div class="slot-settings-group">
                                            <label class="slot-settings-label">Alinhamento</label>
                                            <select class="slot-settings-select" id="setting-alignment-${index}">
                                                ${positionOptions.map(p => `<option value="${p.value}" ${img.alignment === p.value ? 'selected' : ''}>${p.label}</option>`).join('')}
                                            </select>
                                        </div>

                                        <div class="slot-settings-actions">
                                            <button class="slot-settings-btn cancel" onclick="closeSlotSettings(${index})">Cancelar</button>
                                            <button class="slot-settings-btn save" onclick="saveSlotSettings(${index})">Salvar</button>
                                        </div>
                                    </div>
                                    <!-- Bg Color Trigger -->
                                    <button class="slot-bgcolor-trigger" onclick="openBgColorModal(${index})" title="Cor de Fundo">
                                        <i class="fas fa-palette"></i>
                                    </button>

                                    <!-- Bg Color Modal -->
                                    <div class="slot-settings-modal" id="slot-bgcolor-${index}">
                                        <div class="slot-settings-title">
                                            <i class="fas fa-palette"></i> Cor de Fundo
                                        </div>

                                        <div class="slot-settings-group" style="border-bottom:none">
                                            <label class="slot-settings-label" style="font-size:14px; margin-bottom:4px">Selecionar Cor(es)</label>
                                            <p style="font-size:11px; color:#d97706; margin-bottom:8px; line-height:1.4" id="bg-anim-note-${index}">
                                                A selecionar apenas uma cor o background será do tipo sólido sem animação.
                                            </p>
                                            <div class="color-swatch-list" id="swatch-list-${index}" data-colors='${JSON.stringify(img.bgColors && img.bgColors.length ? img.bgColors : [img.solidColor || "#000000"])}'>
                                                <!-- Swatches Rendered via JS -->
                                            </div>
                                        </div>
                                        
                                        <div class="slot-settings-group" style="margin-top:5px">
                                            <label class="slot-settings-label" style="font-size:14px">Animações</label>
                                            <select class="slot-settings-select" id="bg-anim-select-${index}" style="padding:10px; font-size:13px" ${(!img.bgColors || img.bgColors.length <= 1) ? 'disabled' : ''}>
                                                <option value="none" ${img.bgAnimation === 'none' ? 'selected' : ''}>Nenhuma</option>
                                                <option value="flow" ${img.bgAnimation === 'flow' ? 'selected' : ''}>Fluxo (Padrão)</option>
                                                <option value="pulse" ${img.bgAnimation === 'pulse' ? 'selected' : ''}>Pulsação</option>
                                                <option value="rotate" ${img.bgAnimation === 'rotate' ? 'selected' : ''}>Rotação</option>
                                                <option value="wind" ${img.bgAnimation === 'wind' ? 'selected' : ''}>Vento</option>
                                                <option value="vertical" ${img.bgAnimation === 'vertical' ? 'selected' : ''}>Vertical</option>
                                                <option value="nebula" ${img.bgAnimation === 'nebula' ? 'selected' : ''}>Nebulosa</option>
                                                <option value="aurora" ${img.bgAnimation === 'aurora' ? 'selected' : ''}>Aurora</option>
                                                <option value="disco" ${img.bgAnimation === 'disco' ? 'selected' : ''}>Disco</option>
                                                <option value="plasma" ${img.bgAnimation === 'plasma' ? 'selected' : ''}>Malha</option>
                                                <option value="mesh" ${img.bgAnimation === 'mesh' ? 'selected' : ''}>Malha</option>
                                                <option value="cyber" ${img.bgAnimation === 'cyber' ? 'selected' : ''}>Cyber</option>
                                                <option value="sunset" ${img.bgAnimation === 'sunset' ? 'selected' : ''}>Pôr do Sol</option>
                                                <option value="ocean" ${img.bgAnimation === 'ocean' ? 'selected' : ''}>Oceano</option>
                                                <option value="fire" ${img.bgAnimation === 'fire' ? 'selected' : ''}>Fogo</option>
                                                <option value="holographic" ${img.bgAnimation === 'holographic' ? 'selected' : ''}>Holográfico</option>
                                                <option value="kaleidoscope" ${img.bgAnimation === 'kaleidoscope' ? 'selected' : ''}>Caleidoscópio</option>
                                                <option value="checker" ${img.bgAnimation === 'checker' ? 'selected' : ''}>Xadrez</option>
                                                <option value="stripes" ${img.bgAnimation === 'stripes' ? 'selected' : ''}>Listras</option>
                                                <option value="wave" ${img.bgAnimation === 'wave' ? 'selected' : ''}>Onda</option>
                                                <option value="spiral" ${img.bgAnimation === 'spiral' ? 'selected' : ''}>Espiral</option>
                                                <option value="glitch" ${img.bgAnimation === 'glitch' ? 'selected' : ''}>Glitch</option>
                                                <option value="radar" ${img.bgAnimation === 'radar' ? 'selected' : ''}>Radar</option>
                                                <option value="focus" ${img.bgAnimation === 'focus' ? 'selected' : ''}>Foco</option>
                                                <option value="shimmer" ${img.bgAnimation === 'shimmer' ? 'selected' : ''}>Brilho</option>
                                                <option value="bounce" ${img.bgAnimation === 'bounce' ? 'selected' : ''}>Salto</option>
                                                <option value="random" ${img.bgAnimation === 'random' ? 'selected' : ''}>Randômico</option>
                                            </select>
                                        </div>

                                        <div class="slot-settings-actions">
                                            <button class="slot-settings-btn cancel" onclick="closeBgColorModal(${index})">Cancelar</button>
                                            <button class="slot-settings-btn save" onclick="saveBgColorModal(${index})">Salvar</button>
                                        </div>
                                    </div>

                                    ${(() => {
                    if (img.useSolidBg) {
                        const colors = img.bgColors && img.bgColors.length ? img.bgColors : [img.solidColor || '#F3F4F6'];
                        if (colors.length > 1) {
                            const animType = img.bgAnimation || 'flow';
                            let animClass = 'bg-anim-' + animType;

                            // Gradient Logic Defaults
                            let gradient = `linear-gradient(45deg, ${colors.join(', ')})`;
                            let bgSize = '300% 300%';
                            let animDuration = '5s';
                            let animTiming = 'ease';

                            // Custom overrides for specific types
                            if (['rotate', 'plasma', 'radar', 'kaleidoscope', 'spiral', 'disco'].includes(animType)) {
                                gradient = `conic-gradient(from 0deg, ${colors.join(', ')}, ${colors[0]})`;
                                bgSize = '100% 100%';
                            }
                            else if (['pulse', 'focus', 'shimmer', 'nebula'].includes(animType)) {
                                gradient = `radial-gradient(circle at center, ${colors.join(', ')})`;
                                bgSize = '150% 150%';
                            }
                            else if (['vertical', 'aurora', 'sunset', 'ocean', 'bounce', 'fire'].includes(animType)) {
                                gradient = `linear-gradient(180deg, ${colors.join(', ')})`;
                                bgSize = '100% 200%';
                            }
                            else if (['wind', 'stripes', 'wave', 'glitch', 'holographic'].includes(animType)) {
                                gradient = `linear-gradient(90deg, ${colors.join(', ')})`;
                                bgSize = '200% 100%';
                            }
                            else if (animType === 'random') {
                                // Random fallback
                                animClass = 'bg-anim-flow';
                            }

                            let style = `background: ${gradient}; background-size: ${bgSize}; animation: ${animClass} ${animDuration} ${animTiming} infinite;`;

                            // Use inner wrapper for rotation to work correctly
                            return `<div class="bg-animated-thumb"><div class="bg-anim-inner" style="${style}"></div></div>`;
                        } else {
                            return `<div class="vertical-image-thumb" style="background-colo                                r: ${colors[0]}; width:100%; height:100%; display:flex; align-items:center; justify-content:center; border-radius: 26px; overflow: hidden; position: absolute; inset: 0; z-index: 0;">
                                                    <i class="fas fa-paint-roller" style="color:rgba(255,255,255,0.2); font-size:24px"></i>
                                                 </div>`;
                        }
                    } else {
                        return isPlaceholder ? `
                                                <img src="/images/icon-image-slot.svg" class="vertical-image-slot-icon">
                                            ` : `
                                            <div style="position:relative; width:100%; height:100%">
                                                ${(() => {
                            const zoom = img.manualZoom || 1.0;
                            const panX = (img.manualPanX || 0) * 100;
                            const panY = (img.manualPanY || 0) * 100;
                            const transformStyle = `transform: translate(${panX}%, ${panY}%) scale(${zoom}); transition: transform 0.2s;`;

                            if (img.useVideo) {
                                const videoTransform = `transform: translate(calc(-50% + ${panX}%), calc(-50% + ${panY}%)) scale(${zoom}); transition: transform 0.2s;`;
                                return `<video src="${img.videoUrl}" autoplay loop muted playsinline class="vertical-image-thumb" style="position:absolute; left:50%; top:50%; width:100%; height:100%; object-fit:cover; border-radius:inherit; ${videoTransform}"></video>`;
                            } else if (isPlaceholder) {
                                return `<div class="vertical-image-thumb" id="thumb-${index}" style="position:absolute; inset:0; display:flex; align-items:center; justify-content:center; background:#f1f5f9; color:#94a3b8;">
                                                            <i class="fas fa-video" style="font-size:24px; opacity:0.7"></i>
                                                        </div>`;
                            } else {
                                return `<div class="vertical-image-thumb" id="thumb-${index}" style="background-image: url('${img.url}'); position:absolute; inset:0; background-size: contain; background-repeat: no-repeat; background-position:center; width:100%; height:100%; ${transformStyle}"></div>`;
                            }
                        })()}
                                                 <!-- v3.06: Badge de Duração -->
                                                <div class="scene-time-badge" style="position:absolute; bottom:8px; left:50%; transform:translateX(-50%); width:max-content; z-index:10; background:rgba(255,255,255,0.9); backdrop-filter:blur(4px);">
                                                    <i class="fas fa-clock" style="font-size:9px; color:var(--muted)"></i>
                                                    <span style="font-size:10px; font-weight:700; color:#333">${timeRange}</span>
                                                </div>
                                                ${img.isAnimating ? `
                                                        <div class="animation-loading-overlay" style="position:absolute; inset:0; background:rgba(0,0,0,0.5); display:flex; flex-direction:column; align-items:center; justify-content:center; z-index:5; border-radius:inherit">
                                                            <i class="fas fa-circle-notch fa-spin" style="color:white; font-size:32px"></i>
                                                            <span style="color:white; font-size:10px; font-weight:bold; margin-top:8px; text-shadow:0 1px 2px rgba(0,0,0,0.5)">ANIMANDO...</span>
                                                        </div>
                                                    ` : ''}
                                                ${img.useVideo ? `
                                                        <div class="video-indicator-badge" style="position:absolute; top:8px; right:8px; background:rgba(59,130,246,0.9); color:white; padding:4px 8px; border-radius:12px; font-size:10px; font-weight:bold; display:flex; align-items:center; gap:4px; z-index:2; box-shadow: 0 2px 4px rgba(0,0,0,0.2)">
                                                            <i class="fas fa-play" style="font-size:8px"></i> IA VIDEO
                                                        </div>
                                                    ` : ''}
                                            </div>
                                            `;
                    }
                })()}

                                    <div class="slot-menu-container">
                                        <button type="button" class="slot-menu-trigger" onclick="toggleSlotMenu(event, ${index})">
                                            <i class="fas fa-ellipsis-v"></i>
                                        </button>
                                        <div class="slot-menu-dropdown" id="slot-menu-${index}">
                                            <button type="button" class="slot-menu-item primary" onclick="openPromptModal(${index})">
                                                <span class="slot-menu-label">Gerar</span>
                                                <div class="slot-menu-icon-wrap">
                                                    <img src="/images/icon-new-image.svg" alt="Novo">
                                                </div>
                                            </button>
                                            <button type="button" class="slot-menu-item" onclick="openHistoryModal(${index})" title="Materiais">
                                                <span class="slot-menu-label">Materiais</span>
                                                <div class="slot-menu-icon-wrap">
                                                    <img src="/images/icon-all-images.svg" alt="Materiais">
                                                </div>
                                            </button>
                                            <div class="slot-menu-divider" style="width:100%; opacity:0"></div>
                                            <button type="button" class="slot-menu-item" onclick="document.getElementById('slot-file-${index}').click()">
                                                <span class="slot-menu-label">Upload</span>
                                                <div class="slot-menu-icon-wrap">
                                                    <img src="/images/icon-find-image.svg" alt="Buscar">
                                                </div>
                                            </button>
                                            <input type="file" id="slot-file-${index}" style="display:none" accept="image/*,video/mp4" onchange="handleSlotFileUpload(this, ${index})">
                                                <button type="button" class="slot-menu-item" onclick="${img.isAnimating ? 'event.stopPropagation()' : `animateSlotImage(${index})`}" ${img.isAnimating ? 'disabled' : ''} style="${img.isAnimating ? 'opacity:0.5; cursor:not-allowed; filter:grayscale(1)' : ''}">
                                                    <span class="slot-menu-label">${img.isAnimating ? 'Gravando...' : 'Animar'}</span>
                                                    <div class="slot-menu-icon-wrap">
                                                        <img src="/images/icon-animate-image.svg" alt="Animar">
                                                    </div>
                                                </button>
                                                <div class="slot-menu-divider" style="width:100%; opacity:0"></div>
                                                <button type="button" class="slot-menu-item blue" onclick="openCopySlotModal(${index})">
                                                    <span class="slot-menu-label">Copiar</span>
                                                    <div class="slot-menu-icon-wrap">
                                                        <img src="/images/icon-copiar-colar.svg" alt="Copiar">
                                                    </div>
                                                </button>
                                        </div>
                                    </div>
                <div class="vertical-image-header">
                    ${img.isSplitChild ? `
                        <button type="button" class="slot-split-btn" onclick="removeWithRestoration(${index}, 'image')" title="Remover parte" style="border-color:#fecaca; margin-right:4px">
                            <i class="fas fa-trash" style="color:#ef4444; font-size:12px"></i>
                        </button>
                    ` : ''}
                    ${(img.duration || 0) >= 10 ? `
                                            <button type="button" class="slot-split-btn" onclick="splitSlot(${index})" title="Dividir cena ao meio">
                                                <img src="/images/icon-division.svg" alt="Dividir">
                                            </button>
                                        ` : ''}
                    <div class="vertical-image-duration">${timeRange}</div>
                </div>
                                </div>

                <div class="vertical-image-info" style="display:flex;flex-direction:column;gap:8px;padding:12px">
                    ${isCaptionsMode ? `
                                        <div class="vertical-image-caption-box" style="margin-top:4px">
                                            <textarea style="width:100%;border:none;background:transparent;font-size:13px;line-height:1.4;resize:none;padding:5px 0 0 0;outline:none;font-family:inherit;min-height:30px;overflow:hidden"
                                                rows="1" placeholder="Digite a legenda aqui..."
                                                oninput="autoResizeTextarea(this)"
                                                onchange="updateCaptionDataBySlot(${index}, 'text', this.value)">${img.caption && img.caption !== INSTRUMENTAL_PLACEHOLDER ? img.caption : ''}</textarea>
                                        </div>
                                    ` : `
                                        <div class="vertical-image-caption-box">
                                            <div class="vertical-image-caption" style="${!img.caption || img.caption === INSTRUMENTAL_PLACEHOLDER ? 'color:#94a3b8; font-style:italic' : ''}">
                                                ${img.caption && img.caption !== INSTRUMENTAL_PLACEHOLDER ? img.caption : '<i>Instrumental / Gatilho</i>'}
                                            </div>
                                        </div>
                                    `}
                </div>
                            </div>
                `;
        });

        html += `</div>`;
        container.innerHTML = html;

        // v2.36: Auto-resize all rendered textareas
        container.querySelectorAll('textarea').forEach(tx => autoResizeTextarea(tx));


        // Adicionar listener para o botão global
        document.getElementById('generateAllAiImagesBtn')?.addEventListener('click', generateAllAiImages);

        // Atualizar preview estático
        setTimeout(updateStaticPreview, 100);
    }

    window.handleSlotFileUpload = (input, index) => {
        if (input.files && input.files[0]) {
            const file = input.files[0];

            // v2.45 Support Video Upload
            if (file.type === 'video/mp4') {
                const videoUrl = URL.createObjectURL(file);
                backgroundImages[index].videoUrl = videoUrl;
                backgroundImages[index].url = videoUrl; // Using video as thumb
                backgroundImages[index].file = file;
                backgroundImages[index].useVideo = true;
                backgroundImages[index].useSolidBg = false;

                // v2.48: Add to materials (history)
                if (!backgroundImages[index].generatedHistory) backgroundImages[index].generatedHistory = [];
                backgroundImages[index].generatedHistory.push(videoUrl);

                renderImagesList();
            } else {
                const reader = new FileReader();
                reader.onload = (e) => {
                    backgroundImages[index].url = e.target.result;
                    backgroundImages[index].file = file;
                    backgroundImages[index].useVideo = false;
                    backgroundImages[index].useSolidBg = false;

                    // v2.48: Add to materials (history)
                    if (!backgroundImages[index].generatedHistory) backgroundImages[index].generatedHistory = [];
                    backgroundImages[index].generatedHistory.push(e.target.result);

                    renderImagesList();
                };
                reader.readAsDataURL(file);
            }
        }
    };


    async function generateAiImage(index, useVerse, customPrompt = null, negativePrompt = null) {
        const loading = document.getElementById(`loading - ${index} `);
        const thumb = document.getElementById(`thumb - ${index} `);

        if (loading) loading.classList.add('active');

        try {
            const body = {
                index: index,
                verse: useVerse ? backgroundImages[index].caption : null,
                prompt: customPrompt
            };

            if (negativePrompt) {
                body.negative_prompt = negativePrompt;
            }

            console.log('Sending to backend:', body);

            const response = await fetch("/gemini/generate-image", {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content')
                },
                body: JSON.stringify(body)
            });

            const data = await response.json();

            // Mock para demonstração se a API ainda não gerar imagem real
            if (data.error && data.error.includes('501')) {
                setTimeout(() => {
                    if (loading) loading.classList.remove('active');
                    const mockUrl = `https://picsum.photos/seed/${Math.random()}/1024/1024`;
                    backgroundImages[index].url = mockUrl;
                    backgroundImages[index].useSolidBg = false;
                    if (thumb) thumb.src = mockUrl;

                    // Salvar no histórico
                    if (!backgroundImages[index].generatedHistory) backgroundImages[index].generatedHistory = [];
                    backgroundImages[index].generatedHistory.push(mockUrl);
                    // Finalizar UI e fechar modal
                    finishGenerateImageUI();
                    renderImagesList();
                }, 2000);
                return;
            }

            if (data.success && data.imageUrl) {
                // v1.24: History is now saved in useGeneratedImage() to capture cropped images
                // Show review modal
                showImageReviewModal(data.imageUrl, index);
            } else {
                // Se o backend enviou detalhes da recusa da IA
                if (data.detalhes) {
                    Swal.fire({
                        title: 'IA Recusou a Geração',
                        html: `
                                            <div style="text-align:left; font-size:14px">
                                                <p>O Gemini decidiu não gerar esta imagem e explicou o motivo:</p>
                                                <blockquote style="border-left:4px solid #d97706; padding-left:10px; margin:10px 0; color:#666">
                                                    "${data.detalhes}"
                                                </blockquote>
                                                <p>Podemos tentar uma <strong>abordagem alternativa</strong> mais adequada e poética?</p>
                                            </div>
                                        `,
                        icon: 'warning',
                        showCancelButton: true,
                        confirmButtonText: '<i class="fas fa-magic"></i> Sim, melhorar com IA!',
                        cancelButtonText: 'Cancelar',
                        confirmButtonColor: '#d97706',
                    }).then((result) => {
                        if (result.isConfirmed) {
                            refineAiPrompt();
                        }
                    });
                } else {
                    Swal.fire('Erro', data.error || 'Falha ao gerar imagem.', 'error');
                }
                resetGenerateImageUI();
            }
        } catch (error) {
            console.error(error);
            Swal.fire('Erro', 'Falha na conexão ao gerar imagem.', 'error');
            resetGenerateImageUI();
        } finally {
            if (loading) loading.classList.remove('active');
        }
    }

    let pendingAiImageData = null;

    function showImageReviewModal(imageUrl, index) {
        const reviewModal = document.getElementById('imageReviewModal');
        const reviewImg = document.getElementById('reviewImagePreview');
        const cropWarning = document.getElementById('cropWarning');
        const cropBtn = document.getElementById('cropImageBtn');

        if (reviewModal && reviewImg) {
            pendingAiImageData = { url: imageUrl, index: index };
            reviewImg.src = imageUrl;

            // v1.22: Show warning for cinematic style or always show crop button
            // Check if selected style contains 'cinemat' (case-insensitive)
            const style = imageStyleData.styles.find(s => s.style_id === selectedStyleId);
            const isCinematic = style && style.name.toLowerCase().includes('cinemat');

            if (cropWarning) {
                cropWarning.style.display = isCinematic ? 'block' : 'none';
            }

            // Reset crop button state
            if (cropBtn) {
                cropBtn.disabled = false;
                cropBtn.innerHTML = '<i class="fas fa-crop-alt"></i> Recortar Bordas Pretas';
                cropBtn.style.background = '#3b82f6';
            }

            reviewModal.style.display = 'flex';
        }
    }

    function useGeneratedImage() {
        if (!pendingAiImageData) return;
        const { url, index } = pendingAiImageData;
        backgroundImages[index].url = url;
        backgroundImages[index].useSolidBg = false;
        // v2.48: Reset video state when applying AI image
        backgroundImages[index].useVideo = false;
        backgroundImages[index].videoUrl = null; const thumb = document.getElementById(`thumb-${index}`);
        if (thumb) thumb.src = url;

        // v1.24: Save to history when user confirms (captures cropped images)
        if (!backgroundImages[index].generatedHistory) backgroundImages[index].generatedHistory = [];
        backgroundImages[index].generatedHistory.push(url);

        document.getElementById('imageReviewModal').style.display = 'none';
        closePromptModal();
        renderImagesList();
        Swal.fire({ title: 'Sucesso!', text: 'Imagem aplicada.', icon: 'success', timer: 1500, showConfirmButton: false });
        pendingAiImageData = null;
        resetGenerateImageUI();
    }

    function discardGeneratedImage() {
        if (document.getElementById('imageReviewModal')) {
            document.getElementById('imageReviewModal').style.display = 'none';
        }
        // v1.22: Reset crop warning visibility
        const cropWarning = document.getElementById('cropWarning');
        if (cropWarning) cropWarning.style.display = 'none';

        pendingAiImageData = null;
        resetGenerateImageUI();
    }

    // v1.23: Interactive cropper using Cropper.js
    let cropperInstance = null;
    let originalImageSrc = null;

    function initializeCropper() {
        const reviewImg = document.getElementById('reviewImagePreview');
        if (!reviewImg || !reviewImg.src) return;

        // Save original image source for cancel
        originalImageSrc = reviewImg.src;

        // Check if Cropper.js is available
        if (typeof Cropper === 'undefined') {
            Swal.fire('Erro', 'Biblioteca de recorte não carregada. Recarregue a página.', 'error');
            return;
        }

        // Destroy existing cropper if any
        if (cropperInstance) {
            cropperInstance.destroy();
            cropperInstance = null;
        }

        // UI: Switch to crop mode
        const cropBtnNormal = document.getElementById('cropButtonsNormal');
        const cropBtnActive = document.getElementById('cropButtonsActive');
        const cropInstructions = document.getElementById('cropperInstructions');
        const reviewTitle = document.getElementById('reviewModalTitle');
        const useBtn = document.getElementById('useImageBtn');
        const discardBtn = document.getElementById('discardImageBtn');

        if (cropBtnNormal) cropBtnNormal.style.display = 'none';
        if (cropBtnActive) cropBtnActive.style.display = 'flex';
        if (cropInstructions) cropInstructions.style.display = 'block';
        if (reviewTitle) reviewTitle.textContent = 'Recortar Imagem';
        if (useBtn) useBtn.style.display = 'none';
        if (discardBtn) discardBtn.style.display = 'none';

        // Remove object-fit for cropper to work properly
        reviewImg.style.objectFit = 'unset';
        reviewImg.style.maxWidth = '100%';
        reviewImg.style.maxHeight = '400px';

        // Initialize Cropper.js
        cropperInstance = new Cropper(reviewImg, {
            aspectRatio: 1, // 1:1 for square images
            viewMode: 1,    // Restrict crop box within image
            dragMode: 'move', // Move image
            autoCropArea: 0.85, // Initial crop area 85%
            restore: false,
            guides: true,
            center: true,
            highlight: true,
            cropBoxMovable: true,
            cropBoxResizable: true,
            toggleDragModeOnDblclick: false,
            background: true,
            responsive: true,
            ready: function () {
                log('Cropper initialized successfully');
            }
        });
    }

    function applyCrop() {
        if (!cropperInstance) {
            Swal.fire('Erro', 'Cropper não inicializado.', 'error');
            return;
        }

        // Get cropped canvas
        // v1.25: Don't force fixed size to avoid upscaling blur. Use natural resolution of the crop.
        const canvas = cropperInstance.getCroppedCanvas({
            imageSmoothingEnabled: true,
            imageSmoothingQuality: 'high'
        });

        if (canvas) {
            const croppedDataUrl = canvas.toDataURL('image/png');
            const reviewImg = document.getElementById('reviewImagePreview');

            // Destroy cropper first
            cropperInstance.destroy();
            cropperInstance = null;

            // Update image
            if (reviewImg) {
                reviewImg.src = croppedDataUrl;
                reviewImg.style.objectFit = 'contain';
            }

            // Update pending data
            if (pendingAiImageData) {
                pendingAiImageData.url = croppedDataUrl;
            }

            // Reset UI to normal mode
            exitCropMode();

            // Hide warning
            const cropWarning = document.getElementById('cropWarning');
            if (cropWarning) cropWarning.style.display = 'none';

            Swal.fire({ title: 'Recortado!', text: 'Imagem cortada com sucesso.', icon: 'success', timer: 1500, showConfirmButton: false });
            log('Image cropped and applied');
        }
    }

    function cancelCrop() {
        if (cropperInstance) {
            cropperInstance.destroy();
            cropperInstance = null;
        }

        // Restore original image
        const reviewImg = document.getElementById('reviewImagePreview');
        if (reviewImg && originalImageSrc) {
            reviewImg.src = originalImageSrc;
            reviewImg.style.objectFit = 'contain';
        }

        // Reset UI
        exitCropMode();
    }

    function exitCropMode() {
        const cropBtnNormal = document.getElementById('cropButtonsNormal');
        const cropBtnActive = document.getElementById('cropButtonsActive');
        const cropInstructions = document.getElementById('cropperInstructions');
        const reviewTitle = document.getElementById('reviewModalTitle');
        const useBtn = document.getElementById('useImageBtn');
        const discardBtn = document.getElementById('discardImageBtn');

        if (cropBtnNormal) cropBtnNormal.style.display = 'block';
        if (cropBtnActive) cropBtnActive.style.display = 'none';
        if (cropInstructions) cropInstructions.style.display = 'none';
        if (reviewTitle) reviewTitle.textContent = 'Gostou desta arte?';
        if (useBtn) useBtn.style.display = 'block';
        if (discardBtn) discardBtn.style.display = 'block';
    }

    function resetGenerateImageUI() {
        const genBtn = document.getElementById('generateImageFromPromptBtn');
        const promptInput = document.getElementById('aiPromptInput');
        const refineBtn = document.getElementById('refinePromptBtn');
        const styleGrid = document.getElementById('styleGrid');

        if (genBtn) {
            genBtn.disabled = false;
            if (genBtn.dataset.originalHtml) {
                genBtn.innerHTML = genBtn.dataset.originalHtml;
            }
        }
        if (promptInput) promptInput.disabled = false;
        if (refineBtn) refineBtn.disabled = false;
        if (styleGrid) {
            styleGrid.style.pointerEvents = 'auto';
            styleGrid.style.opacity = '1';
        }
    }

    function closePromptModal() {
        const modal = document.getElementById('promptModal');
        modal.style.display = 'none';
        resetGenerateImageUI();
    }

    window.generateAiImage = generateAiImage;

    async function generateAllAiImages() {
        Swal.fire({
            title: 'Gerar todas as imagens?',
            text: "Isso usará a inteligência artificial para ler cada verso e criar uma imagem correspondente.",
            icon: 'question',
            showCancelButton: true,
            confirmButtonColor: '#d97706',
            confirmButtonText: 'Sim, gerar tudo!',
            cancelButtonText: 'Agora não'
        }).then(async (result) => {
            if (result.isConfirmed) {
                for (let i = 0; i < backgroundImages.length; i++) {
                    await generateAiImage(i, true);
                }
                Swal.fire('Concluído!', 'Todas as imagens foram processadas pela IA.', 'success');
            }
        });
    }

    window.downloadAsset = async (url) => {
        try {
            const response = await fetch(url);
            const blob = await response.blob();
            const blobUrl = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = blobUrl;
            a.download = url.split('/').pop();
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(blobUrl);
        } catch (e) {
            console.error('Download failed:', e);
            window.open(url, '_blank');
        }
    };

    window.openHistoryModal = (index) => {
        const history = backgroundImages[index].generatedHistory || [];
        const grid = document.getElementById('aiImageHistoryGrid');
        grid.innerHTML = '';
        if (history.length === 0) {
            grid.innerHTML = '<div style="grid-column: 1/-1; text-align:center; padding: 20px; color: #6b7280">Nenhum material gerado anteriormente para este verso.</div>';
        } else {
            history.forEach(url => {
                const isVideo = url.toLowerCase().endsWith('.mp4');
                const imgWrap = document.createElement('div');
                imgWrap.className = 'history-item-wrap';
                imgWrap.style.cssText = "position:relative; border-radius:12px; overflow:hidden; border:2px solid transparent; transition: all 0.2s; background:#000; box-shadow: 0 4px 6px rgba(0,0,0,0.1)";

                if (isVideo) {
                    imgWrap.innerHTML = `
                            <div class="thumb-preview-area" onclick="previewHistoryVideo('${url}', ${index})" style="width:100%; aspect-ratio:1/1; cursor:pointer">
                                <video src="${url}" style="width:100%; height:100%; object-fit:cover; opacity:0.8"></video>
                                <div style="position:absolute; inset:0; display:flex; align-items:center; justify-content:center; flex-direction:column; gap:8px">
                                    <div style="background:none; border:none; display:flex; align-items:center; justify-content:center; transform: scale(1); transition: transform 0.2s">
                                        <i class="fas fa-play-circle" style="color:white; font-size:42px; text-shadow: 0 4px 8px rgba(0,0,0,0.5)"></i>
                                    </div>
                                    <span style="color:white; font-size:10px; font-weight:bold; text-transform:uppercase; pointer-events:none">Vídeo IA</span>
                                </div>
                            </div>
                        `;
                } else {
                    imgWrap.innerHTML = `<img src="${url}" onclick="previewHistoryImage('${url}')" style="width:100%; aspect-ratio:1/1; object-fit:cover; cursor:pointer">`;
                }

                // Botões de Ação Overlay
                const actionOverlay = document.createElement('div');
                actionOverlay.style.cssText = "position:absolute; bottom:0; left:0; right:0; background:linear-gradient(transparent, rgba(0,0,0,0.9)); padding:8px; display:flex; gap:6px; align-items:center; justify-content:space-between; z-index:10";

                actionOverlay.innerHTML = `
                        <button type="button" title="Baixar" onclick="downloadAsset('${url}')" style="background:rgba(255,255,255,0.1); border:none; color:white; width:28px; height:28px; border-radius:6px; cursor:pointer; display:flex; align-items:center; justify-content:center; backdrop-filter:blur(4px)">
                            <i class="fas fa-download" style="font-size:12px"></i>
                        </button>
                        <button type="button" onclick="applyAssetToSlot('${url}', ${index}, ${isVideo})" style="background:#3b82f6; border:none; color:white; flex:1; height:28px; border-radius:6px; cursor:pointer; font-size:11px; font-weight:700; text-transform:uppercase; display:flex; align-items:center; justify-content:center">
                            Usar
                        </button>
                    `;

                imgWrap.appendChild(actionOverlay);
                grid.appendChild(imgWrap);
            });
        }
        document.getElementById('historyModal').style.display = 'flex';
    };

    window.applyAssetToSlot = (url, index, isVideo) => {
        backgroundImages[index].url = url;
        backgroundImages[index].useSolidBg = false;
        if (isVideo) {
            backgroundImages[index].videoUrl = url;
            backgroundImages[index].useVideo = true;
        } else {
            backgroundImages[index].useVideo = false;
        }
        renderImagesList();
        updateStaticPreview();
        document.getElementById('historyModal').style.display = 'none';
    };

    window.previewHistoryImage = (url) => {
        Swal.fire({
            title: 'Visualizar Imagem IA',
            imageUrl: url,
            imageAlt: 'Imagem Gerada',
            showCloseButton: true,
            showConfirmButton: false,
            width: 'auto',
            maxWidth: '90%',
            background: '#111827',
            color: '#fff',
            padding: '20px'
        });
    };

    window.previewHistoryVideo = (url, index) => {
        Swal.fire({
            title: 'Revisar Vídeo IA',
            html: `<video src="${url}" id="previewVideoPlayer" controls autoplay loop style="width:100%; border-radius:12px; box-shadow: 0 10px 25px rgba(0,0,0,0.5)"></video>`,
            showCloseButton: true,
            showConfirmButton: true,
            confirmButtonText: '<i class="fas fa-check"></i> Usar este Vídeo',
            confirmButtonColor: '#3b82f6',
            width: '600px',
            background: '#111827',
            color: '#fff',
            padding: '20px'
        }).then((result) => {
            if (result.isConfirmed) {
                backgroundImages[index].url = url;
                backgroundImages[index].videoUrl = url;
                backgroundImages[index].useVideo = true;
                backgroundImages[index].useSolidBg = false;
                renderImagesList();
                updateStaticPreview();
                document.getElementById('historyModal').style.display = 'none';
            }
        });
    };

    // v1.24: Copy slot configuration to another slot
    window.openCopySlotModal = (sourceIndex) => {
        const sourceImg = backgroundImages[sourceIndex];
        const isPlaceholder = !sourceImg.file && (!sourceImg.url || sourceImg.url.includes('placeholder'));

        if (isPlaceholder) {
            Swal.fire('Aviso', 'Este slot não possui imagem para copiar.', 'warning');
            return;
        }

        // Build target slot options
        let optionsHtml = '';
        backgroundImages.forEach((img, idx) => {
            if (idx !== sourceIndex) {
                const isDestPlaceholder = !img.file && (!img.url || img.url.includes('placeholder'));
                const timeRange = formatTimestamp(img.startTime || 0) + ' - ' + formatTimestamp((img.startTime || 0) + (img.duration || 0));
                optionsHtml += `<option value="${idx}">Slot ${idx + 1} (${timeRange})${isDestPlaceholder ? ' - Vazio' : ''}</option>`;
            }
        });

        Swal.fire({
            title: 'Copiar Configuração',
            html: `
                                <div style="text-align:left; margin-bottom:15px">
                                    <p style="margin-bottom:10px">Copiar imagem e configurações do <strong>Slot ${sourceIndex + 1}</strong> para:</p>
                                    <select id="targetSlotSelect" style="width:100%; padding:10px; border-radius:8px; border:1px solid #e5e7eb; font-size:14px">
                                        <option value="">Selecione o slot de destino...</option>
                                        <option value="all">-- Todos os slots --</option>
                                        ${optionsHtml}
                                    </select>
                                </div>
                                <div style="background:#f0f9ff; border:1px solid #0ea5e9; border-radius:8px; padding:10px; font-size:13px; color:#0369a1">
                                    <i class="fas fa-info-circle"></i> Será copiada apenas a imagem. Prompts e materiais não são copiados.
                                </div>
                            `,
            showCancelButton: true,
            confirmButtonText: '<i class="fas fa-copy"></i> Copiar',
            cancelButtonText: 'Cancelar',
            confirmButtonColor: '#3b82f6',
            preConfirm: () => {
                const targetValue = document.getElementById('targetSlotSelect').value;
                if (!targetValue) {
                    Swal.showValidationMessage('Selecione um slot de destino');
                    return false;
                }
                return targetValue;
            }
        }).then((result) => {
            if (result.isConfirmed) {
                copySlotConfiguration(sourceIndex, result.value);
            }
        });
    };

    function copySlotConfiguration(sourceIndex, target) {
        const source = backgroundImages[sourceIndex];
        const selectedType = document.querySelector('input[name="backgroundType"]:checked')?.value || 'color';

        if (target === 'all') {
            // Copy to all slots
            let copiedCount = 0;
            backgroundImages.forEach((img, idx) => {
                if (idx !== sourceIndex) {
                    backgroundImages[idx].url = source.url;
                    backgroundImages[idx].file = source.file;
                    backgroundImages[idx].useSolidBg = false;
                    copiedCount++;
                }
            });
            renderImagesList();
            if (selectedType === 'video_with_captions') {
                const cont = document.getElementById('backgroundCaptionsContainer');
                renderRangeMarkers(cont);
            }
            Swal.fire('Copiado!', `Imagem copiada para ${copiedCount} slots.`, 'success');
        } else {
            // Copy to specific slot
            const targetIndex = parseInt(target);
            backgroundImages[targetIndex].url = source.url;
            backgroundImages[targetIndex].file = source.file;
            backgroundImages[targetIndex].useSolidBg = false;
            renderImagesList();
            if (selectedType === 'video_with_captions') {
                const cont = document.getElementById('backgroundCaptionsContainer');
                renderRangeMarkers(cont);
            }
            Swal.fire('Copiado!', `Imagem copiada para o Slot ${targetIndex + 1}.`, 'success');
        }
    }

    // v1.25: Slot menu toggle logic
    // v1.26: Slot Settings Modal Logic
    window.openSlotSettings = (index) => {
        const modal = document.getElementById(`slot-settings-${index}`);
        if (modal) {
            modal.classList.add('active');
        }
    };

    window.closeSlotSettings = (index) => {
        const modal = document.getElementById(`slot-settings-${index}`);
        if (modal) {
            modal.classList.remove('active');
        }
    };

    window.saveSlotSettings = (index) => {
        // Read from slider since it's synced
        const duration = parseFloat(document.getElementById(`setting-duration-${index}`).value);
        const transition = document.getElementById(`setting-transition-${index}`).value;
        const alignment = document.getElementById(`setting-alignment-${index}`).value;

        backgroundImages[index].transitionDuration = duration;
        backgroundImages[index].transitionType = transition;
        backgroundImages[index].alignment = alignment;

        closeSlotSettings(index);
        renderImagesList();
        Swal.fire({
            toast: true,
            position: 'top-end',
            icon: 'success',
            title: 'Configurações salvas',
            showConfirmButton: false,
            timer: 1500
        });
    };

    window.syncDuration = (index, val) => {
        const slider = document.getElementById(`setting-duration-${index}`);
        const display = document.getElementById(`duration-val-${index}`);
        const select = document.getElementById(`setting-duration-select-${index}`);

        if (slider && slider.value != val) slider.value = val;
        if (display) display.textContent = val + 's';
        if (select && select.value != val) select.value = val;
    };

    // v1.27: Background Color Logic
    window.openBgColorModal = (index) => {
        const modal = document.getElementById(`slot-bgcolor-${index}`);
        if (modal) {
            modal.classList.add('active');
            renderColorSwatches(index);
        }
    };

    // v2.98: Alignment Modal Logic
    let currentAlignSlotIndex = null;

    window.openAlignmentModal = (index) => {
        currentAlignSlotIndex = index;
        const modal = document.getElementById('alignmentModal');
        if (!modal) return;

        const previewImg = document.getElementById('alignmentPreviewImg');
        const image = backgroundImages[index];

        if (image) {
            previewImg.src = image.url;
            modal.style.display = 'flex';

            // v2.99: Atualizar UI de zoom inicial
            if (typeof updateZoomUI === 'function') updateZoomUI();

            // v3.01: Iniciar Pan
            initPanEventListeners();
        }
    };

    let zoomInterval = null;

    window.startZoomTimer = (delta) => {
        if (zoomInterval) clearInterval(zoomInterval);
        changeManualZoom(delta); // Executar imediatamente uma vez
        zoomInterval = setInterval(() => {
            changeManualZoom(delta);
        }, 100);
    };

    window.stopZoomTimer = () => {
        if (zoomInterval) clearInterval(zoomInterval);
        zoomInterval = null;
    };

    window.changeManualZoom = (delta) => {
        if (currentAlignSlotIndex === null) return;
        const image = backgroundImages[currentAlignSlotIndex];
        if (!image) return;

        if (image.manualZoom === undefined) image.manualZoom = 1.0;
        // v3.03: Incremento menor para suavidade no contínuo
        const step = Math.abs(delta) < 0.05 ? delta : (delta > 0 ? 0.05 : -0.05);
        image.manualZoom = Math.max(0.1, Math.min(5.0, image.manualZoom + step));

        // Atualizar UI
        updateZoomUI();

        // v2.99: Atualizar preview em tempo real
        if (currentAlignSlotIndex === 0) {
            updatePreviewBackgroundPosition();
        }
    };

    window.updateZoomUI = () => {
        if (currentAlignSlotIndex === null) return;
        const image = backgroundImages[currentAlignSlotIndex];
        const zoom = image.manualZoom || 1.0;

        const display = document.getElementById('zoomDisplay');
        if (display) display.textContent = `Zoom: ${Math.round(zoom * 100)}%`;

        const previewImg = document.getElementById('alignmentPreviewImg');
        if (previewImg) {
            const zoom = image.manualZoom || 1.0;
            const panX = (image.manualPanX || 0) * 100; // Converter para percentual visual
            const panY = (image.manualPanY || 0) * 100;
            // v3.03: Ordem corrigida para paridade com o motor de renderização (Canvas/Translate antes de Scale)
            previewImg.style.transform = `translate(${panX}%, ${panY}%) scale(${zoom})`;
            previewImg.style.transition = 'transform 0.05s linear';
        }
    }

    // v3.01: Pan Logic
    let isPanning = false;
    let panStartX, panStartY;
    let initialPanX, initialPanY;

    function initPanEventListeners() {
        const previewImg = document.getElementById('alignmentPreviewImg');
        if (!previewImg || previewImg.dataset.panInit) return;
        previewImg.dataset.panInit = 'true';

        const startPan = (e) => {
            const img = backgroundImages[currentAlignSlotIndex];
            if (!img) return;

            const rect = previewImg.getBoundingClientRect();
            isPanning = true;
            const clientX = e.touches ? e.touches[0].clientX : e.clientX;
            const clientY = e.touches ? e.touches[0].clientY : e.clientY;

            panStartX = clientX;
            panStartY = clientY;

            // v3.01: Armazenar valores relativos (0 a 1) para ser independente de resolução
            initialPanX = img.manualPanX || 0;
            initialPanY = img.manualPanY || 0;

            previewImg.style.transition = 'none';
        };

        const movePan = (e) => {
            if (!isPanning || currentAlignSlotIndex === null) return;
            const img = backgroundImages[currentAlignSlotIndex];
            const rect = previewImg.getBoundingClientRect();

            const clientX = e.touches ? e.touches[0].clientX : e.clientX;
            const clientY = e.touches ? e.touches[0].clientY : e.clientY;

            // Converter pixels para proporção do tamanho da prévia
            const dx = (clientX - panStartX) / rect.width;
            const dy = (clientY - panStartY) / rect.height;

            img.manualPanX = initialPanX + dx;
            img.manualPanY = initialPanY + dy;

            updateZoomUI();
        };

        const endPan = () => {
            isPanning = false;
            if (previewImg) previewImg.style.transition = 'transform 0.1s ease-out';

            // Atualizar preview global se for a primeira imagem
            if (currentAlignSlotIndex === 0) updatePreviewBackgroundPosition();
        };

        previewImg.addEventListener('mousedown', startPan);
        window.addEventListener('mousemove', movePan);
        window.addEventListener('mouseup', endPan);

        previewImg.addEventListener('touchstart', startPan, { passive: false });
        window.addEventListener('touchmove', movePan, { passive: false });
        window.addEventListener('touchend', endPan);
    }

    window.closeAlignmentModal = () => {
        const modal = document.getElementById('alignmentModal');
        if (modal) modal.style.display = 'none';

        // v3.04: Sincronizar todas as visualizações ao fechar
        if (typeof renderImagesList === 'function') renderImagesList();
        if (typeof updateStaticPreview === 'function') updateStaticPreview();
        if (typeof renderTimeline === 'function') renderTimeline();
    }

    window.setAlignment = (index, position) => {
        if (backgroundImages[index]) {
            backgroundImages[index].position = position;
            console.log(`[Alignment] Slot ${index} set to ${position}`);
            // Atualizar preview se for a primeira imagem
            if (index === 0 && typeof updatePreviewBackgroundPosition === 'function') {
                updatePreviewBackgroundPosition();
            }
        }
    }

    window.renderColorSwatches = (index) => {
        const container = document.getElementById(`swatch-list-${index}`);
        const animSelect = document.getElementById(`bg-anim-select-${index}`);

        let colors = JSON.parse(container.getAttribute('data-colors') || '[]');

        // Initialize if empty but we have data in backgroundImages
        if (colors.length === 0 && backgroundImages[index].bgColors && backgroundImages[index].bgColors.length > 0) {
            colors = backgroundImages[index].bgColors;
            container.setAttribute('data-colors', JSON.stringify(colors));
        } else if (colors.length === 0) {
            // Default 1 color fallback
            colors = [backgroundImages[index].solidColor || '#000000'];
            container.setAttribute('data-colors', JSON.stringify(colors));
        }

        let html = '';
        colors.forEach((color, i) => {
            html += `
                                <div class="color-swatch-item" style="background-color: ${color}" title="Alterar cor">
                                    <input type="color" value="${color}" onchange="updateSwatchColor(${index}, ${i}, this.value)">
                                    ${colors.length > 1 ? `<div class="color-swatch-close" onclick="removeSwatchColor(${index}, ${i}); event.preventDefault(); event.stopPropagation();"><i class="fas fa-times"></i></div>` : ''}
                                </div>
                            `;
        });

        // Add Button
        html += `
                            <div class="color-swatch-add" onclick="addSwatchColor(${index})">
                                <i class="fas fa-plus"></i>
                            </div>
                        `;

        container.innerHTML = html;

        // Animation Logic
        const note = document.getElementById(`bg-anim-note-${index}`);
        if (colors.length > 1) {
            animSelect.disabled = false;
            note.style.opacity = '0.5';
        } else {
            animSelect.disabled = true;
            // animSelect.value = 'none'; // Optional: reset? Better to keep selection but disable
            note.style.opacity = '1';
        }
    };

    window.addSwatchColor = (index) => {
        const container = document.getElementById(`swatch-list-${index}`);
        let colors = JSON.parse(container.getAttribute('data-colors') || '[]');
        // Default new color: vary slightly? or just green/random?
        colors.push('#22c55e');
        container.setAttribute('data-colors', JSON.stringify(colors));
        renderColorSwatches(index);
    };

    window.updateSwatchColor = (index, colorIndex, newColor) => {
        const container = document.getElementById(`swatch-list-${index}`);
        let colors = JSON.parse(container.getAttribute('data-colors') || '[]');
        colors[colorIndex] = newColor;
        container.setAttribute('data-colors', JSON.stringify(colors));
        renderColorSwatches(index);
    };

    window.removeSwatchColor = (index, colorIndex) => {
        const container = document.getElementById(`swatch-list-${index}`);
        let colors = JSON.parse(container.getAttribute('data-colors') || '[]');
        if (colors.length > 1) {
            colors.splice(colorIndex, 1);
            container.setAttribute('data-colors', JSON.stringify(colors));
            renderColorSwatches(index);
        }
    };

    window.closeBgColorModal = (index) => {
        const modal = document.getElementById(`slot-bgcolor-${index}`);
        if (modal) modal.classList.remove('active');
    };

    window.saveBgColorModal = (index) => {
        const container = document.getElementById(`swatch-list-${index}`);
        const colors = JSON.parse(container.getAttribute('data-colors') || '[]');
        const anim = document.getElementById(`bg-anim-select-${index}`).value;
        const useSolid = true;

        backgroundImages[index].useSolidBg = useSolid;
        backgroundImages[index].bgColors = colors;
        backgroundImages[index].bgAnimation = anim;
        backgroundImages[index].solidColor = colors[0];

        closeBgColorModal(index);
        renderImagesList();

        Swal.fire({
            toast: true,
            position: 'top-end',
            icon: 'success',
            title: 'Fundo atualizado',
            showConfirmButton: false,
            timer: 1500
        });
    };

    // v1.26: Enhanced Menu Toggle with Closing Animation
    window.toggleSlotMenu = (event, index) => {
        event.stopPropagation();
        const currentMenu = document.getElementById(`slot-menu-${index}`);
        const allMenus = document.querySelectorAll('.slot-menu-dropdown');

        allMenus.forEach(menu => {
            if (menu !== currentMenu && (menu.classList.contains('active') || menu.classList.contains('closing'))) {
                closeMenuWithAnimation(menu);
            }
        });

        if (currentMenu) {
            if (currentMenu.classList.contains('active')) {
                closeMenuWithAnimation(currentMenu);
            } else {
                currentMenu.classList.remove('closing'); // Just in case
                currentMenu.classList.add('active');
            }
        }
    };

    function closeMenuWithAnimation(menu) {
        if (!menu.classList.contains('active')) return;

        menu.classList.add('closing');

        // Remove both classes after animation
        setTimeout(() => {
            menu.classList.remove('active');
            menu.classList.remove('closing');
        }, 300); // 300ms matches animation duration
    }

    document.addEventListener('click', (event) => {
        const menus = document.querySelectorAll('.slot-menu-dropdown');
        menus.forEach(menu => {
            if (!event.target.closest('.slot-menu-container') && menu.classList.contains('active')) {
                closeMenuWithAnimation(menu);
            }
        });
    });

    // v5.16: Expor função globalmente para evitar ReferenceErrors
    window.renderImagesList = renderImagesList;
    function renderImagesList() {
        window.renderImagesList = renderImagesList;
        try {
            const imagesList = document.getElementById('imagesList');
            const imagesCount = document.getElementById('imagesCount');
            const imagesPreviewContainer = document.getElementById('imagesPreviewContainer');
            const randomTransitionsCheckbox = document.getElementById('randomTransitions');
            if (!imagesList) return;
            if (backgroundImages.length === 0) {
                if (imagesPreviewContainer) imagesPreviewContainer.style.display = 'none';
                const captionsPreviewContainer = document.getElementById('captionsPreviewContainer');
                if (captionsPreviewContainer) captionsPreviewContainer.style.display = 'none';

                if (imagesList) imagesList.innerHTML = '';
                const captionsList = document.getElementById('captionsList');
                if (captionsList) captionsList.innerHTML = '';

                currentCarouselIndex = 0;
                return;
            }

            const isCaptionsMode = document.querySelector('input[name="backgroundType"][value="video_with_captions"]')?.checked;
            if (isCaptionsMode) {
                const captionsList = document.getElementById('captionsList');
                const captionsPreviewContainer = document.getElementById('captionsPreviewContainer');
                if (captionsPreviewContainer) captionsPreviewContainer.style.display = 'block';
                renderVerticalImagesList(captionsList, imagesCount, captionsPreviewContainer);
                const cont = document.getElementById('backgroundCaptionsContainer');
                renderRangeMarkers(cont);
                return;
            }

            imagesCount.textContent = backgroundImages.length;

            const selectedType = document.querySelector('input[name="backgroundType"]:checked')?.value || 'color';
            const timelineContainer = document.getElementById('imagesTimelineContainer');

            console.log(`[renderImagesList DEBUG] images: ${backgroundImages.length}, mode: ${selectedType}`);

            if (selectedType === 'color') {
                imagesPreviewContainer.style.display = 'none';
                if (timelineContainer) timelineContainer.style.display = 'none';
                return;
            }

            // v5.4: Forçar visibilidade se houver imagens
            imagesPreviewContainer.style.display = 'block';
            if (timelineContainer) {
                timelineContainer.style.display = 'block';
                console.log(`[renderImagesList DEBUG] Show timelineContainer`);
            }

            // v5.2: renderTimeline e renderRangeMarkers movidos para o final da função para garantir que o carrossel renderize primeiro

            // v1.26: Iniciar HTML do carrossel
            let html = `
                            <div class="images-carousel-container">
                                <div class="images-carousel" id="imagesCarousel">
                        `;

            // v1.60: Filtrar imagens baseado no range da aba ativa (sempre ativo)
            let visibleImages;
            const currentRange = modeRanges[selectedType] || { start: 0, end: audioDuration || 100 };
            const rStart = currentRange.start;
            const rEnd = currentRange.end;

            console.log(`[Carousel Filter DEBUG] Modo: ${selectedType}, Alvo: ${rStart.toFixed(2)}s - ${rEnd.toFixed(2)}s`);

            let cumulativeTime = 0;
            const imagesWithTimes = backgroundImages.map((img, originalIndex) => {
                const dur = parseFloat(img.duration || img.transitionDuration || 5);
                const imgStart = (img.startTime !== undefined && img.startTime !== null) ? parseFloat(img.startTime) : cumulativeTime;
                const imgEnd = imgStart + dur;
                cumulativeTime = imgEnd;
                return { ...img, originalIndex, calculatedStart: imgStart, calculatedEnd: imgEnd };
            });

            if (selectedType === 'image') {
                // v2.97: Em modo imagem, não filtramos por tempo. Todas as imagens aparecem.
                visibleImages = imagesWithTimes;
            } else {
                visibleImages = imagesWithTimes.filter(img => {
                    // v2.65: Strict Interval Logic
                    const sFloor = Math.floor(img.calculatedStart);
                    const rangeStartFloor = Math.floor(rStart);
                    const rangeEndFloor = Math.floor(rEnd);

                    return sFloor >= rangeStartFloor && sFloor < rangeEndFloor;
                });
            }

            visibleImages.forEach((img, visibleIndex) => {
                const index = img.originalIndex; // Usar índice original para data-index
                const isRandomEnabled = randomTransitionsCheckbox?.checked;

                // Garantir valores padrão
                if (!img.transitionDuration) img.transitionDuration = 1.5;
                if (!img.transition) img.transition = 'fade';
                if (!img.position) img.position = 'center-center';

                // Gerar ou obter cor para esta imagem na timeline (sem repetições)
                if (!imageTimelineColors.has(index)) {
                    const usedColors = Array.from(imageTimelineColors.values());
                    imageTimelineColors.set(index, generateRandomColor(usedColors));
                }

                html += `
          <div class="image-card-wrapper" data-carousel-index="${index}" draggable="true" data-drag-index="${index}">
            <div class="image-card" data-index="${index}">
              <span class="image-card-number">${index + 1}</span>
              <button type="button" class="image-card-remove" data-index="${index}" title="Remover">✕</button>
              <button type="button" class="image-card-align" data-index="${index}" title="Alinhamento" onclick="openAlignmentModal(${index})">
                <i class="fas fa-expand-arrows-alt"></i>
              </button>
              <div class="image-card-thumb-wrap">
                ${(() => {
                        const zoom = img.manualZoom || 1.0;
                        const panX = (img.manualPanX || 0) * 100;
                        const panY = (img.manualPanY || 0) * 100;
                        const transformStyle = `transform: translate(${panX}%, ${panY}%) scale(${zoom}); transition: transform 0.2s;`;
                        // v3.08: Usar div background-image: contain para paridade exata com o modal
                        return `<div class="image-card-thumb" style="background-image: url('${img.url}'); background-size: contain; background-repeat: no-repeat; background-position: center; ${transformStyle}"></div>`;
                    })()}
              </div>

              <div class="scene-time-badge">
                <i class="fas fa-clock" style="font-size:9px; color:var(--muted)"></i>
                <span style="font-size:10px; font-weight:700; color:#333">${formatTime(img.calculatedStart)} - ${formatTime(img.calculatedEnd)}</span>
              </div>
              <div class="image-card-controls">
                <select class="duration-select" data-index="${index}" style="border:2px solid #e6c0c0">
                  ${durationOptions.map(d => `<option value="${d.value}" ${img.transitionDuration === d.value ? 'selected' : ''}>${d.label}</option>`).join('')}
                </select>
                <select class="transition-select" data-index="${index}" ${isRandomEnabled ? 'disabled style="opacity:0.5;border:2px solid #dac5ff"' : 'style="border:2px solid #dac5ff"'}>
                  ${transitionTypes.map(t => `<option value="${t.value}" ${img.transition === t.value ? 'selected' : ''}>${t.label}</option>`).join('')}
                </select>
                <!-- Indicador de cor da timeline -->
                <div class="image-timeline-color-indicator" style="background-color:${imageTimelineColors.get(index)};border-top-left-radius:8px;border-top-right-radius:8px"></div>
              </div>
            </div>
            ${visibleIndex < visibleImages.length - 1 ? '<div class="image-arrow"><i class="fas fa-chevron-right"></i></div>' : ''}
          </div>
        `;
            });

            html += `
          </div>
          <div class="carousel-controls">
            <button type="button" class="carousel-btn" id="carouselPrev"><i class="fas fa-chevron-left"></i></button>
            <div class="carousel-dots ${visibleImages.length > 10 ? 'hidden' : ''}" id="carouselDots">
              ${visibleImages.map((_, i) => `<span class="carousel-dot ${i === currentCarouselIndex ? 'active' : ''}" data-index="${i}"></span>`).join('')}
            </div>
            <span class="carousel-counter" id="carouselCounter">${currentCarouselIndex + 1} / ${visibleImages.length}</span>
            <button type="button" class="carousel-btn" id="carouselNext"><i class="fas fa-chevron-right"></i></button>
          </div>
                            </div>
                        `;

            imagesList.innerHTML = html;

            // Inicializar carrossel
            const carousel = document.getElementById('imagesCarousel');
            const prevBtn = document.getElementById('carouselPrev');
            const nextBtn = document.getElementById('carouselNext');
            const dots = document.querySelectorAll('.carousel-dot');
            const counter = document.getElementById('carouselCounter');

            if (!carousel || !prevBtn || !nextBtn) {
                console.warn("renderImagesList: Carousel elements not found after innerHTML update.");
                return;
            }

            // Função para atualizar controles
            function updateCarouselControls() {
                prevBtn.disabled = currentCarouselIndex === 0;
                nextBtn.disabled = currentCarouselIndex >= backgroundImages.length - 1;
                dots.forEach((dot, i) => {
                    dot.classList.toggle('active', i === currentCarouselIndex);
                });
                counter.textContent = `${currentCarouselIndex + 1} / ${visibleImages.length}`;
            }

            // Função para scrollar para um índice
            function scrollToIndex(index) {
                const wrapper = carousel.querySelector(`[data-carousel-index="${index}"]`);
                if (wrapper) {
                    wrapper.scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' });
                    currentCarouselIndex = index;
                    updateCarouselControls();

                    // v1.116: Sincronizar prévia (seek no áudio) quando navegar no carrossel
                    if (audioPlayer && backgroundImages[index]) {
                        const range = (typeof getActiveRange === 'function') ? getActiveRange() : { start: 0 };
                        audioPlayer.currentTime = range.start + (backgroundImages[index].startTime || 0);
                    }
                }
            }

            // Event listeners dos botões
            prevBtn.addEventListener('click', () => {
                if (currentCarouselIndex > 0) {
                    scrollToIndex(currentCarouselIndex - 1);
                }
            });

            nextBtn.addEventListener('click', () => {
                if (currentCarouselIndex < backgroundImages.length - 1) {
                    scrollToIndex(currentCarouselIndex + 1);
                }
            });

            // Event listeners dos dots
            dots.forEach(dot => {
                dot.addEventListener('click', () => {
                    scrollToIndex(parseInt(dot.dataset.index));
                });
            });

            // Detectar scroll manual
            let scrollTimeout;
            carousel.addEventListener('scroll', () => {
                clearTimeout(scrollTimeout);
                scrollTimeout = setTimeout(() => {
                    // Encontrar qual item está mais visível
                    const carouselRect = carousel.getBoundingClientRect();
                    let closestIndex = 0;
                    let closestDistance = Infinity;

                    document.querySelectorAll('.image-card-wrapper').forEach((wrapper, index) => {
                        const rect = wrapper.getBoundingClientRect();
                        const distance = Math.abs(rect.left - carouselRect.left);
                        if (distance < closestDistance) {
                            closestDistance = distance;
                            closestIndex = index;
                        }
                    });

                    currentCarouselIndex = closestIndex;
                    updateCarouselControls();
                }, 100);
            });

            updateCarouselControls();

            // Implementar drag and drop para reordenar imagens
            let draggedElement = null;
            let draggedIndex = null;

            const wrappers = carousel.querySelectorAll('.image-card-wrapper');
            wrappers.forEach((wrapper, index) => {
                // Prevenir drag no botão de remover e no select
                const removeBtn = wrapper.querySelector('.image-card-remove');
                const select = wrapper.querySelector('.transition-select');

                if (removeBtn) {
                    removeBtn.addEventListener('mousedown', (e) => {
                        e.stopPropagation();
                    });
                }

                if (select) {
                    select.addEventListener('mousedown', (e) => {
                        e.stopPropagation();
                    });
                }

                // Drag start
                wrapper.addEventListener('dragstart', (e) => {
                    draggedElement = wrapper;
                    draggedIndex = parseInt(wrapper.dataset.dragIndex);
                    wrapper.classList.add('dragging');
                    e.dataTransfer.effectAllowed = 'move';
                    e.dataTransfer.setData('text/html', wrapper.innerHTML);
                });

                // Drag end
                wrapper.addEventListener('dragend', (e) => {
                    wrapper.classList.remove('dragging');
                    carousel.querySelectorAll('.image-card-wrapper').forEach(w => {
                        w.classList.remove('drag-over');
                    });
                    draggedElement = null;
                    draggedIndex = null;
                });

                // Drag over
                wrapper.addEventListener('dragover', (e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';

                    const afterElement = getDragAfterElement(carousel, e.clientX);
                    const dragging = carousel.querySelector('.dragging');

                    if (dragging && afterElement == null) {
                        carousel.appendChild(dragging);
                    } else if (dragging && afterElement) {
                        carousel.insertBefore(dragging, afterElement);
                    }

                    // Adicionar classe visual de feedback
                    if (wrapper !== draggedElement) {
                        wrapper.classList.add('drag-over');
                    }
                });

                // Drag leave
                wrapper.addEventListener('dragleave', (e) => {
                    wrapper.classList.remove('drag-over');
                });

                // Drop
                wrapper.addEventListener('drop', (e) => {
                    e.preventDefault();
                    e.stopPropagation();

                    if (draggedElement && draggedIndex !== null) {
                        // Encontrar o novo índice baseado na posição atual do elemento arrastado no DOM
                        const allWrappers = Array.from(carousel.querySelectorAll('.image-card-wrapper'));
                        const newIndex = allWrappers.indexOf(draggedElement);

                        if (draggedIndex !== newIndex && newIndex !== -1) {
                            // Reordenar o array backgroundImages
                            const draggedItem = backgroundImages[draggedIndex];
                            const draggedColor = imageTimelineColors.get(draggedIndex);

                            // Reordenar imagens
                            backgroundImages.splice(draggedIndex, 1);
                            backgroundImages.splice(newIndex, 0, draggedItem);

                            // Reordenar cores na timeline
                            const newColorMap = new Map();
                            backgroundImages.forEach((img, index) => {
                                if (index === newIndex) {
                                    // Esta é a imagem que foi movida, usar sua cor original
                                    newColorMap.set(index, draggedColor);
                                } else {
                                    // Para outras imagens, manter ou ajustar cores
                                    const oldIndex = index < draggedIndex ? index : index + 1;
                                    if (imageTimelineColors.has(oldIndex)) {
                                        newColorMap.set(index, imageTimelineColors.get(oldIndex));
                                    } else {
                                        const usedColorsInMap = Array.from(newColorMap.values());
                                        newColorMap.set(index, generateRandomColor(usedColorsInMap));
                                    }
                                }
                            });
                            imageTimelineColors.clear();
                            newColorMap.forEach((color, index) => {
                                imageTimelineColors.set(index, color);
                            });

                            // Re-renderizar a lista para atualizar os índices
                            renderImagesList();

                            // Atualizar prévia estática para usar a nova primeira imagem

                            // Atualizar prévia se necessário
                            if (typeof updatePreview === 'function') {
                                updatePreview();
                            }

                            // Atualizar prévia PNG
                            if (typeof updatePreviewSize === 'function') {
                                updatePreviewSize();
                            }

                            // Atualizar timeline após reordenar (preservar durações)
                            isReordering = true;
                            if (backgroundImages.length > 0) {
                                renderTimeline();
                                renderTimelineMobile();
                            }
                            isReordering = false;
                        }
                    }

                    wrapper.classList.remove('drag-over');
                });
            });

            // Função auxiliar para determinar onde inserir o elemento arrastado
            function getDragAfterElement(container, x) {
                const draggableElements = [...container.querySelectorAll('.image-card-wrapper:not(.dragging)')];

                return draggableElements.reduce((closest, child) => {
                    const box = child.getBoundingClientRect();
                    const offset = x - box.left - box.width / 2;

                    if (offset < 0 && offset > closest.offset) {
                        return { offset: offset, element: child };
                    } else {
                        return closest;
                    }
                }, { offset: Number.NEGATIVE_INFINITY }).element;
            }

            // Adicionar event listeners para remover imagens
            imagesList.querySelectorAll('.image-card-remove').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    const index = parseInt(e.currentTarget.dataset.index);
                    backgroundImages.splice(index, 1);
                    renderImagesList();

                    // Atualizar prévia estática para usar a nova primeira imagem (se houver)

                    updatePreviewSize();
                    updateStartButtonState();

                    // Atualizar timeline após remover imagem
                    if (backgroundImages.length > 0) {
                        renderTimeline();
                    } else {
                        const timelineContainer = document.getElementById('imagesTimelineContainer');
                        if (timelineContainer) timelineContainer.style.display = 'none';
                    }
                });
            });

            imagesList.querySelectorAll('.duration-select').forEach(select => {
                select.addEventListener('change', (e) => {
                    const index = parseInt(e.target.dataset.index);
                    const val = parseFloat(e.target.value);
                    backgroundImages[index].transitionDuration = val;
                    // v3.04: Sincronizar com duration usada na timeline e motor de vídeo
                    backgroundImages[index].duration = val;

                    // Forçar recálculo de tempos para evitar sobreposições
                    if (typeof recalculateTimes === 'function') recalculateTimes();

                    // Atualizar visualização
                    renderTimeline();

                    if (index === 0) {
                        updatePreviewSize();
                        if (typeof updatePreviewBackgroundPosition === 'function') {
                            updatePreviewBackgroundPosition();
                        }
                        if (typeof updateStaticPreview === 'function') {
                            updateStaticPreview();
                        }
                    }
                });
            });

            // Adicionar event listeners para mudança de transição
            imagesList.querySelectorAll('.transition-select').forEach(select => {
                select.addEventListener('change', (e) => {
                    const index = parseInt(e.target.dataset.index);
                    backgroundImages[index].transition = e.target.value;

                    // Se for a primeira imagem, atualizar prévia estática
                    if (index === 0) {
                        updatePreviewSize();
                    }
                });
            });

            // Adicionar event listeners para mudança de posição
            imagesList.querySelectorAll('.position-select').forEach(select => {
                select.addEventListener('change', (e) => {
                    const index = parseInt(e.target.dataset.index);
                    const oldPosition = backgroundImages[index].position;
                    backgroundImages[index].position = e.target.value;

                    // Não alterar cor da timeline ao mudar posição

                    // Se for a primeira imagem, atualizar prévia estática
                    if (index === 0) {
                        updatePreviewSize();
                        if (typeof updatePreviewBackgroundPosition === 'function') {
                            updatePreviewBackgroundPosition();
                        }
                    }
                });
            });

            // Renderizar timeline se houver imagens e áudio carregado
            if (backgroundImages.length > 0) {
                const timelineContainer = document.getElementById('imagesTimelineContainer');
                if (timelineContainer) {
                    timelineContainer.style.display = 'block';
                    renderTimeline();
                }
            }

            // v1.28: Sync Static Preview
            if (typeof updateStaticPreview === 'function') {
                setTimeout(updateStaticPreview, 100);
            }
        } catch (err) {
            console.error("[renderImagesList V3] Fatal error:", err);
        }
    }



    // Variável para rastrear o último trecho selecionado
    let lastAudioTrim = { start: 0, end: 0 };

    // Função para recalcular proporcionalmente as durações das imagens
    function recalculateImageDurationsProportionally(oldDuration, newDuration) {
        if (!backgroundImages || backgroundImages.length === 0) return;

        const ratio = newDuration / oldDuration;

        backgroundImages.forEach((img) => {
            if (img.duration && img.duration > 0) {
                img.duration = img.duration * ratio;
            }
        });

        // Recalcular startTime e endTime de todas as imagens
        let cumulativeTime = 0;
        backgroundImages.forEach((img) => {
            img.startTime = cumulativeTime;
            img.endTime = cumulativeTime + img.duration;
            cumulativeTime = img.endTime;
        });

        // Ajustar última imagem para garantir que cubra até o final
        const totalDuration = getAudioDuration();
        if (backgroundImages.length > 0) {
            const lastImg = backgroundImages[backgroundImages.length - 1];
            if (lastImg.endTime < totalDuration) {
                lastImg.duration = totalDuration - lastImg.startTime;
                lastImg.endTime = totalDuration;
            }
        }
    }

    // Função para verificar se o trecho do áudio foi alterado e recalcular automaticamente
    function checkAudioTrimChange() {
        const currentRange = getActiveRange();
        const currentStart = currentRange.start;
        const currentEnd = currentRange.end;

        // v3.09: O escalonamento proporcional das cenas já ocorre em tempo real via recalculateTimes()
        // (que é chamado por renderTimeline() durante o evento 'input' dos sliders).
        // Ao soltar o mouse (mouseup), apenas confirmamos a mudança e atualizamos a UI.
        if (Math.abs(currentStart - lastAudioTrim.start) > 0.1 ||
            Math.abs(currentEnd - lastAudioTrim.end) > 0.1) {

            lastAudioTrim.start = currentStart;
            lastAudioTrim.end = currentEnd;
            renderTimeline();
            if (typeof renderImagesList === 'function') renderImagesList();

            // Sincronizar prévia
            if (typeof updateStaticPreview === 'function') {
                setTimeout(updateStaticPreview, 100);
            }
        }
    }

    // Variável para rastrear se estamos reordenando (para preservar durações)
    let isReordering = false;

    // Função para confirmar e aplicar distribuição igualitária
    function confirmEqualizeDurations() {
        if (!backgroundImages || backgroundImages.length === 0) return;

        // Usar SweetAlert2 se disponível, ou confirm nativo como fallback
        if (typeof Swal !== 'undefined') {
            Swal.fire({
                title: 'Igualar Durações?',
                text: "Essa ação dividirá o tempo total do áudio igualmente entre todas as imagens. Ajustes manuais serão perdidos.",
                icon: 'warning',
                showCancelButton: true,
                confirmButtonColor: '#d97706',
                cancelButtonColor: '#6b7280',
                confirmButtonText: 'Sim, igualar',
                cancelButtonText: 'Cancelar'
            }).then((result) => {
                if (result.isConfirmed) {
                    equalizeDurations();
                    Swal.fire({
                        title: 'Feito!',
                        text: 'As durações foram igualadas.',
                        icon: 'success',
                        confirmButtonColor: '#d97706'
                    });
                }
            });
        } else {
            if (confirm("Essa ação dividirá o tempo total do áudio igualmente entre todas as imagens.\n\nDeseja continuar?")) {
                equalizeDurations();
            }
        }
    }

    // Função para aplicar distribuição igualitária
    function equalizeDurations() {
        const isCaptionsMode = document.querySelector('input[name="backgroundType"][value="video_with_captions"]')?.checked;
        if (isCaptionsMode) {
            Swal.fire('Aviso', 'A distribuição igualitária não está disponível no modo de legendas, pois os tempos são baseados na transcrição.', 'info');
            return;
        }

        const totalDuration = getAudioDuration();
        if (totalDuration <= 0 || backgroundImages.length === 0) return;

        const equalDuration = totalDuration / backgroundImages.length;
        let cumulativeTime = 0;

        backgroundImages.forEach(img => {
            img.duration = equalDuration;
            img.startTime = cumulativeTime;
            img.endTime = cumulativeTime + equalDuration;
            cumulativeTime = img.endTime;
        });

        // Forçar renderização atualizada
        renderTimeline();
    }

    // Função para renderizar a timeline
    function renderTimeline() {
        window.renderTimeline = renderTimeline;
        const timeline = document.getElementById('imagesTimeline');
        const markersContainer = document.getElementById('timelineMarkers');
        const totalDurationDisplay = document.getElementById('totalDurationDisplay');
        const totalDurationMobile = document.getElementById('totalDurationMobile');

        console.log(`[renderTimeline DEBUG] backgroundImages: ${backgroundImages.length}`);

        if (!timeline || !backgroundImages || backgroundImages.length === 0) {
            console.log("[renderTimeline DEBUG] Returning early: no timeline element or no images");
            // Renderizar lista mobile mesmo sem timeline desktop
            renderTimelineMobile();
            return;
        }

        const totalDuration = getAudioDuration();
        console.log(`[renderTimeline DEBUG] totalDuration: ${totalDuration}`);

        if (totalDuration === 0) {
            console.log("[renderTimeline DEBUG] totalDuration is 0, showing placeholder");
            timeline.innerHTML = '<div style="display:flex;align-items:center;justify-content:center;height:100%;color:var(--muted);font-size:12px">Carregue um áudio para visualizar a timeline</div>';
            if (markersContainer) markersContainer.innerHTML = '';
            if (totalDurationDisplay) totalDurationDisplay.textContent = '0:00';
            if (totalDurationMobile) totalDurationMobile.textContent = '0:00';
            return;
        }

        // Se não estamos reordenando, preservar durações existentes
        let defaultDuration;
        let cumulativeTime = 0;

        // Verificar se todas as imagens têm durações válidas
        const allHaveDurations = backgroundImages.every(img => img.duration && img.duration > 0);

        if (!allHaveDurations || !isReordering) {
            // 1. Assign defaults to missing durations
            backgroundImages.forEach(img => {
                if (!img.duration || img.duration <= 0) img.duration = 5.0; // Default 5s
            });
        }

        // 2. Calculate total proposed duration
        let totalProposedDuration = backgroundImages.reduce((sum, img) => sum + (img.duration || 0), 0);

        // 3 & 4. Normalize and Recalculate (v2.94: Moved to recalculateTimes for central consistency)
        if (typeof recalculateTimes === 'function') recalculateTimes();

        // Atualizar total duration
        if (totalDurationDisplay) totalDurationDisplay.textContent = formatTime(totalDuration);
        if (totalDurationMobile) totalDurationMobile.textContent = formatTime(totalDuration);

        // Renderizar timeline
        timeline.innerHTML = '';

        backgroundImages.forEach((img, index) => {
            const leftPercent = (img.startTime / totalDuration) * 100;
            const widthPercent = (img.duration / totalDuration) * 100;

            // Obter ou gerar cor aleatória para esta imagem (sem repetições)
            if (!imageTimelineColors.has(index)) {
                const usedColors = Array.from(imageTimelineColors.values());
                imageTimelineColors.set(index, generateRandomColor(usedColors));
            }
            const color = imageTimelineColors.get(index);

            const segment = document.createElement('div');
            segment.className = 'timeline-segment';
            segment.dataset.index = index;
            segment.style.left = leftPercent + '%';
            segment.style.width = widthPercent + '%';
            segment.style.backgroundColor = color;
            segment.style.borderRight = index < backgroundImages.length - 1 ? '2px solid rgba(255,255,255,0.3)' : 'none';

            segment.innerHTML = `
          <div class="timeline-segment-resize timeline-segment-resize-left" data-index="${index}" data-side="left"></div>
          <div class="timeline-segment-resize timeline-segment-resize-right" data-index="${index}" data-side="right"></div>
          <div class="timeline-segment-content">
            <div class="timeline-segment-number">${index + 1}</div>
            <div class="timeline-segment-duration">${formatTime(img.duration)}</div>
          </div>
        `;

            timeline.appendChild(segment);
        });

        // Adicionar marcadores de tempo
        if (markersContainer) {
            markersContainer.innerHTML = '';
            const numMarkers = Math.min(6, Math.ceil(totalDuration / 10) + 1);
            for (let i = 0; i < numMarkers; i++) {
                const time = (i / (numMarkers - 1)) * totalDuration;
                const marker = document.createElement('div');
                marker.className = 'timeline-marker-point';
                marker.textContent = formatTime(time);
                markersContainer.appendChild(marker);
            }
        }

        // Atualizar duração total
        if (totalDurationDisplay) {
            totalDurationDisplay.textContent = formatTime(totalDuration);
        }

        // Adicionar event listeners para redimensionamento
        setupTimelineResize();

        // Renderizar também a versão mobile
        renderTimelineMobile();
    }

    // Função para renderizar timeline mobile (lista vertical com inputs)
    function renderTimelineMobile() {
        const timelineMobileList = document.getElementById('timelineMobileList');
        const totalDurationMobile = document.getElementById('totalDurationMobile');

        if (!timelineMobileList || !backgroundImages || backgroundImages.length === 0) {
            return;
        }

        // Update state for render loop awareness
        const currentAudioDur = getAudioDuration();
        // Assuming 'this.state' refers to a state object accessible in this context,
        // but without further context, it's hard to guarantee 'this' refers to the correct object.
        // For a standalone function, 'this' would be 'window' in non-strict mode, or 'undefined' in strict mode.
        // If this function is part of a class or object, 'this.state' would be valid.
        // Given the instruction, I'm inserting it as provided.
        // this.state.totalDuration = currentAudioDur; // Commenting out as 'this' context is unclear for a global function

        if (currentAudioDur <= 5 && !window._lowDurWarn) {
            console.warn('[SyncData] Total duration is very low:', currentAudioDur);
            window._lowDurWarn = true;
            setTimeout(() => window._lowDurWarn = false, 5000);
        }

        const totalDuration = getAudioDuration();
        if (totalDuration === 0) {
            timelineMobileList.innerHTML = '<div style="text-align:center;padding:20px;color:var(--muted);font-size:12px">Carregue um áudio para visualizar a timeline</div>';
            if (totalDurationMobile) totalDurationMobile.textContent = '0:00';
            return;
        }

        // Atualizar total duration
        if (totalDurationMobile) totalDurationMobile.textContent = formatTime(totalDuration);

        // Limpar lista
        timelineMobileList.innerHTML = '';

        // Renderizar cada imagem
        backgroundImages.forEach((img, index) => {
            const item = document.createElement('div');
            item.style.cssText = 'display:flex;align-items:center;gap:10px;padding:12px;background:#fff;border:2px solid var(--border);border-radius:8px;margin-bottom:8px';

            // Cor da timeline
            const color = imageTimelineColors.get(index) || '#d97706';

            item.innerHTML = `
          <div style="width:40px;height:40px;background:${color};border-radius:8px;display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700;flex-shrink:0;align-self:flex-start;margin-top:24px">${index + 1}</div>
          <div style="flex:1;display:flex;flex-direction:column;gap:0">
            <label style="font-size:11px;color:var(--muted);font-weight:600;margin-bottom:4px">Duração (segundos)</label>
            <div style="display:flex;gap:8px;align-items:center">
              <input type="number" class="timeline-duration-input" data-index="${index}" min="2" step="0.1" value="${img.duration ? img.duration.toFixed(1) : ''}" style="flex:1;padding:8px;border:2px solid var(--border);border-radius:6px;font-size:14px;text-align:center">
              <button type="button" class="timeline-duration-decrease" data-index="${index}" style="width:40px;height:40px;border:2px solid var(--accent);background:#fff;color:var(--accent);border-radius:8px;cursor:pointer;font-weight:bold;font-size:24px;display:flex;align-items:center;justify-content:center;padding:0;line-height:1">−</button>
              <button type="button" class="timeline-duration-increase" data-index="${index}" style="width:40px;height:40px;border:2px solid var(--accent);background:var(--accent);color:#fff;border-radius:8px;cursor:pointer;font-weight:bold;font-size:24px;display:flex;align-items:center;justify-content:center;padding:0;line-height:1">+</button>
            </div>
            <div style="font-size:10px;color:var(--muted);margin-top:4px">Início: ${formatTime(img.startTime || 0)} | Fim: ${formatTime(img.endTime || 0)}</div>
          </div>
        `;

            timelineMobileList.appendChild(item);
        });

        // Adicionar event listeners para inputs de duração
        timelineMobileList.querySelectorAll('.timeline-duration-input').forEach(input => {
            input.addEventListener('blur', (e) => {
                const index = parseInt(e.target.dataset.index);
                const newDuration = parseFloat(e.target.value);
                if (!isNaN(newDuration) && newDuration >= 0.5) {
                    updateImageDuration(index, newDuration);
                } else {
                    // Restaurar valor anterior
                    e.target.value = backgroundImages[index].duration.toFixed(1);
                }
            });

            input.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    e.target.blur();
                }
            });
        });

        // Botões de incremento/decremento
        timelineMobileList.querySelectorAll('.timeline-duration-decrease').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const index = parseInt(e.target.dataset.index);
                const current = backgroundImages[index].duration || 0;
                const newDuration = Math.max(0.5, current - 0.5);
                updateImageDuration(index, newDuration);
            });
        });

        timelineMobileList.querySelectorAll('.timeline-duration-increase').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const index = parseInt(e.target.dataset.index);
                const current = backgroundImages[index].duration || 0;
                const totalDuration = getAudioDuration();
                const maxDuration = totalDuration - (backgroundImages[index].startTime || 0);
                const newDuration = Math.min(maxDuration, current + 0.5);
                updateImageDuration(index, newDuration);
            });
        });
    }

    // Função para atualizar duração de uma imagem
    function updateImageDuration(index, newDuration) {
        if (!backgroundImages || !backgroundImages[index]) return;

        const img = backgroundImages[index];
        const oldDuration = img.duration || 0;
        img.duration = newDuration;
        img.endTime = (img.startTime || 0) + newDuration;

        // Ajustar imagens seguintes
        let cumulativeTime = img.endTime;
        for (let i = index + 1; i < backgroundImages.length; i++) {
            backgroundImages[i].startTime = cumulativeTime;
            backgroundImages[i].endTime = cumulativeTime + (backgroundImages[i].duration || 0);
            cumulativeTime = backgroundImages[i].endTime;
        }

        // v3.04: Sincronizar com a duração total do áudio
        const totalDuration = getAudioDuration();
        if (backgroundImages.length > 0) {
            const lastImg = backgroundImages[backgroundImages.length - 1];
            if (Math.abs(lastImg.endTime - totalDuration) > 0.1) {
                lastImg.duration = Math.max(0.5, totalDuration - lastImg.startTime);
                lastImg.endTime = lastImg.startTime + lastImg.duration;
            }

        }

        // v3.04: Sincronizar transitionDuration
        img.transitionDuration = newDuration;

        // Atualizar timeline desktop e mobile
        renderTimeline();
        if (typeof renderImagesList === 'function') renderImagesList();
    }

    // Função para configurar redimensionamento da timeline
    function setupTimelineResize() {
        const timeline = document.getElementById('imagesTimeline');
        if (!timeline) return;

        let isResizing = false;
        let resizeIndex = null;
        let resizeSide = null;
        let startX = 0;
        let startLeft = 0;
        let startWidth = 0;
        let totalDuration = getAudioDuration();

        timeline.querySelectorAll('.timeline-segment-resize').forEach(resizeHandle => {
            // Evento para mouse
            resizeHandle.addEventListener('mousedown', (e) => {
                e.preventDefault();
                e.stopPropagation();
                isResizing = true;
                resizeIndex = parseInt(resizeHandle.dataset.index);
                resizeSide = resizeHandle.dataset.side;
                startX = e.clientX;

                const segment = timeline.querySelector(`.timeline-segment[data-index="${resizeIndex}"]`);
                if (segment) {
                    const rect = timeline.getBoundingClientRect();
                    startLeft = (segment.offsetLeft / rect.width) * totalDuration;
                    startWidth = (segment.offsetWidth / rect.width) * totalDuration;
                }

                document.addEventListener('mousemove', handleResize);
                document.addEventListener('mouseup', stopResize);
            });

            // Evento para touch (mobile)
            resizeHandle.addEventListener('touchstart', (e) => {
                e.preventDefault();
                e.stopPropagation();
                isResizing = true;
                resizeIndex = parseInt(resizeHandle.dataset.index);
                resizeSide = resizeHandle.dataset.side;
                const touch = e.touches[0];
                startX = touch.clientX;

                const segment = timeline.querySelector(`.timeline-segment[data-index="${resizeIndex}"]`);
                if (segment) {
                    const rect = timeline.getBoundingClientRect();
                    startLeft = (segment.offsetLeft / rect.width) * totalDuration;
                    startWidth = (segment.offsetWidth / rect.width) * totalDuration;
                }

                document.addEventListener('touchmove', handleResizeTouch, { passive: false });
                document.addEventListener('touchend', stopResize);
            }, { passive: false });
        });

        // Função para handle resize com touch
        function handleResizeTouch(e) {
            if (!isResizing || resizeIndex === null) return;
            e.preventDefault();
            const touch = e.touches[0];
            const rect = timeline.getBoundingClientRect();
            const deltaX = touch.clientX - startX;
            const deltaTime = (deltaX / rect.width) * totalDuration;

            const img = backgroundImages[resizeIndex];
            if (!img) return;

            const minDuration = 0.5; // v3.02: Duração mínima de 0.5 segundos

            if (resizeSide === 'left') {
                const prevImg = resizeIndex > 0 ? backgroundImages[resizeIndex - 1] : null;

                if (!prevImg) {
                    const newStartTime = Math.max(0, Math.min(startLeft + deltaTime, img.endTime - minDuration));
                    const newDuration = img.endTime - newStartTime;
                    if (newDuration >= minDuration) {
                        img.startTime = newStartTime;
                        img.duration = newDuration;
                    }
                } else {
                    const proposedNewStartTime = startLeft + deltaTime;
                    const proposedPrevEndTime = proposedNewStartTime;

                    const prevNewDuration = proposedPrevEndTime - prevImg.startTime;
                    const imgNewDuration = img.endTime - proposedNewStartTime;

                    if (prevNewDuration >= minDuration && imgNewDuration >= minDuration) {
                        prevImg.endTime = proposedPrevEndTime;
                        prevImg.duration = prevNewDuration;
                        img.startTime = proposedNewStartTime;
                        img.duration = imgNewDuration;
                    }
                }
            } else if (resizeSide === 'right') {
                const nextImg = resizeIndex < backgroundImages.length - 1 ? backgroundImages[resizeIndex + 1] : null;

                if (!nextImg) {
                    const newEndTime = Math.max(img.startTime + minDuration, Math.min(startLeft + startWidth + deltaTime, totalDuration));
                    const newDuration = newEndTime - img.startTime;
                    if (newDuration >= minDuration) {
                        img.duration = newDuration;
                        img.endTime = newEndTime;
                    }
                } else {
                    const proposedNewEndTime = startLeft + startWidth + deltaTime;
                    const proposedNextStartTime = proposedNewEndTime;

                    const imgNewDuration = proposedNewEndTime - img.startTime;
                    const nextNewDuration = nextImg.endTime - proposedNextStartTime;

                    if (imgNewDuration >= minDuration && nextNewDuration >= minDuration) {
                        img.endTime = proposedNewEndTime;
                        img.duration = imgNewDuration;
                        nextImg.startTime = proposedNextStartTime;
                        nextImg.duration = nextNewDuration;
                    }
                }
            }

            // Garantir que não há sobreposição ou gaps
            if (resizeSide === 'left' && resizeIndex > 0) {
                const prevImg = backgroundImages[resizeIndex - 1];
                if (prevImg && prevImg.endTime !== img.startTime) {
                    prevImg.endTime = img.startTime;
                    prevImg.duration = prevImg.endTime - prevImg.startTime;
                }
            }
            if (resizeSide === 'right' && resizeIndex < backgroundImages.length - 1) {
                const nextImg = backgroundImages[resizeIndex + 1];
                if (nextImg && nextImg.startTime !== img.endTime) {
                    nextImg.startTime = img.endTime;
                    nextImg.duration = nextImg.endTime - nextImg.startTime;
                }
            }

            // Atualizar timeline visualmente
            renderTimeline();
        }

        function handleResize(e) {
            if (!isResizing || resizeIndex === null) return;

            const rect = timeline.getBoundingClientRect();
            const deltaX = e.clientX - startX;
            const deltaTime = (deltaX / rect.width) * totalDuration;

            const img = backgroundImages[resizeIndex];
            if (!img) return;

            const minDuration = 0.5; // v3.02: Duração mínima reduzida para maior precisão
            const currentRange = getActiveRange();
            const selectedType = document.querySelector('input[name="backgroundType"]:checked')?.value || 'image';

            if (resizeSide === 'left') {
                const prevImg = resizeIndex > 0 ? backgroundImages[resizeIndex - 1] : null;

                if (!prevImg) {
                    // v3.02: Arrastar o início da primeira imagem altera o rangeStart do áudio
                    const proposedDelta = deltaTime;
                    const newRangeStart = Math.max(0, Math.min(currentRange.start + proposedDelta, currentRange.end - minDuration));

                    // Atualizar range global
                    if (modeRanges[selectedType]) {
                        modeRanges[selectedType].start = newRangeStart;
                        // Sincronizar UI do slider se a função existir
                        const sliderContainer = selectedType === 'image' ?
                            document.getElementById('backgroundImagesOnlyContainer') :
                            document.getElementById('backgroundCaptionsContainer');
                        if (sliderContainer && typeof updateRangeSlider === 'function') {
                            updateRangeSlider(sliderContainer, true); // true para não renderizar tudo e causar loop
                        }
                    }
                } else {
                    // Tem imagem anterior: ajustar ambas (padrão)
                    const proposedNewStartTime = startLeft + deltaTime;
                    const proposedPrevEndTime = proposedNewStartTime;
                    const prevNewDuration = proposedPrevEndTime - prevImg.startTime;
                    const imgNewDuration = img.endTime - proposedNewStartTime;

                    if (prevNewDuration >= minDuration && imgNewDuration >= minDuration) {
                        prevImg.endTime = proposedPrevEndTime;
                        prevImg.duration = prevNewDuration;
                        img.startTime = proposedNewStartTime;
                        img.duration = imgNewDuration;
                    }
                }
            } else if (resizeSide === 'right') {
                const nextImg = resizeIndex < backgroundImages.length - 1 ? backgroundImages[resizeIndex + 1] : null;

                if (!nextImg) {
                    // v3.02: Arrastar o fim da última imagem altera o rangeEnd do áudio
                    const proposedDelta = deltaTime;
                    const newRangeEnd = Math.max(currentRange.start + minDuration, Math.min(currentRange.end + proposedDelta, audioDuration || 999));

                    if (modeRanges[selectedType]) {
                        modeRanges[selectedType].end = newRangeEnd;
                        const sliderContainer = selectedType === 'image' ?
                            document.getElementById('backgroundImagesOnlyContainer') :
                            document.getElementById('backgroundCaptionsContainer');
                        if (sliderContainer && typeof updateRangeSlider === 'function') {
                            updateRangeSlider(sliderContainer, true);
                        }

                        // Ajustar a duração da última imagem para preencher o novo espaço
                        img.duration = newRangeEnd - currentRange.start - img.startTime;
                        img.endTime = img.startTime + img.duration;
                    }
                } else {
                    // Tem imagem seguinte: ajustar ambas
                    const proposedNewEndTime = startLeft + startWidth + deltaTime;
                    const proposedNextStartTime = proposedNewEndTime;
                    const imgNewDuration = proposedNewEndTime - img.startTime;
                    const nextNewDuration = nextImg.endTime - proposedNextStartTime;

                    if (imgNewDuration >= minDuration && nextNewDuration >= minDuration) {
                        img.endTime = proposedNewEndTime;
                        img.duration = imgNewDuration;
                        nextImg.startTime = proposedNextStartTime;
                        nextImg.duration = nextNewDuration;
                    }
                }
            }

            // Garantir que não há sobreposição ou gaps
            if (resizeSide === 'left' && resizeIndex > 0) {
                const prevImg = backgroundImages[resizeIndex - 1];
                if (prevImg && Math.abs(prevImg.endTime - img.startTime) > 0.01) {
                    prevImg.endTime = img.startTime;
                    prevImg.duration = prevImg.endTime - prevImg.startTime;
                }
            }

            if (resizeSide === 'right' && resizeIndex < backgroundImages.length - 1) {
                const nextImg = backgroundImages[resizeIndex + 1];
                if (nextImg && Math.abs(nextImg.startTime - img.endTime) > 0.01) {
                    nextImg.startTime = img.endTime;
                    nextImg.duration = nextImg.endTime - nextImg.startTime;
                }
            }

            // Atualizar totalDuration para a próxima iteração do drag se o range mudou
            totalDuration = getAudioDuration();

            renderTimeline();
        }

        function stopResize() {
            isResizing = false;
            resizeIndex = null;
            resizeSide = null;
            document.removeEventListener('mousemove', handleResize);
            document.removeEventListener('mouseup', stopResize);
            document.removeEventListener('touchmove', handleResizeTouch);
            document.removeEventListener('touchend', stopResize);
        }
    }

    // Atualizar timeline quando áudio for carregado
    // audioPlayer já foi declarado anteriormente, apenas usar
    if (audioPlayer) {
        audioPlayer.addEventListener('loadedmetadata', () => {
            if (backgroundImages.length > 0) {
                renderTimeline();
            }
        });
    }

    // Event listener para checkbox de transições aleatórias
    document.getElementById('randomTransitions')?.addEventListener('change', (e) => {
        const selects = document.querySelectorAll('.transition-select');
        selects.forEach(select => {
            select.disabled = e.target.checked;
            if (e.target.checked) {
                select.style.opacity = '0.5';
            } else {
                select.style.opacity = '1';
            }
        });
    });

    // Função para obter transição aleatória
    function getRandomTransition() {
        return transitionTypes[Math.floor(Math.random() * transitionTypes.length)].value;
    }

    // Impedir seleção de imagens sem áudio
    backgroundInput.addEventListener('click', e => {
        if (!audioInput || !audioInput.files || audioInput.files.length === 0) {
            e.preventDefault();
            if (typeof Swal !== 'undefined') {
                Swal.fire({
                    title: 'Atenção!',
                    text: 'Por favor, selecione primeiro o arquivo de áudio da sua música para poder adicionar imagens.',
                    icon: 'warning',
                    confirmButtonColor: '#d97706',
                    confirmButtonText: 'Entendido'
                });
            } else {
                alert('Por favor, selecione primeiro o arquivo de áudio da sua música para poder adicionar imagens.');
            }
            return false;
        }
    });

    backgroundInput.addEventListener('change', async e => {
        try {
            console.log("[backgroundInput DEBUG] Change event triggered");
            const files = Array.from(e.target.files);

            if (files.length > 0) {
                console.log(`[backgroundInput DEBUG] ${files.length} files selected`);

                // v5.5: Garantir que estamos no modo correto ANTES de adicionar
                const checkedRadio = document.querySelector('input[name="backgroundType"]:checked');
                const selectedType = checkedRadio ? checkedRadio.value : '';

                if (selectedType !== 'image') {
                    console.log("[backgroundInput DEBUG] Auto-switching to image mode");
                    const imageRadio = document.querySelector('input[name="backgroundType"][value="image"]');
                    if (imageRadio) {
                        imageRadio.checked = true;
                        if (typeof updateTabStyles === 'function') updateTabStyles('image');
                        // v5.6: Forçar trigger do radio listener para garantir sincronização do array global
                        imageRadio.dispatchEvent(new Event('change', { bubbles: true }));
                    }
                }

                // Após o switch (se houve), garantir que backgroundImages reflita o que queremos manipular
                // No listener do radio, ele faz backgroundImages = backgroundModeStates['image']
                // Então, se acabamos de mudar de aba, backgroundImages pode ter sido resetado para o que estava salvo.

                // Sincronizar (files já foi declarado no início do listener)
                const totalAudioDur = getAudioDuration();

                console.log(`[backgroundInput V3] Appending ${files.length} images to backgroundImages (count: ${backgroundImages.length})`);

                for (const file of files) {
                    const url = URL.createObjectURL(file);
                    const item = {
                        file: file,
                        url: url,
                        name: file.name,
                        transition: 'fade',
                        transitionDuration: 1.5,
                        position: 'center-center',
                        duration: 5.0, // Placeholder, will be recalculated below
                        solidColor: "#F3F4F6",
                        bgColors: ["#F3F4F6"],
                        useSolidBg: false
                    };
                    backgroundImages.push(item);

                    const newIdx = backgroundImages.length - 1;
                    const usedColors = Array.from(imageTimelineColors.values());
                    imageTimelineColors.set(newIdx, generateRandomColor(usedColors));
                }

                // v1.164: Robust Automatic Duration Redistribution
                // Always redistribute to ensure all images fit the available time
                const redistributionTarget = (totalAudioDur > 0) ? totalAudioDur : 120; // Fallback to 120s if audio not ready
                const equalDuration = redistributionTarget / backgroundImages.length;

                console.log(`[backgroundInput V3] Redistributing ${backgroundImages.length} images. Target: ${redistributionTarget.toFixed(2)}s, Individual: ${equalDuration.toFixed(2)}s`);

                backgroundImages.forEach(img => {
                    img.duration = equalDuration;
                });

                // Sincronizar IMEDIATAMENTE com o estado persistente
                if (typeof backgroundModeStates !== 'undefined') {
                    backgroundModeStates['image'] = [...backgroundImages];
                    console.log("[backgroundInput V3] backgroundModeStates['image'] synchronized.");
                }

                // v2.53: Garante que os tempos de início dos slots estão calculados
                if (typeof recalculateTimes === 'function') recalculateTimes();

                // Forçar aparecimento dos containers antes do render (V3 Hardened)
                const preCont = document.getElementById('imagesPreviewContainer');
                const lineCont = document.getElementById('imagesTimelineContainer');
                if (preCont) preCont.style.display = 'block';
                if (lineCont) lineCont.style.display = 'block';

                // Atualizar UI
                renderImagesList();

                // Atualizar prévia estática para usar a primeira imagem

                // v1.116: Resetar audio player para o início do trecho para mostrar a primeira imagem
                if (audioPlayer) {
                    const range = (typeof getActiveRange === 'function') ? getActiveRange() : { start: 0 };
                    audioPlayer.currentTime = range.start;
                }

                updatePreviewSize();
                updateStartButtonState(); // Atualizar estado do botão

                // Renderizar timeline se houver imagens e áudio carregado
                if (backgroundImages.length > 0) {
                    const timelineContainer = document.getElementById('imagesTimelineContainer');
                    if (timelineContainer) {
                        timelineContainer.style.display = 'block';
                        console.log("[backgroundInput DEBUG] Forcing timelineContainer display: block");
                        renderTimeline();
                    }
                }
            }
        } catch (err) {
            console.error("[backgroundInput DEBUG] Error in change listener:", err);
        }
    });

    // Controles de posicionamento da imagem
    document.querySelectorAll('.pos-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            // Remover classe active de todos os botões
            document.querySelectorAll('.pos-btn').forEach(b => {
                b.classList.remove('active');
                b.style.background = 'rgba(255,255,255,0.05)';
                b.style.border = '1px solid rgba(255,255,255,0.1)';
            });

            // Adicionar classe active ao botão clicado
            btn.classList.add('active');
            btn.style.background = 'var(--accent)';
            btn.style.border = '1px solid var(--accent)';

            // Atualizar posicionamento
            imagePosition = btn.getAttribute('data-pos');

            // Atualizar prévia PNG se houver imagem
            if (backgroundImages.length > 0) {
                updatePreviewSize();
            }
        });
    });

    // Função para calcular posicionamento da imagem
    function getImagePosition(bgImg, canvas, position, cache = null) {
        // v2.47 Safeguard: Ensure bgImg exists
        if (!bgImg) {
            return { drawX: 0, drawY: 0, drawWidth: canvas.width, drawHeight: canvas.height };
        }

        // v9.0: Cache Lookups to improve export fluidity
        let cacheKey = null;
        if (cache) {
            // Use src or a unique property to identify the image/video
            const src = bgImg.src || bgImg.currentSrc || (bgImg.dataset ? bgImg.dataset.src : '');
            cacheKey = `${src}_${canvas.width}x${canvas.height}_${position}`;
            if (cache.has(cacheKey)) return cache.get(cacheKey);
        }

        // Garantir que position seja válido
        if (!position || typeof position !== 'string') {
            position = 'center-center';
        }

        const canvasAspect = canvas.width / canvas.height;
        // v2.46: Handle both Image and Video elements
        const srcWidth = bgImg.naturalWidth || bgImg.videoWidth || bgImg.width || 1080;
        const srcHeight = bgImg.naturalHeight || bgImg.videoHeight || bgImg.height || 1920;
        const imgAspect = srcWidth / srcHeight;

        let drawWidth, drawHeight, drawX, drawY;

        // Determine scaling based on orientation (portrait vs landscape)
        if (canvasAspect < 1) {
            // Portrait canvas: fill height (100% height), width scaled proportionally
            drawHeight = canvas.height;
            drawWidth = srcWidth * (canvas.height / srcHeight);
        } else {
            // Landscape canvas: fill width (100% width), height scaled proportionally
            drawWidth = canvas.width;
            drawHeight = srcHeight * (canvas.width / srcWidth);
        }

        // Posicionamento horizontal
        const parts = position.split('-');
        const vertical = parts[0] || 'center';
        const horizontal = parts[1] || 'center';

        if (horizontal === 'left') {
            drawX = 0;
        } else if (horizontal === 'right') {
            drawX = canvas.width - drawWidth;
        } else {
            drawX = (canvas.width - drawWidth) / 2;
        }

        // Posicionamento vertical
        if (vertical === 'top') {
            drawY = 0;
        } else if (vertical === 'bottom') {
            drawY = canvas.height - drawHeight;
        } else {
            drawY = (canvas.height - drawHeight) / 2;
        }

        // v3.01: Aplicar manual pan se existir (multiplicado pelo tamanho do canvas)
        if (bgImg.manualPanX !== undefined || bgImg.manualPanY !== undefined) {
            drawX += (bgImg.manualPanX || 0) * canvas.width;
            drawY += (bgImg.manualPanY || 0) * canvas.height;
        }

        return { drawX, drawY, drawWidth, drawHeight };
    }

    // Função para atualizar posicionamento no preview
    function updatePreviewBackgroundPosition() {
        const thumbBg = document.getElementById('thumbBackground');
        const firstImage = backgroundImages.length > 0 ? backgroundImages[0] : null;

        if (thumbBg && firstImage) {
            // Usar URL do blob já criado
            thumbBg.src = firstImage.url;
            thumbBg.style.display = 'block';

            const dimensions = getVideoDimensions();
            const canvasAspect = dimensions.width / dimensions.height;

            const pos = firstImage.alignment || firstImage.position || 'center-center';
            thumbBg.style.objectPosition = pos.replace('-', ' ');

            // v3.04: Paridade total com o modal
            const manualZoom = firstImage.manualZoom || 1.0;
            const panXPercent = (firstImage.manualPanX || 0) * 100;
            const panYPercent = (firstImage.manualPanY || 0) * 100;
            thumbBg.style.transform = `translate(${panXPercent}%, ${panYPercent}%) scale(${manualZoom})`;
            thumbBg.style.transition = 'transform 0.05s linear';
            // v2.42: Consistent scaling for preview background
            if (canvasAspect < 1) {
                thumbBg.style.objectFit = 'contain';
                thumbBg.style.height = '100%';
                thumbBg.style.width = 'auto';
            } else {
                thumbBg.style.objectFit = 'contain';
                thumbBg.style.width = '100%';
                thumbBg.style.height = 'auto';
            }
        } else if (thumbBg) {
            thumbBg.style.display = 'none';
        }
    }

    // Funções globais para abrir/fechar modal de prévia do vídeo
    window.openVideoPreviewModal = function () {
        const videoPreviewModalEl = document.getElementById('videoPreviewModal');
        if (videoPreviewModalEl) {
            videoPreviewModalEl.classList.add('active');
            document.body.classList.add('video-preview-open');

            // Mover coração flutuante para dentro do modal
            const heartBtn = document.querySelector('.floating-heart-btn');
            const modalHeartWrapper = document.getElementById('modalHeartWrapper');
            if (heartBtn && modalHeartWrapper) {
                modalHeartWrapper.appendChild(heartBtn);
            }

            // Redimensionar modal proporcionalmente
            setTimeout(() => {
                if (window.resizeVideoPreviewModal) {
                    window.resizeVideoPreviewModal();
                }
                // v1.159: Re-anexar eventos sempre que abrir para garantir (caso DOM tenha mudado)
                if (typeof setupVideoPreviewModalEvents === 'function') {
                    setupVideoPreviewModalEvents();
                }
            }, 50);
        }
    };

    window.closeVideoPreviewModal = function () {
        const videoPreviewModalEl = document.getElementById('videoPreviewModal');
        const videoPreviewPlayer = document.getElementById('videoPreviewPlayer');

        if (videoPreviewModalEl) {
            videoPreviewModalEl.classList.remove('active');
            document.body.classList.remove('video-preview-open');
            document.body.classList.remove('modal-open'); // Ensure scroll is restored

            // Devolver coração flutuante para o body
            const heartBtn = document.querySelector('.floating-heart-btn');
            if (heartBtn) {
                document.body.appendChild(heartBtn);
            }
        }
        if (videoPreviewPlayer) {
            videoPreviewPlayer.pause();
        }
    };

    // v1.158: Setup explícito dos eventos do modal de prévia
    window.setupVideoPreviewModalEvents = function () {
        const modal = document.getElementById('videoPreviewModal');
        if (!modal) return;

        console.log('[ModalDebug] Configurando eventos do modal de prévia...');

        // v11.3: REMOVIDO CLONE DESSTRUTIVO (Limpava o src do player)
        // Usar onclick para evitar duplicação de listeners sem precisar clonar tudo
        const currentModal = modal;

        // Fechar ao clicar no X
        const closeBtns = currentModal.querySelectorAll('.close, .btn-close, .close-modal');
        console.log(`[ModalDebug] Encontrados ${closeBtns.length} botões de fechar.`);

        closeBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                console.log('[ModalDebug] Botão fechar clicado via listener explícito.');
                e.preventDefault();
                e.stopPropagation();
                window.closeVideoPreviewModal();
            });
            // v11.9: Forçar onclick inline também
            btn.onclick = (e) => {
                console.log('[ModalDebug] Botão fechar clicado via onclick.');
                e.preventDefault();
                window.closeVideoPreviewModal();
            }
        });

        // Fechar ao clicar no backdrop (fora do conteúdo)
        currentModal.addEventListener('click', (e) => {
            if (e.target === currentModal) {
                console.log('[ModalDebug] Backdrop clicado.');
                window.closeVideoPreviewModal();
            }
        });

        // Re-inicializar player se necessário (video element foi clonado)
        const newPlayer = document.getElementById('videoPreviewPlayer');
        if (newPlayer) {
            // Re-attach seek hack if needed or just let it be
        }
    }

    // Tentar configurar no load e também exportar para ser chamado se necessário
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', setupVideoPreviewModalEvents);
    } else {
        setupVideoPreviewModalEvents();
    }

    // Fechar modal de prévia com ESC
    document.addEventListener('keydown', (e) => {
        const videoPreviewModalEl = document.getElementById('videoPreviewModal');
        if (e.key === 'Escape' && videoPreviewModalEl?.classList.contains('active')) {
            window.closeVideoPreviewModal();
        }
    });


    // Verificar suporte para WebCodecs/MediaRecorder
    const isMediaRecorderSupported = typeof MediaRecorder !== 'undefined';
    const isWebCodecsSupported = typeof VideoEncoder !== 'undefined' && typeof AudioEncoder !== 'undefined';

    if (!isMediaRecorderSupported) {
        log('MediaRecorder não suportado neste navegador. Use Chrome, Firefox ou Edge moderno.');
        alert('MediaRecorder não suportado neste navegador. Use Chrome, Firefox ou Edge moderno.');
    }

    // Função para cancelar a geração
    function cancelGeneration() {
        log('Cancelando geração de vídeo...');
        currentGeneration.cancelled = true;

        // Limpar todos os timers rastreados
        if (currentGeneration.progressInterval) {
            clearInterval(currentGeneration.progressInterval);
            currentGeneration.progressInterval = null;
        }
        if (currentGeneration.stopTimeout) {
            clearTimeout(currentGeneration.stopTimeout);
            currentGeneration.stopTimeout = null;
        }

        // Parar reconhecimento de fala
        stopSpeechRecognition();

        // Parar MediaRecorder
        if (currentGeneration.recorder && (currentGeneration.recorder.state === 'recording' || currentGeneration.recorder.state === 'paused')) {
            try {
                currentGeneration.recorder.stop();
            } catch (e) {
                console.error('Erro ao parar recorder:', e);
            }
        }

        // Parar source de áudio
        if (currentGeneration.source) {
            try {
                currentGeneration.source.stop();
            } catch (e) {
                // Source já foi parado
            }
        }

        // Parar tracks de vídeo
        if (currentGeneration.videoStream) {
            currentGeneration.videoStream.getTracks().forEach(track => {
                track.stop();
            });
        }

        // Parar tracks de áudio
        if (currentGeneration.audioDestination && currentGeneration.audioDestination.stream) {
            currentGeneration.audioDestination.stream.getTracks().forEach(track => {
                track.stop();
            });
        }

        currentGeneration.isGenerating = false; // v11.3: Liberar preview renderer
        // Cancelar animação
        if (currentGeneration.animationFrameId) {
            cancelAnimationFrame(currentGeneration.animationFrameId);
        }

        // Limpar intervalo de progresso
        if (currentGeneration.progressInterval) {
            clearInterval(currentGeneration.progressInterval);
        }

        // Remover canvas do DOM
        if (currentGeneration.canvas && currentGeneration.canvas.parentNode) {
            currentGeneration.canvas.parentNode.removeChild(currentGeneration.canvas);
        }

        // Resetar estado mas MANTER cancelled = true para o callback onstop verificar
        currentGeneration.recorder = null;
        currentGeneration.source = null;
        currentGeneration.audioDestination = null;
        currentGeneration.videoStream = null;
        currentGeneration.animationFrameId = null;
        currentGeneration.progressInterval = null;
        currentGeneration.canvas = null;
        // NÃO resetar cancelled aqui - será resetado quando iniciar nova geração

        // Ocultar modal de progresso
        const progressModal = document.getElementById('progressModal');
        if (progressModal) {
            progressModal.classList.remove('active');
            // Desbloquear scroll no mobile
            document.body.classList.remove('modal-open');
        }

        // Fechar modal de prévia se estiver aberto
        const videoPreviewModal = document.getElementById('videoPreviewModal');
        if (videoPreviewModal) {
            videoPreviewModal.classList.remove('active');
            // Desbloquear scroll no mobile
            document.body.classList.remove('video-preview-open');
        }

        // Habilitar botão de gerar
        if (startBtn) startBtn.disabled = false;

        log('Geração cancelada.');
    }

    // Função para gerar vídeo com WebCodecs API
    // TODO:
    // [ ] Verify full flow from animation to final video rendering <!-- id: 13 -->
    async function _deprecated_generateVideoWithWebCodecs() {
        // v10.0: Bloquear Loop de Preview
        return; // NEUTRALIZED
        currentGeneration.isGenerating = true;

        const GenerationContext = {
            cancelled: false,
            activeTab: document.querySelector('input[name="backgroundType"]:checked')?.value || 'color',
            audioFile: audioInput.files[0],
            texts: {
                hit: document.getElementById('hitTextInput')?.value.trim() || 'Esse é o seu hit!',
                musicName: document.getElementById('musicNameInput')?.value.trim() || '',
                showMusicName: document.getElementById('showMusicName')?.checked !== false,
                phonePrefix: document.getElementById('phoneTextPrefix')?.value.trim() || 'Chama no PV',
                countryCode: document.getElementById('countryCode-telefone')?.textContent || '+55',
                phone: telefoneInput ? telefoneInput.value.trim() || '(99) 99999-9999' : '(99) 99999-9999',
                composers: compInput ? compInput.value || '' : '',
                showHit: document.getElementById('showHitText')?.checked !== false,
                showPhone: document.getElementById('showPhoneText')?.checked !== false,
                showComposers: document.getElementById('showComposersText')?.checked !== false,
                bgColor: backgroundColorInput ? backgroundColorInput.value : '#0b1220'
            },
            // Options - capturar fade da aba ativa
            fadein: true, // Default, será atualizado abaixo
            fadeout: true, // Default, será atualizado abaixo
            useRandomTransitions: document.getElementById('randomTransitions')?.checked || false,
            // Range (calcularemos abaixo)
            range: { start: 0, end: 0, duration: 0 },
            // v5.8: Captura segura sem window. para let globals
            backgroundImages: (typeof backgroundImages !== 'undefined' ? backgroundImages : []).map(img => ({ ...img })),
            images: [],
            captions: (typeof currentCaptions !== 'undefined' ? JSON.parse(JSON.stringify(currentCaptions)) : []),
            // v11.8: Margem superior dinâmica baseada no formato
            topMargin: 0,
            posCache: new Map() // v9.0 cache for image positions
        };

        // Calcular Top Margin
        if (socialFormatSelect) {
            const formatId = socialFormatSelect.value;
            const formatConfig = VIDEO_FORMATS.find(f => f.id === formatId);
            if (formatConfig && formatConfig.topMargin) {
                GenerationContext.topMargin = formatConfig.topMargin;
            } else if (formatId === 'custom') {
                GenerationContext.topMargin = 0.10; // Default para custom
            }
        }

        // Capturar fade settings da aba ativa
        let activeTabContainerId = 'backgroundColorContainer';
        if (GenerationContext.activeTab === 'image') activeTabContainerId = 'backgroundImagesOnlyContainer';
        else if (GenerationContext.activeTab === 'video_with_captions') activeTabContainerId = 'backgroundCaptionsContainer';
        else if (GenerationContext.activeTab === 'templates') activeTabContainerId = 'backgroundTemplatesContainer';

        const activeTabContainer = document.getElementById(activeTabContainerId);
        if (activeTabContainer) {
            const tabFadein = activeTabContainer.querySelector('.tab-fadein');
            const tabFadeout = activeTabContainer.querySelector('.tab-fadeout');
            GenerationContext.fadein = tabFadein ? tabFadein.checked : true;
            GenerationContext.fadeout = tabFadeout ? tabFadeout.checked : true;
        }

        // Resetar flag global para compatibilidade, mas usar Context internamente
        currentGeneration.cancelled = false;

        log('🔒 Iniciando geração com Contexto Isolado (' + GenerationContext.activeTab + ')');

        log('Gerando vídeo com WebCodecs API...');

        // Obter dimensões do formato selecionado
        const dimensions = getVideoDimensions();
        log(`Formato selecionado: ${dimensions.width}x${dimensions.height}`);

        // Criar canvas principal
        log('Criando canvas para vídeo...');
        const canvas = document.createElement('canvas');
        canvas.width = dimensions.width;
        canvas.height = dimensions.height;
        // v4.26 (Otimizado V6): alpha: false + desynchronized para ganho de FPS
        const ctx = canvas.getContext('2d', { alpha: false, desynchronized: true });

        // 2. ISOLAMENTO DO SLIDER
        // Identificar o container da aba ativa e ler APENAS dele
        let containerId = 'backgroundColorContainer';
        if (GenerationContext.activeTab === 'image') containerId = 'backgroundImagesOnlyContainer';
        else if (GenerationContext.activeTab === 'video_with_captions') containerId = 'backgroundCaptionsContainer';
        else if (GenerationContext.activeTab === 'templates') containerId = 'backgroundTemplatesContainer';

        const container = document.getElementById(containerId);
        let rsStartVal = 0;
        let rsEndVal = 100; // Default fallback

        console.log(`[SLIDER_DEBUG] Active Tab: ${GenerationContext.activeTab}`);

        // v11.9: Priorizar State Global (modeRanges) sobre o DOM
        // O DOM pode estar desatualizado ou oculto, mas o state é atualizado pelos eventos de input
        if (typeof modeRanges !== 'undefined' && modeRanges[GenerationContext.activeTab]) {
            rsStartVal = parseFloat(modeRanges[GenerationContext.activeTab].start);
            rsEndVal = parseFloat(modeRanges[GenerationContext.activeTab].end);
            log(`[Context] Usando State Global (modeRanges) para ${GenerationContext.activeTab}: ${rsStartVal}s - ${rsEndVal}s`);
        } else if (container) {
            // Fallback para DOM se state não existir
            const rsStart = container.querySelector('.rs-start');
            const rsEnd = container.querySelector('.rs-end');

            console.log(`[SLIDER_DEBUG] Container found:`, container !== null);
            console.log(`[SLIDER_DEBUG] .rs-start found:`, rsStart !== null, rsStart?.value);
            console.log(`[SLIDER_DEBUG] .rs-end found:`, rsEnd !== null, rsEnd?.value);

            if (rsStart && rsEnd) {
                rsStartVal = parseFloat(rsStart.value);
                rsEndVal = parseFloat(rsEnd.value);
                log(`[Context] Usando DOM Slider da aba ${GenerationContext.activeTab}: ${rsStartVal}s - ${rsEndVal}s`);
            } else {
                log(`[Context] ⚠️ Slider não encontrado no container ${containerId}, usando global`);
                const globalStart = document.getElementById('rangeStart');
                const globalEnd = document.getElementById('rangeEnd');
                rsStartVal = globalStart ? parseFloat(globalStart.value) : 0;
                rsEndVal = globalEnd ? parseFloat(globalEnd.value) : 100;
            }
        } else {
            log(`[Context] ⚠️ Container não encontrado e State ausente: ${containerId}`);
            const globalStart = document.getElementById('rangeStart');
            const globalEnd = document.getElementById('rangeEnd');
            rsStartVal = globalStart ? parseFloat(globalStart.value) : 0;
            rsEndVal = globalEnd ? parseFloat(globalEnd.value) : 100;
        }

        // 3. PROCESSAMENTO DE ÁUDIO
        log('Processando áudio...');
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const audioBuffer = await GenerationContext.audioFile.arrayBuffer();
        const decodedAudio = await audioContext.decodeAudioData(audioBuffer);
        const totalAudioDuration = decodedAudio.duration;

        // Validar e Clampar tempos
        const clampedStart = Math.min(Math.max(rsStartVal, 0), totalAudioDuration);
        const clampedEnd = Math.min(Math.max(rsEndVal, clampedStart + 0.1), totalAudioDuration);
        const exactDuration = clampedEnd - clampedStart;

        // Atualizar Contexto
        GenerationContext.range.start = clampedStart;
        GenerationContext.range.end = clampedEnd;
        GenerationContext.range.duration = exactDuration;

        // v5.4: Timing will be calculated later in the exporter block with robust scaling
        GenerationContext.timing = {
            imageStartTimes: [],
            imageDurations: []
        };

        log(`[Context] Duração FINAL: ${exactDuration.toFixed(3)}s (Início: ${clampedStart.toFixed(3)}s, Fim: ${clampedEnd.toFixed(3)}s)`);

        const duration = exactDuration; // Atalho local
        const sliceDuration = exactDuration;

        // Cortar áudio
        const sampleRate = decodedAudio.sampleRate;
        const channelData = decodedAudio.getChannelData(0);
        const startSample = Math.floor(clampedStart * sampleRate);
        // Usar a duração solicitada para calcular o endSample exato
        // Usar Math.ceil para garantir que sempre tenhamos samples suficientes
        const requiredSamples = Math.ceil(exactDuration * sampleRate);
        const endSample = Math.min(startSample + requiredSamples, channelData.length);
        const cutAudio = channelData.slice(startSample, endSample);
        // v2.49: Calculate duration based on visible segments if multiple images are used
        // Fix: Define vars early to avoid TDZ ReferenceError
        // selectedBackgroundType e useMultipleImages já foram definidos via GenerationContext.activeTab
        const selectedBackgroundType = GenerationContext.activeTab;
        const currentBgImages = GenerationContext.backgroundImages;
        const useMultipleImages = (GenerationContext.activeTab === 'image' || GenerationContext.activeTab === 'video_with_captions') && currentBgImages.length > 0;

        // v5.6: Logging status of images
        log(`[Context] Imagens encontradas: ${currentBgImages.length}, Modo: ${GenerationContext.activeTab}`);

        // v4.3: HARD CLAMP DURATION
        // A duração do vídeo é SEMPRE determinada pelo áudio cortado (slice), nunca pelas imagens.
        // As imagens que devem se adaptar ao tempo disponível, não o contrário.
        // duration já foi declarado acima como const duration = exactDuration

        if (useMultipleImages) {
            const totalSlotsDuration = currentBgImages.reduce((sum, img) => sum + (parseFloat(img.duration) || 0), 0);
            log(`[Video] Duração do Áudio (Corte): ${duration.toFixed(2)}s | Duração da Timeline (Imagens): ${totalSlotsDuration.toFixed(2)}s`);

            if (totalSlotsDuration > duration + 1.0) {
                log(`[Video] ALERTA: Timeline de imagens excede o corte de áudio. As imagens serão compactadas para caber em ${duration.toFixed(2)}s.`);
            }
        }

        log(`[Video] Config Final: Modo=${selectedBackgroundType}, Start=${clampedStart.toFixed(2)}s, Dur=${duration.toFixed(2)}s, TextDur=${window.getTextDisplayDuration()}s`);

        if (!duration || duration <= 0) {
            throw new Error('O trecho selecionado é muito curto ou inválido.');
        }

        // v7.77: Audio fade is now handled by GainNode in the generation loop for better multi-channel support
        log('Fades de áudio configurados (WebAudio Engine)...');

        log('Codificando vídeo com MediaRecorder (WebCodecs)...');

        // Verificar se foi cancelado
        if (currentGeneration.cancelled) {
            throw new Error('Geração cancelada pelo usuário');
        }

        // Mostrar modal de progresso
        const progressModal = document.getElementById('progressModal');
        const modalProgressPercent = document.getElementById('modalProgressPercent');
        const modalProgressTime = document.getElementById('modalProgressTime');
        const modalProgressBar = document.getElementById('modalProgressBar');
        const modalProgressStatus = document.getElementById('modalProgressStatus');
        const modalCancelBtn = document.getElementById('modalCancelBtn');

        // Mostrar modal
        if (progressModal) {
            progressModal.classList.add('active');
            // Bloquear scroll no mobile
            document.body.classList.add('modal-open');
        }
        if (modalProgressPercent) modalProgressPercent.textContent = '0%';
        if (modalProgressTime) modalProgressTime.textContent = '0s / 0s';
        if (modalProgressBar) modalProgressBar.style.width = '0%';
        if (modalProgressStatus) modalProgressStatus.textContent = 'Iniciando...';

        // Event listener para cancelar do modal
        if (modalCancelBtn) {
            modalCancelBtn.onclick = () => {
                currentGeneration.cancelled = true;
                if (progressModal) {
                    progressModal.classList.remove('active');
                    // Desbloquear scroll no mobile
                    document.body.classList.remove('modal-open');
                }
                if (startBtn) startBtn.disabled = false;
                cancelGeneration();
            };
        }

        // v2.67: Helper para atualizar progresso com segurança
        const updateProgress = (pct, text) => {
            const percentFull = Math.min(100, Math.max(0, pct)).toFixed(0) + '%';
            if (modalProgressPercent) modalProgressPercent.textContent = percentFull;
            if (modalProgressBar) modalProgressBar.style.width = percentFull;
            if (modalProgressStatus && text) modalProgressStatus.textContent = text;
        };

        if (startBtn) startBtn.disabled = true;

        // Phase 1: Audio Processing & Setup (0-10%)
        updateProgress(2, 'Preparando áudio...');
        // Obter dados do formulário para renderização (USANDO CONTEXTO)
        const composersTextForVideo = GenerationContext.texts.composers.replace(/,\s*/g, ' / ') || '';
        const phoneTextForVideo = `${GenerationContext.texts.phonePrefix} ${GenerationContext.texts.countryCode} ${GenerationContext.texts.phone}`;

        // Textos já capturados no contexto
        const hitText = GenerationContext.texts.hit;
        const phoneTextForVideoFinal = phoneTextForVideo; // Alias
        const bgColor = GenerationContext.texts.bgColor;

        // v2.83: Capturar estados do DOM uma única vez (mantido pelo contexto agora)
        const textDisplayDuration = window.getTextDisplayDuration();
        GenerationContext.texts.displayDuration = textDisplayDuration; // v12.9: Fix video rendering - pass duration to Context
        const enableSubtitlesEl = document.getElementById('enableAutoSubtitles');
        const isSubtitlesEnabled = enableSubtitlesEl?.checked || false;
        const isCaptionsMode = (GenerationContext.activeTab === 'video_with_captions');

        // v2.90: Log detalhado de timing para debug (sem delay)
        // ...

        // Obter opções de exibição de textos
        const showHitText = document.getElementById('showHitText')?.checked !== false;
        const showPhoneText = document.getElementById('showPhoneText')?.checked !== false;
        const showComposersText = document.getElementById('showComposersText')?.checked !== false;
        const textPosition = document.getElementById('textPosition')?.value || 'base';

        const fontFamily = document.getElementById('textFontFamily')?.value || 'Outfit';

        // v3.0: Capturar animações de texto selecionadas
        const textEntryAnimation = document.getElementById('textEntryAnimation')?.value || 'slideZoomRight';
        const textExitAnimation = document.getElementById('textExitAnimation')?.value || 'fadeOut';

        const transitionDuration = 1.0; // 1 segundo de transição (v7.9 Cinema Quality)
        const useRandomTransitions = document.getElementById('randomTransitions')?.checked || false;

        // Pré-carregar todas as imagens se houver múltiplas
        let loadedImages = [];

        // Pré-carregar logo Hitmaker Studio para garantir que esteja disponível desde o primeiro frame
        const preloadHitmakerLogo = new Promise((resolve) => {
            const hitmakerImg = new Image();
            hitmakerImg.crossOrigin = 'anonymous';
            hitmakerImg.onload = () => {
                window._hitmakerLogoPreloaded = hitmakerImg;
                resolve(hitmakerImg);
            };
            hitmakerImg.onerror = () => resolve(null);
            updateProgress(8, 'Carregando identidades visuais...');
            hitmakerImg.src = 'images/logo-hitmakerstudio - white - large.svg';
        });

        // Pré-carregar logo Acesse Compositor.top
        const preloadAcesseLogo = new Promise((resolve) => {
            const acesseImg = new Image();
            acesseImg.crossOrigin = 'anonymous';
            acesseImg.onload = () => {
                window._acesseLogoPreloaded = acesseImg;
                resolve(acesseImg);
            };
            acesseImg.onerror = () => resolve(null);
            acesseImg.src = 'images/acesse_compositor_top.svg';
        });

        await Promise.all([preloadHitmakerLogo, preloadAcesseLogo]);

        if (useMultipleImages) {
            updateProgress(10, `Carregando ${currentBgImages.length} arquivos de mídia...`);

            // v2.80: Restaurado loop for perdido
            for (let i = 0; i < currentBgImages.length; i++) {
                const bgImg = currentBgImages[i];

                // Update progress specific to item (10% to 25%)
                const startLoadProgress = 10;
                const endLoadProgress = 25;
                const progressPerItem = (endLoadProgress - startLoadProgress) / (backgroundImages.length || 1);
                const currentItemProgress = startLoadProgress + (i * progressPerItem);
                updateProgress(currentItemProgress, `Carregando mídia ${i + 1}/${backgroundImages.length}...`);

                let img;

                // Check if this is a placeholder slot (no real image)
                const isPlaceholder = !bgImg.file && (!bgImg.url || bgImg.url.includes('placeholder'));

                // v5.7: Log de carregamento para debug
                log(`[Loader] Item ${i}: File=${!!bgImg.file}, Type=${bgImg.file?.constructor?.name}, useVideo=${bgImg.useVideo}`);

                if (bgImg.useVideo) {
                    // v2.46: Skip image loading if it's a video slot to prevent hang (But load video element below)
                    img = null;
                    updateProgress(currentItemProgress, `Preparando vídeo ${i + 1}/${backgroundImages.length}...`);
                } else if (bgImg.file && bgImg.file instanceof Blob) {
                    // Load from file
                    img = await fileToImage(bgImg.file);
                } else if (!isPlaceholder && bgImg.url) {
                    // Load from URL (for AI-generated or uploaded images)
                    try {
                        img = await urlToImage(bgImg.url);
                    } catch (e) {
                        log(`Aviso: Falha ao carregar ${bgImg.url}, usando gradiente.`);
                        img = await createGradientImage(bgImg.bgColors, dimensions.width, dimensions.height);
                    }
                } else {
                    img = await createGradientImage(bgImg.bgColors, dimensions.width, dimensions.height);
                }

                // v2.36 FIX: Forçar decodificação da imagem para evitar stutters no primeiro frame (especialmente no zoom-in)
                if (img && img.decode) {
                    try {
                        await img.decode();
                    } catch (eDec) {
                        console.warn('Erro ao decodificar imagem (non-fatal):', eDec);
                    }
                }

                // v2.36 Video Support: Pre-load video if this slot is animated
                let videoEl = null;
                if (bgImg.useVideo && bgImg.videoUrl) {
                    updateProgress(currentItemProgress + (progressPerItem * 0.5), `Carregando vídeo ${i + 1}... (Isso pode demorar)`);
                    videoEl = document.createElement('video');
                    videoEl.src = bgImg.videoUrl;
                    videoEl.crossOrigin = 'anonymous';
                    videoEl.muted = true;
                    videoEl.preload = 'auto';
                    await new Promise((resolve) => {
                        videoEl.onloadedmetadata = () => resolve();
                        videoEl.oncanplaythrough = () => resolve();
                        videoEl.onerror = () => {
                            console.warn('Erro ao carregar vídeo do slot:', bgImg.videoUrl);
                            resolve();
                        };
                        setTimeout(resolve, 8000); // safety timeout increased for videos
                    });
                }

                loadedImages.push({
                    img: img,
                    video: videoEl,
                    useVideo: bgImg.useVideo && !!videoEl,
                    transitionType: useRandomTransitions ? getRandomTransition() : (bgImg.transitionType || bgImg.transition || 'fade')
                });
            }

            // Salvar no contexto isolado
            GenerationContext.images = loadedImages;
            GenerationContext.backgroundImages = backgroundImages; // v12.9: Fix video rendering - ensure backgroundImages available
            log('Imagens carregadas com sucesso');
            updateProgress(25, 'Mídias prontas. Organizando linha do tempo...');

            // v1.8 Strict check: Garantir que todas as imagens foram carregadas
            if (loadedImages.length !== backgroundImages.length) {
                throw new Error(`Erro de carregamento: ${backgroundImages.length} imagens esperadas, mas apenas ${loadedImages.length} carregadas. Verifique sua conexão.`);
            }
        }

        // Calcular durações individuais de cada imagem
        // IMPORTANTE: Usar as durações definidas na timeline (img.duration, img.startTime, img.endTime)
        // Mas ajustar proporcionalmente se a duração do áudio for diferente da duração da timeline
        let imageDurations = [];
        let imageStartTimes = [];
        if (useMultipleImages && currentBgImages.length > 0) {
            // v1.10: Calcular o final real da timeline para comparação
            // A timeline SEMPRE deve bater com o que o usuário viu no frontend
            const timelineActualEnd = currentBgImages.length > 0
                ? (currentBgImages[currentBgImages.length - 1].endTime || 0)
                : 0;
            const timelineTotalDuration = timelineActualEnd > 0 ? timelineActualEnd : duration;

            // Verificar se as imagens têm durações e tempos definidos pela timeline
            const hasTimelineData = currentBgImages.some(img =>
                (img.duration && img.duration > 0) ||
                (img.startTime !== undefined && img.endTime !== undefined)
            );

            // v1.11: Nova lógica de escala robusta
            // 1. Calcular a duração total atual da timeline guardada
            let currentTimelineTotal = 0;
            currentBgImages.forEach(img => {
                if (img.duration > 0) currentTimelineTotal += img.duration;
            });

            // 2. Se a timeline está vazia ou zerada, recalcular do zero (fallthrough)
            // 2. Validação Estrita (v1.13): TODOS os itens devem ter duração válida
            // Se UM item estiver sem duração, a timeline é considerada inválida para evitar NaNs
            let allItemsValid = true;
            currentBgImages.forEach(img => {
                if (!img.duration || typeof img.duration !== 'number' || isNaN(img.duration) || img.duration <= 0) {
                    allItemsValid = false;
                }
            });  // Se a validação estrita falhar, descartar timeline e usar fallback

            // v2.35 FIX: Detectar se estamos em modo SlideShow num RECORT (Snippet)
            const currentBackgroundType = document.querySelector('input[name="backgroundType"]:checked')?.value;
            // v4.1: Se estamos usando múltiplas imagens, devemos sempre verificar a escala
            // Ignoramos a timeline absoluta se ela estourar a duração do vídeo exportado
            const isElectedMode = (currentBackgroundType === 'image' || currentBackgroundType === 'video_with_captions');

            // Se a duração total das imagens for muito maior que a duração do vídeo (margem de 2s)
            // Significa que a timeline foi feita para a música toda, mas estamos exportando só um pedaço
            const isTimelineDesync = currentTimelineTotal > (duration + 2.0);

            // Forçar redistribuição se for um slideshow desincronizado
            const shouldForceDistribution = isElectedMode && isTimelineDesync;

            if (shouldForceDistribution) {
                log(`[Diag] Detectado Timeline > Clip (${currentTimelineTotal.toFixed(2)}s > ${duration.toFixed(2)}s). Forçando ajuste proporcional.`);
            }

            const hasValidTimeline = !shouldForceDistribution && allItemsValid && currentTimelineTotal > 0.1 && backgroundImages.length > 0;

            if (!allItemsValid) {
                log('[Diag] Aviso: Timeline contém itens com duração inválida/zerada. Usando distribuição uniforme.');
            }

            const fallbackDur = duration / (currentBgImages.length || 1);
            const totalInputDuration = currentBgImages.reduce((sum, img) => sum + (parseFloat(img.duration) || fallbackDur), 0);

            if (hasValidTimeline) {
                // v1.166: Universal robust scaling with Context population
                let scaleFactor = (totalInputDuration > 0) ? (duration / totalInputDuration) : 1.0;
                log(`[Exporter] Scaling: Factor=${scaleFactor.toFixed(4)}`);

                if (Math.abs(scaleFactor - 1) < 0.001) scaleFactor = 1.0;

                let cumulativeTime = 0;
                currentBgImages.forEach((img, index) => {
                    const imgDuration = (parseFloat(img.duration) || fallbackDur) * scaleFactor;
                    const imgStartTime = cumulativeTime;

                    imageStartTimes.push(imgStartTime);
                    imageDurations.push(imgDuration);

                    // CRITICAL: Also populate the Context for renderFrameSync
                    GenerationContext.timing.imageStartTimes.push(imgStartTime);
                    GenerationContext.timing.imageDurations.push(imgDuration);

                    cumulativeTime += imgDuration;
                });

                if (cumulativeTime < duration && imageDurations.length > 0) {
                    const diff = duration - cumulativeTime;
                    imageDurations[imageDurations.length - 1] += diff;
                    GenerationContext.timing.imageDurations[GenerationContext.timing.imageDurations.length - 1] += diff;
                }
            } else {
                // Fallback scaling if timeline wasn't strictly "valid"
                const scaleRatio = (totalInputDuration > 0) ? (duration / totalInputDuration) : 1.0;
                log(`[Exporter] Fallback Scaling (Ratio: ${scaleRatio.toFixed(3)})`);

                let cumulativeTime = 0;
                currentBgImages.forEach((img, index) => {
                    const scaledDur = (parseFloat(img.duration) || fallbackDur) * scaleRatio;
                    imageStartTimes.push(cumulativeTime);
                    imageDurations.push(scaledDur);

                    // CRITICAL: Also populate the Context for renderFrameSync
                    GenerationContext.timing.imageStartTimes.push(cumulativeTime);
                    GenerationContext.timing.imageDurations.push(scaledDur);

                    cumulativeTime += scaledDur;
                });
            }

            // Log final                             da configuração (v1.11)
            log(`[Diag] Config Completa: images=${loadedImages.length}, total=${duration.toFixed(2)}s, startTimes=${imageStartTimes.length}`);
            if (imageStartTimes.length > 0) {
                log(`[Diag] Checkpoints: [${imageStartTimes.map(t => t.toFixed(1)).join('s, ')}s]`);
            }
        }


        log(`[Video] Modo: ${selectedBackgroundType}, Slots=${currentBgImages.length}, Loaded=${loadedImages.length}`);
        log(`[Video] Clip: ${clampedStart.toFixed(2)}s -> ${clampedEnd.toFixed(2)}s (Dur: ${duration.toFixed(2)}s)`);
        log(`[Diag] Context Timing StartTimes: [${GenerationContext.timing.imageStartTimes.map(t => t.toFixed(1)).join('s, ')}s]`);
        log(`[Diag] Context Timing Durations: [${GenerationContext.timing.imageDurations.map(d => d.toFixed(1)).join('s, ')}s]`);

        const imageDuration = useMultipleImages ? (imageDurations.length > 0 ? imageDurations[0] : duration / currentBgImages.length) : duration;

        // Função auxiliar para encontrar qual imagem mostrar baseado no tempo
        function getImageIndexForTime(currentTime) {
            if (!useMultipleImages || imageStartTimes.length === 0) return 0;

            // v5.4 FIX: Converter tempo absoluto (currentTime) para tempo relativo ao clip
            // currentTime vem como tempo absoluto do áudio (ex: 23s, 24s, 25s...)
            // imageStartTimes agora são relativos ao clip (0s, 5s, 10s, 15s...)
            const relativeTime = currentTime - clampedStart;

            // v1.12: Otimização de busca e garantia de borda
            // Se passou do tempo da última, retorna a última
            const lastIdx = imageStartTimes.length - 1;
            if (relativeTime >= imageStartTimes[lastIdx]) {
                return Math.min(lastIdx, loadedImages.length - 1);
            }

            // Busca eficiente
            const idx = imageStartTimes.findIndex((startTime, i) => {
                const nextStartTime = imageStartTimes[i + 1] || Infinity;
                return relativeTime >= startTime && relativeTime < nextStartTime;
            });

            const result = idx >= 0 ? Math.min(idx, loadedImages.length - 1) : 0;

            // v5.5: Log de debug a cada 5 segundos
            if (!getImageIndexForTime._lastLog || Math.abs(currentTime - getImageIndexForTime._lastLog) >= 5) {
                getImageIndexForTime._lastLog = currentTime;
                log(`[ImgSelect] Time=${currentTime.toFixed(2)}s (rel=${relativeTime.toFixed(2)}s) -> Img#${result} (start=${imageStartTimes[result]?.toFixed(2)}s, dur=${imageDurations[result]?.toFixed(2)}s)`);
            }

            return result;
        }

        // Função auxiliar para obter tempo dentro da imagem atual
        function getTimeInCurrentImage(currentTime, imageIndex) {
            if (!useMultipleImages || imageStartTimes.length === 0) return currentTime - clampedStart;
            // v5.4: Converter para tempo relativo antes de subtrair imageStartTime
            const relativeTime = currentTime - clampedStart;
            return relativeTime - imageStartTimes[imageIndex];
        }

        // Funções de easing para transições suaves
        function easeInOutCubic(t) {
            return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        }

        function easeInOutQuad(t) {
            return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        }

        function easeOutCubic(t) {
            return 1 - Math.pow(1 - t, 3);
        }

        // Função para calcular zoom suave (30% maior -> tamanho original)
        function calculateSmoothZoom(progress) {
            // v6.0: Zoom Out (Standard Ken Burns) para paridade total com a prévia
            // Isso evita upscaling (pixelização) no final da imagem
            const t = Math.max(0, Math.min(1, progress));
            return 1.3 - (0.3 * t);
        }

        // Função para desenhar imagem com zoom suave e pan
        function drawImageWithZoom(ctx, img, pos, zoomProgress, manualZoom = 1.0, manualPanX = 0, manualPanY = 0) {
            // v2.49: Disable zoom for video sources
            const isVideo = img instanceof HTMLVideoElement;
            let zoom = isVideo ? 1 : calculateSmoothZoom(zoomProgress);

            // Debug: Log zoom calculation occasionally
            if (Math.random() < 0.01) { // 1% chance to avoid spam
                console.log(`[ZOOM_DEBUG] zoomProgress: ${zoomProgress.toFixed(3)}, calculatedZoom: ${zoom.toFixed(3)}, isVideo: ${isVideo}`);
            }

            // v2.99: Multiplicar pelo zoom manual
            zoom *= manualZoom;

            const scaledWidth = pos.drawWidth * zoom;
            const scaledHeight = pos.drawHeight * zoom;

            // v3.10: Calcular Offset do Pan (baseado no tamanho original para paridade com CSS translate + scale)
            const offsetX = manualPanX * pos.drawWidth;
            const offsetY = manualPanY * pos.drawHeight;

            const centerX = pos.drawX + (pos.drawWidth / 2) + offsetX;
            const centerY = pos.drawY + (pos.drawHeight / 2) + offsetY;

            const scaledX = centerX - (scaledWidth / 2);
            const scaledY = centerY - (scaledHeight / 2);

            ctx.drawImage(img, scaledX, scaledY, scaledWidth, scaledHeight);
        }

        // Função para aplicar transição entre duas imagens
        function applyTransition(ctx, img1, img2, progress, transitionType, pos1, pos2, zoomProgress1 = 1, zoomProgress2 = 0, manualZoom1 = 1.0, manualZoom2 = 1.0, manualPanX1 = 0, manualPanY1 = 0, manualPanX2 = 0, manualPanY2 = 0) {
            const w = canvas.width;
            const h = canvas.height;

            // v2.99 Multiplicar pelo zoom manual
            const zoom1_res = calculateSmoothZoom(zoomProgress1) * manualZoom1;
            const zoom2_res = calculateSmoothZoom(zoomProgress2) * manualZoom2;

            // Aplicar easing para suavizar todas as transições
            const easedProgress = easeInOutCubic(progress);
            const fadeProgress = easeInOutQuad(progress);

            // Calcular zoom para cada imagem baseado no progresso do zoom
            const zoom1 = calculateSmoothZoom(zoomProgress1);
            const zoom2 = calculateSmoothZoom(zoomProgress2);

            switch (transitionType) {
                case 'none':
                    // Sem transição - apenas mostrar a segunda imagem com zoom
                    drawImageWithZoom(ctx, img2, pos2, zoomProgress2, manualZoom2, manualPanX2, manualPanY2);
                    break;

                case 'fade':
                    // Crossfade
                    ctx.globalAlpha = 1;
                    drawImageWithZoom(ctx, img1, pos1, zoomProgress1, manualZoom1, manualPanX1, manualPanY1);
                    ctx.globalAlpha = fadeProgress;
                    drawImageWithZoom(ctx, img2, pos2, zoomProgress2, manualZoom2, manualPanX2, manualPanY2);
                    ctx.globalAlpha = 1;
                    break;

                case 'slideLeft': // Renamed to slide-left in diff, but keeping original name for now
                case 'slide-left':
                    // Slide Left (da direita para esquerda)
                    // Imagem 1 move para esquerda (-w)
                    // Imagem 2 entra da direita (+w para 0)
                    const slideL = w * easedProgress;

                    ctx.save();
                    ctx.translate(-slideL, 0);
                    drawImageWithZoom(ctx, img1, pos1, zoomProgress1, manualZoom1, manualPanX1, manualPanY1);
                    ctx.restore();

                    ctx.save();
                    ctx.translate(w - slideL, 0);
                    drawImageWithZoom(ctx, img2, pos2, zoomProgress2, manualZoom2, manualPanX2, manualPanY2);
                    ctx.restore();
                    break;

                case 'slideRight': // Renamed to slide-right in diff, but keeping original name for now
                case 'slide-right':
                    // Slide Right (da esquerda para direita)
                    // Imagem 1 move para direita (+w)
                    // Imagem 2 entra da esquerda (-w para 0)
                    const slideR = w * easedProgress;

                    ctx.save();
                    ctx.translate(slideR, 0);
                    drawImageWithZoom(ctx, img1, pos1, zoomProgress1, manualZoom1, manualPanX1, manualPanY1);
                    ctx.restore();

                    ctx.save();
                    ctx.translate(-w + slideR, 0);
                    drawImageWithZoom(ctx, img2, pos2, zoomProgress2, manualZoom2, manualPanX2, manualPanY2);
                    ctx.restore();
                    break;

                case 'slideUp': // Renamed to slide-up in diff, but keeping original name for now
                case 'slide-up':
                    // Slide Up (de baixo para cima)
                    const slideU = h * easedProgress;

                    ctx.save();
                    ctx.translate(0, -slideU);
                    drawImageWithZoom(ctx, img1, pos1, zoomProgress1, manualZoom1, manualPanX1, manualPanY1);
                    ctx.restore();

                    ctx.save();
                    ctx.translate(0, h - slideU);
                    drawImageWithZoom(ctx, img2, pos2, zoomProgress2, manualZoom2, manualPanX2, manualPanY2);
                    ctx.restore();
                    break;

                case 'slideDown': // Renamed to slide-down in diff, but keeping original name for now
                case 'slide-down':
                    // Slide Down (de cima para baixo)
                    const slideD = h * easedProgress;

                    ctx.save();
                    ctx.translate(0, slideD);
                    drawImageWithZoom(ctx, img1, pos1, zoomProgress1, manualZoom1, manualPanX1, manualPanY1);
                    ctx.restore();

                    ctx.save();
                    ctx.translate(0, -h + slideD);
                    drawImageWithZoom(ctx, img2, pos2, zoomProgress2, manualZoom2, manualPanX2, manualPanY2);
                    ctx.restore();
                    break;

                case 'zoom-in':
                    // Zoom In Transition: Imagem 1 aumenta e desaparece, Imagem 2 aparece aumentando
                    // Simplified crossfade with scale
                    ctx.globalAlpha = 1 - fadeProgress;
                    {
                        const zTrans1 = 1 + (0.5 * easedProgress); // Zoom extra during transition
                        // Nota: Para zoom-in transition, aplicamos um scale extra no contexto ou modificamos o manualZoom?
                        // Melhor aplicar scale no contexto para não alterar o cálculo de pan
                        // Mas drawImageWithZoom centraliza.
                        // Vamos simplificar passando um manualZoom alterado APENAS para efeito visual,
                        // mas o ideal seria usar drawImageWithZoom normalmente e scale no contexto.
                        // Para manter simples: draw normal com alpha.
                        drawImageWithZoom(ctx, img1, pos1, zoomProgress1, manualZoom1 * zTrans1, manualPanX1, manualPanY1);
                    }

                    ctx.globalAlpha = fadeProgress;
                    {
                        const zTrans2 = 0.5 + (0.5 * easedProgress); // Start smaller
                        drawImageWithZoom(ctx, img2, pos2, zoomProgress2, manualZoom2 * zTrans2, manualPanX2, manualPanY2);
                    }
                    ctx.globalAlpha = 1;
                    break;

                case 'zoomOut': // Renamed to zoom-out in diff, but keeping original name for now
                case 'zoom-out':
                    // Zoom Out Transition
                    ctx.globalAlpha = 1 - fadeProgress;
                    {
                        const zTrans1 = 1 - (0.5 * easedProgress);
                        drawImageWithZoom(ctx, img1, pos1, zoomProgress1, manualZoom1 * zTrans1, manualPanX1, manualPanY1);
                    }

                    ctx.globalAlpha = fadeProgress;
                    {
                        const zTrans2 = 1.5 - (0.5 * easedProgress);
                        drawImageWithZoom(ctx, img2, pos2, zoomProgress2, manualZoom2 * zTrans2, manualPanX2, manualPanY2);
                    }
                    ctx.globalAlpha = 1;
                    break;

                case 'wipeLeft':
                    const wipeL = w * (1 - easedProgress);
                    ctx.save();
                    ctx.beginPath();
                    ctx.rect(0, 0, wipeL, h);
                    ctx.clip();
                    drawImageWithZoom(ctx, img1, pos1, zoomProgress1, manualZoom1);
                    ctx.restore();
                    ctx.save();
                    ctx.beginPath();
                    ctx.rect(wipeL, 0, w - wipeL, h);
                    ctx.clip();
                    drawImageWithZoom(ctx, img2, pos2, zoomProgress2, manualZoom2);
                    ctx.restore();
                    break;

                case 'wipeRight':
                    const wipeR = w * easedProgress;
                    ctx.save();
                    ctx.beginPath();
                    ctx.rect(wipeR, 0, w - wipeR, h);
                    ctx.clip();
                    drawImageWithZoom(ctx, img1, pos1, zoomProgress1, manualZoom1);
                    ctx.restore();
                    ctx.save();
                    ctx.beginPath();
                    ctx.rect(0, 0, wipeR, h);
                    ctx.clip();
                    drawImageWithZoom(ctx, img2, pos2, zoomProgress2, manualZoom2);
                    ctx.restore();
                    break;

                default:
                    // Fallback para fade suave
                    ctx.globalAlpha = 1 - fadeProgress;
                    drawImageWithZoom(ctx, img1, pos1, zoomProgress1, manualZoom1);
                    ctx.globalAlpha = fadeProgress;
                    drawImageWithZoom(ctx, img2, pos2, zoomProgress2, manualZoom2);
                    ctx.globalAlpha = 1;
            }
        }

        // Pré-renderizar canvas de textos para evitar piscar durante animação
        log('Pré-renderizando textos...');
        const textCanvas = document.createElement('canvas');
        textCanvas.width = dimensions.width;
        textCanvas.height = dimensions.height;
        // Usar willReadFrequently para otimizar operações de leitura
        const textCtx = textCanvas.getContext('2d', { willReadFrequently: true });

        // Obter opções de exibição de textos (Contexto)
        const musicName = GenerationContext.texts.musicName;
        const showMusicName = GenerationContext.texts.showMusicName;

        // Renderizar textos uma única vez no canvas de texto (fundo transparente)
        await renderImagemFull(textCtx, textCanvas, composersTextForVideo, phoneTextForVideo, dimensions.width, dimensions.height, {
            backgroundColor: null, // Fundo transparente para sobrepor
            logoOpacity: 0.7,
            showContactBg: false,
            showComposersBg: false, // v2.36 FIX: Remover fundo dos compositores na renderização final
            hitText: hitText,
            showHitText: showHitText,
            showPhoneText: showPhoneText,
            showComposersText: showComposersText,
            musicName: musicName,
            showMusicName: showMusicName,
            textPosition: textPosition,
            fontFamily: fontFamily
        });


        // INICIAR TRANSCRIÇÃO ANTES DE COMEÇAR A RENDERIZAÇÃO
        // Isso garante que subtitlesData esteja preenchido quando renderFrameSync for chamada
        const enableSubtitles = document.getElementById('enableAutoSubtitles')?.checked;
        if (enableSubtitles && audioFile) {
            log('🔄 Iniciando transcrição ANTES da renderização...');
            const rangeStartEl = document.getElementById('rangeStart');
            const audioSegmentStartTime = rangeStartEl ? parseFloat(rangeStartEl.value) || 0 : 0;

            try {
                // Garantir que o audioPlayer esteja configurado
                if (audioPlayer) {
                    audioPlayer.currentTime = audioSegmentStartTime;
                }

                // Aguardar a transcrição ser concluída
                await startSpeechRecognition(audioPlayer, audioSegmentStartTime, audioFile);

                // Verificar se subtitlesData foi preenchido
                log('✅ Transcrição concluída! Legendas disponíveis:', subtitlesData.length);

                // Se ainda estiver vazio, aguardar um pouco mais (pode ser problema de timing)
                if (subtitlesData.length === 0) {
                    log('⚠️ subtitlesData ainda vazio após transcrição, aguardando...');
                    await new Promise(resolve => setTimeout(resolve, 500));
                    log('Legendas após espera:', subtitlesData.length);
                }
            } catch (subtitleError) {
                log('❌ Erro ao iniciar transcrição: ' + subtitleError.message);
                console.error('Erro completo:', subtitleError);
                // Continuar mesmo se a transcrição falhar
            }
        }

        // v2.49: Wait for video seek to complete
        async function waitForVideoSeek(v, targetTime) {
            return new Promise((resolve) => {
                const onSeeked = () => {
                    v.removeEventListener('seeked', onSeeked);
                    resolve();
                };
                v.addEventListener('seeked', onSeeked);
                // v2.49: Check if already there or very close
                if (Math.abs(v.currentTime - targetTime) < 0.01) {
                    v.removeEventListener('seeked', onSeeked);
                    resolve();
                    return;
                }
                v.currentTime = targetTime;
            });
        }

        // v2.49: Função ASSÍNCRONA para renderizar frame baseado no tempo atual (sem piscar)

        async function renderFrameSync(currentTime, Context) {
            try {
                // v12.9: Debug logging for rendering issues
                if (currentTime < 0.1 && !renderFrameSync._debugLogged) {
                    console.log('[RenderDebug] Context.activeTab:', Context.activeTab);
                    console.log('[RenderDebug] Context.images.length:', Context.images?.length || 0);
                    console.log('[RenderDebug] Context.backgroundImages.length:', Context.backgroundImages?.length || 0);
                    console.log('[RenderDebug] Context.texts.displayDuration:', Context.texts?.displayDuration);
                    renderFrameSync._debugLogged = true;
                }

                const canvas = currentGeneration.canvas;
                if (!canvas) return;
                const ctx = canvas.getContext('2d');

                // v7.8: Qualidade máxima para renderização final
                // v1.152: Optimized quality for Export (Speed vs Quality balance)
                ctx.imageSmoothingEnabled = true;
                ctx.imageSmoothingQuality = 'medium';

                // v7.11: Volume e Beat Pré-calculados (Usar tempo RELATIVO para escala)
                const clampedStart = Context.range.start;
                const relativeTime = currentTime - clampedStart;
                const exportFPS = Context.fps || 30; // v1.152: Default to 30 FPS for export
                const frameIdx = Math.floor(relativeTime * exportFPS);
                const currentVol = (window._precomputedVols && window._precomputedVols[frameIdx]) || 0;
                const frameBeat = (window._precomputedBeats && window._precomputedBeats[frameIdx]) || 0;


                // v7.11: Preparar variáveis de texto para evitar ReferenceError
                const composersTextForVideo = Context.texts.composers.replace(/,\s*/g, ' / ') || '';
                const phoneTextForVideo = `${Context.texts.phonePrefix} ${Context.texts.countryCode} ${Context.texts.phone}`;

                // Step 1: Background Layer
                ctx.fillStyle = Context.texts.bgColor;
                ctx.fillRect(0, 0, canvas.width, canvas.height);

                if (Context.activeTab === 'templates') {
                    // v4.23: Render Template Engine in Export mode
                    if (window.templateConfig) {
                        const bgConfig = window.templateConfig.background;
                        // v6.20: Fallback seguro para modo de fundo (default: animation)
                        const bgMode = bgConfig.mode || 'animation';

                        if (bgMode === 'manual' && bgConfig.element) {
                            const el = bgConfig.element;
                            if (bgConfig.manualType === 'video') {
                                if (el.duration > 0) {
                                    const loopTime = currentTime % el.duration;
                                    if (Math.abs(el.currentTime - loopTime) > 0.15) {
                                        el.currentTime = loopTime;
                                        await waitForVideoSeek(el, loopTime);
                                    }
                                    ctx.drawImage(el, 0, 0, canvas.width, canvas.height);
                                }
                            } else {
                                if (el.complete) ctx.drawImage(el, 0, 0, canvas.width, canvas.height);
                            }
                        } else if (bgMode === 'static' && (bgConfig.staticElement || bgConfig.staticUrl)) {
                            // v1.152: Optimized Static Background rendering
                            const img = bgConfig.staticElement;
                            if (img && (img.complete || img.naturalWidth > 0)) {
                                // Calculate dimensions with margin
                                const topMarginPx = Math.floor(canvas.height * (Context.topMargin || 0));
                                const availableHeight = canvas.height - topMarginPx;

                                // Cache position for the duration of this render call if not already cached
                                if (!Context._bgPosCache || Context._bgPosCache.img !== img || Context._bgPosCache.margin !== topMarginPx) {
                                    Context._bgPosCache = {
                                        img: img,
                                        margin: topMarginPx,
                                        pos: window.getCoverPosition(img, canvas.width, availableHeight)
                                    };
                                }
                                const pos = Context._bgPosCache.pos;

                                // Fill top margin with bg color
                                if (topMarginPx > 0) {
                                    ctx.fillStyle = Context.texts.bgColor || '#000';
                                    ctx.fillRect(0, 0, canvas.width, topMarginPx);
                                }

                                // v5.28: Apply scale and dragging offsets in export
                                const scale = bgConfig.staticScale || 1.0;
                                const sWidth = pos.drawWidth * scale;
                                const sHeight = pos.drawHeight * scale;

                                const centeredX = (canvas.width - sWidth) / 2;
                                const centeredY = (availableHeight - sHeight) / 2;

                                const finalX = centeredX + (bgConfig.offsetX || 0);
                                const finalY = centeredY + topMarginPx + (bgConfig.offsetY || 0);

                                ctx.drawImage(img, finalX, finalY, sWidth, sHeight);
                            } else {
                                // Fallback just in case
                                ctx.fillStyle = Context.texts.bgColor || '#000';
                                ctx.fillRect(0, 0, canvas.width, canvas.height);
                            }
                        } else if (bgMode === 'animation') {
                            const animId = bgConfig.animationId;
                            const animParams = bgConfig.params || {};

                            if (animId === 'liquid_blobs' && typeof drawLiquidBlobs === 'function') {
                                drawLiquidBlobs(ctx, canvas.width, canvas.height, animParams, currentVol, frameBeat, currentTime);
                            } else if (animId === 'cosmic_voyage' && typeof drawCosmicVoyage === 'function') {
                                drawCosmicVoyage(ctx, canvas.width, canvas.height, animParams, currentVol, frameBeat, currentTime);
                            } else if (animId === 'overlapping_waves' && typeof drawOverlappingWaves === 'function') {
                                drawOverlappingWaves(ctx, canvas.width, canvas.height, animParams, currentVol, frameBeat, currentTime);
                            } else if (animId === 'equalizer_bars' && typeof drawEqualizerBars === 'function') {
                                // Simular espectro completo (64 bandas) baseado no volume e beat
                                const barCount = 64;
                                const simulatedData = new Uint8Array(barCount);
                                const smoothing = animParams.smoothing || 0.7;
                                const baseGain = 0.6; // Reduzido

                                for (let i = 0; i < barCount; i++) {
                                    const n = i / barCount;
                                    let val = 0;

                                    if (n < 0.2) { // Bass
                                        val = (currentVol * 255) + (frameBeat * 255 * 0.5);
                                    } else if (n < 0.6) { // Mids
                                        val = (currentVol * 255) * (1 - (n - 0.2) * 2);
                                    } else { // Highs - Boosted from 0.2 to 0.4
                                        val = (currentVol * 255 * 0.4);
                                    }

                                    const jitter = 0.3 * (1 - smoothing);
                                    val *= (1 - jitter + jitter * Math.sin(currentTime * 10 + i * 0.5));
                                    simulatedData[i] = Math.min(255, Math.max(0, val));
                                }
                                drawEqualizerBars(ctx, canvas.width, canvas.height, animParams, simulatedData);
                            }
                        } else if (bgMode === 'color') {
                            ctx.fillStyle = bgConfig.color || '#0b1220';
                            ctx.fillRect(0, 0, canvas.width, canvas.height);
                        }

                        // v5.0: Render Logo usando função unificada
                        const logo = window.templateConfig.logo;
                        if (logo.url && logo.visible) {
                            if (!window._templateLogoCache || window._templateLogoCache.src !== logo.url) {
                                window._templateLogoCache = new Image();
                                window._templateLogoCache.src = logo.url;
                            }
                            drawTemplateLogo(ctx, logo, window._templateLogoCache, canvas.width, canvas.height);
                        }

                        if (window.templateConfig.captions && window.templateConfig.captions.enabled) {
                            // v7.99: Use Context.captions for isolation
                            if ((!Context.captions || Context.captions.length === 0) && typeof subtitlesData !== 'undefined' && subtitlesData.length > 0) {
                                Context.captions = subtitlesData;
                            }
                            drawCaptions(ctx, canvas.width, canvas.height, currentTime, {
                                isExport: true,
                                captions: Context.captions
                            });
                        }
                    }
                } else if ((Context.activeTab === 'image' || Context.activeTab === 'video_with_captions') && Context.images.length > 0) {
                    const loadedImages = Context.images;
                    const backgroundImages = Context.backgroundImages;
                    const imageStartTimes = Context.timing.imageStartTimes;
                    const imageDurations = Context.timing.imageDurations;
                    const duration = Context.range.duration;
                    const clampedStart = Context.range.start;

                    const getImageIndexForTime = (time) => {
                        const relTime = time - clampedStart;
                        const idx = imageStartTimes.findIndex((st, i) => {
                            const nextSt = imageStartTimes[i + 1] || Infinity;
                            return relTime >= st - 0.001 && relTime < nextSt;
                        });
                        return idx >= 0 ? Math.min(idx, loadedImages.length - 1) : 0;
                    };

                    const getTimeInCurrentImage = (time, idx) => {
                        return (time - clampedStart) - imageStartTimes[idx];
                    };

                    // Calcular qual imagem mostrar
                    let imageIndex = getImageIndexForTime(currentTime);
                    let timeInCurrentImage = getTimeInCurrentImage(currentTime, imageIndex);

                    // v5.5 Safeguard: Ensure backgroundImages item exists
                    if (!backgroundImages[imageIndex]) {
                        if (backgroundImages && backgroundImages.length > 0) {
                            if (currentTime < (clampedStart + 0.1)) {
                                log(`[Safe] Usando fallback para imagem 0 (Log Único)`);
                            }
                            imageIndex = 0;
                            timeInCurrentImage = currentTime - (clampedStart + (imageStartTimes[0] || 0));
                        } else {
                            // Se não houver imagens, desenhamos apenas o fundo mas NÃO paramos o loop
                            return;
                        }
                    }

                    const currentImageDuration = imageDurations[imageIndex];

                    // Função auxiliar para calcular zoom unificado
                    const getUnifiedZoomProgress = (idx, time) => {
                        if (!backgroundImages[idx]) return 0;

                        const start = imageStartTimes[idx];
                        const dur = imageDurations[idx];
                        const transIn = idx > 0 && backgroundImages[idx - 1] ? (backgroundImages[idx - 1].transitionDuration || 1.0) : 0;
                        const transOut = (idx < loadedImages.length - 1 && backgroundImages[idx] && (backgroundImages[idx].transitionType || backgroundImages[idx].transition) !== 'none') ? (backgroundImages[idx].transitionDuration || 1.0) : 0;

                        const totalStart = start - transIn;
                        const totalVisibleDur = dur + transIn + transOut;

                        const progress = Math.max(0, Math.min(((time - clampedStart) - totalStart) / (totalVisibleDur || 1), 1));
                        return progress;
                    };
                    // Usar duração de transição individual da imagem atual, ou padrão de 2s
                    const currentTransitionDuration = backgroundImages[imageIndex]?.transitionDuration || 1.0;
                    // Verificar se a transição não é 'none' e se estamos no período de transição
                    const currentTransitionType = backgroundImages[imageIndex]?.transitionType || backgroundImages[imageIndex]?.transition || 'fade';
                    const hasTransition = currentTransitionType !== 'none';
                    const isInTransition = hasTransition && timeInCurrentImage >= (currentImageDuration - currentTransitionDuration) && imageIndex < loadedImages.length - 1;

                    if (isInTransition) {
                        // Estamos em período de transição
                        // Estamos em período de transição
                        const transitionProgress = (timeInCurrentImage - (currentImageDuration - currentTransitionDuration)) / currentTransitionDuration;
                        const nextIndex = imageIndex + 1;

                        // v2.46: Determine source elements first to avoid using null img for videos
                        let source1 = loadedImages[imageIndex].img;
                        if (loadedImages[imageIndex].useVideo) {
                            const v1 = loadedImages[imageIndex].video;
                            // v2.47 Safeguard: Check duration to avoid NaN
                            if (v1 && v1.duration > 0) {
                                // v2.49: No loop (no modulo), clamp to duration
                                const vTime = Math.min(timeInCurrentImage, v1.duration - 0.01);
                                if (!Context.isPlayback) {
                                    await waitForVideoSeek(v1, vTime);
                                } else {
                                    // Em playback real-time, apenas garantimos que o vídeo está no tempo certo via play()
                                    // Mas evitamos o seek() bloqueante se ele já estiver próximo
                                    if (Math.abs(v1.currentTime - vTime) > 0.5) v1.currentTime = vTime;
                                }
                                source1 = v1;
                            }
                        }

                        let source2 = loadedImages[nextIndex].img;
                        const timeInNextImage = getTimeInCurrentImage(currentTime, nextIndex);
                        if (loadedImages[nextIndex].useVideo) {
                            const v2 = loadedImages[nextIndex].video;
                            // v2.47 Safeguard: Check duration to avoid NaN
                            if (v2 && v2.duration > 0) {
                                // v2.49: No loop (no modulo), clamp to duration
                                const vTime = Math.max(0, Math.min(timeInNextImage, v2.duration - 0.01));
                                if (!Context.isPlayback) {
                                    await waitForVideoSeek(v2, vTime);
                                } else {
                                    if (Math.abs(v2.currentTime - vTime) > 0.5) v2.currentTime = vTime;
                                }
                                source2 = v2;
                            }
                        }

                        // Usarposição individual de cada imagem/video
                        const currentImagePosition = backgroundImages[imageIndex]?.alignment || backgroundImages[imageIndex]?.position || 'center-center';
                        const nextImagePosition = backgroundImages[nextIndex]?.alignment || backgroundImages[nextIndex]?.position || 'center-center';

                        const pos1 = getImagePosition(source1, canvas, currentImagePosition, Context.posCache);
                        const pos2 = getImagePosition(source2, canvas, nextImagePosition, Context.posCache);

                        // Calcular progresso do zoom para cada imagem usando a lógica unificada
                        const zoomProgress1 = getUnifiedZoomProgress(imageIndex, currentTime);
                        const zoomProgress2 = getUnifiedZoomProgress(nextIndex, currentTime);

                        const manualZoom1 = backgroundImages[imageIndex]?.manualZoom || 1.0;
                        const manualZoom2 = backgroundImages[nextIndex]?.manualZoom || 1.0;

                        // v3.10: Capturar Pan Manual
                        const manualPanX1 = backgroundImages[imageIndex]?.manualPanX || 0;
                        const manualPanY1 = backgroundImages[imageIndex]?.manualPanY || 0;
                        const manualPanX2 = backgroundImages[nextIndex]?.manualPanX || 0;
                        const manualPanY2 = backgroundImages[nextIndex]?.manualPanY || 0;

                        // v2.47 Safeguard: Only draw if at least one source exists
                        if (source1 || source2) {
                            applyTransition(ctx, source1 || source2, source2 || source1, transitionProgress, currentTransitionType, pos1, pos2, zoomProgress1, zoomProgress2, manualZoom1, manualZoom2, manualPanX1, manualPanY1, manualPanX2, manualPanY2);
                        }
                    } else {
                        // Mostrar imagem atual sem transição (com efeito de zoom suave)
                        let source = loadedImages[imageIndex].img;
                        if (loadedImages[imageIndex].useVideo) {
                            const v = loadedImages[imageIndex].video;
                            // v2.47 Safeguard: Check duration to avoid NaN
                            if (v && v.duration > 0) {
                                // v2.49: No loop (no modulo), clamp to duration
                                const vTime = Math.min(timeInCurrentImage, v.duration - 0.01);
                                if (!Context.isPlayback) {
                                    await waitForVideoSeek(v, vTime);
                                } else {
                                    if (Math.abs(v.currentTime - vTime) > 0.5) v.currentTime = vTime;
                                }
                                source = v;
                            }
                        }

                        const currentImagePosition = backgroundImages[imageIndex]?.alignment || backgroundImages[imageIndex]?.position || 'center-center';
                        const pos = getImagePosition(source, canvas, currentImagePosition, Context.posCache);
                        // Usar a mesma lógica unificada para garantir continuidade total
                        const zoomProgress = getUnifiedZoomProgress(imageIndex, currentTime);
                        const manualZoom = backgroundImages[imageIndex]?.manualZoom || 1.0;
                        const manualPanX = backgroundImages[imageIndex]?.manualPanX || 0;
                        const manualPanY = backgroundImages[imageIndex]?.manualPanY || 0;

                        // v2.47 Safeguard: Only draw if source exists
                        if (source) {
                            drawImageWithZoom(ctx, source, pos, zoomProgress, manualZoom, manualPanX, manualPanY);
                        }
                    }
                } else if (Context.images.length === 1) {
                    const loadedImages = Context.images;
                    const duration = Context.range.duration;
                    const clampedStart = Context.range.start;
                    // Apenas uma imagem (com efeito de zoom suave)
                    let source = loadedImages[0].img;
                    if (loadedImages[0].useVideo) {
                        const v = loadedImages[0].video;
                        // v2.47 Safeguard: Check duration to avoid NaN
                        if (v && v.duration > 0) {
                            // v2.49: No loop (no modulo), clamp to duration
                            const vTime = Math.min(currentTime, v.duration - 0.01);
                            await waitForVideoSeek(v, vTime);
                            source = v;
                        }
                    }
                    const firstImagePosition = Context.backgroundImages[0]?.alignment || Context.backgroundImages[0]?.position || 'center-center';
                    const pos = getImagePosition(source, canvas, firstImagePosition, Context.posCache);
                    // Calcular progresso do zoom baseado no tempo total (0 = início, 1 = fim)
                    // Garantir que o zoom comece imediatamente
                    const zoomProgress = duration > 0
                        ? Math.max(0, Math.min(((currentTime - clampedStart) / duration), 1))
                        : 0;

                    // v2.47 Safeguard: Only draw if source exists
                    if (source) {
                        // v3.10: Suporte a Pan manual para imagem única (fallback)
                        const manualZoom = Context.backgroundImages[0]?.manualZoom || 1.0;
                        const manualPanX = Context.backgroundImages[0]?.manualPanX || 0;
                        const manualPanY = Context.backgroundImages[0]?.manualPanY || 0;
                        drawImageWithZoom(ctx, source, pos, zoomProgress, manualZoom, manualPanX, manualPanY);
                    }
                }

                // Desenhar Legendas (IA) se ativo
                // v2.83: Usar estado capturado isCaptionsMode
                const isCaptionsMode = (Context.activeTab === 'video_with_captions');
                if (isCaptionsMode && Context.images.length > 0) {
                    // v1.43: Usar legenda do Slot/Imagem atual para respeitar reordenação
                    const captionIdx = getImageIndexForTime(currentTime);
                    const captionText = backgroundImages[captionIdx]?.caption;

                    if (captionText && captionText !== INSTRUMENTAL_PLACEHOLDER) {
                        const fontSize = dimensions.width * 0.045; // 4.5% da largura
                        ctx.save();
                        ctx.font = `bold ${fontSize}px "Outfit", sans-serif`;
                        ctx.textAlign = 'center';
                        ctx.textBaseline = 'bottom';

                        const x = canvas.width / 2;
                        const y = canvas.height * 0.90; // v1.25: Ajustado para o limite inferior da área de legenda
                        const maxWidth = canvas.width * 0.70; // v1.25: 70% da largura (15% margem cada lado)
                        const lineHeight = fontSize * 1.25;

                        // Sombra e contorno para legibilidade
                        ctx.shadowColor = 'rgba(0,0,0,0.8)';
                        ctx.shadowBlur = 10;
                        ctx.lineWidth = dimensions.width * 0.005; // Contorno proporcional
                        ctx.strokeStyle = '#000';
                        ctx.fillStyle = '#fff';

                        // v1.25: Usar novo sistema de wrapping que cresce para cima
                        wrapTextBottomUp(ctx, captionText, x, y, maxWidth, lineHeight, 0, true);

                        ctx.restore();
                    }
                }

                // v2.1: Use totalDuration (full song) to ensure closing screen only appears at the very end
                // v2.4 FIX: Usar (clampedStart + duration) para garantir que a tela final apareça no fim do VÍDEO GERADO (seja musica toda ou trecho)
                const finalFrameDuration = 1.0; // 1 segundo de propaganda
                const videoEndTime = clampedStart + duration;
                // v2.38 FIX: Use videoEndTime (clampedStart + duration) for more precise final frame detection
                const isFinalFrame = currentTime >= (videoEndTime - finalFrameDuration - 0.05) && currentTime <= (videoEndTime + 0.1);

                // Desenhar logos permanentes (exceto no frame final)
                if (!isFinalFrame) {
                    const margin = dimensions.width * 0.05; // 5% de margem
                    const acesseLogoWidth = dimensions.width * 0.30; // 30% da largura para acesse
                    const hitmakerLogoWidth = dimensions.width * 0.20; // 20% da largura para hitmaker

                    // Obter logos pré-carregadas
                    const acesseLogo = window._acesseLogoPreloaded;
                    const hitmakerLogo = window._hitmakerLogoPreloaded;

                    // Calcular altura baseada na logo acesse (ambas terão a mesma altura)
                    let logoHeight = 0;
                    if (acesseLogo && acesseLogo.complete && acesseLogo.naturalWidth > 0) {
                        logoHeight = acesseLogoWidth * (acesseLogo.naturalHeight / acesseLogo.naturalWidth);
                    } else if (hitmakerLogo && hitmakerLogo.complete && hitmakerLogo.naturalWidth > 0) {
                        // Fallback: usar proporção da hitmaker se acesse não carregou
                        logoHeight = hitmakerLogoWidth * (hitmakerLogo.naturalHeight / hitmakerLogo.naturalWidth);
                    }

                    // 1. Logo Acesse Compositor.top (canto superior esquerdo)
                    if (acesseLogo && acesseLogo.complete && acesseLogo.naturalWidth > 0) {
                        ctx.save();
                        // Aplicar opacidade igual à logo original (0.7)
                        ctx.globalAlpha = 0.7;
                        // Sombra como a logo original
                        ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
                        ctx.shadowBlur = 10;
                        ctx.shadowOffsetX = 3;
                        ctx.shadowOffsetY = 3;

                        ctx.drawImage(
                            acesseLogo,
                            margin,
                            margin,
                            acesseLogoWidth,
                            logoHeight
                        );
                        ctx.restore();
                    }

                    // 2. Logo Hitmaker Studio (canto superior direito)
                    if (hitmakerLogo && hitmakerLogo.complete && hitmakerLogo.naturalWidth > 0) {
                        ctx.save();
                        // Aplicar opacidade igual à logo original (0.7)
                        ctx.globalAlpha = 0.7;
                        // Sombra como a logo original
                        ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
                        ctx.shadowBlur = 10;
                        ctx.shadowOffsetX = 3;
                        ctx.shadowOffsetY = 3;

                        ctx.drawImage(
                            hitmakerLogo,
                            dimensions.width - hitmakerLogoWidth - margin,
                            margin,
                            hitmakerLogoWidth,
                            logoHeight
                        );
                        ctx.restore();
                    }
                }


                // v2.79: Refinamento - Só renderizar texto se não estiver no frame final OU se o vídeo for muito curto ( < 3s )
                // Na verdade, o ideal é renderizar o texto ANTES de isFinalFrame decidir se vai limpar a tela.
                // Mas o sistema atual limpa a tela no renderFinalFrame.
                // Mudança: Se isFinalFrame for verdadeiro, renderFinalFrame é chamado, e ele limpa a tela.
                // Se quisermos o texto no frame final, teríamos que chamá-lo DEPOIS.
                // Decisão: Manter o texto e o frame final separados para evitar poluição visual, 
                // mas garantir que isFinalFrame só apareça se o vídeo tiver no mínimo 2 segundos.
                const minVideoDurationForFinalFrame = 2.0;

                if (isFinalFrame && duration >= minVideoDurationForFinalFrame) {
                    // v2.83: Passar selectedBackgroundType
                    renderFinalFrame(ctx, canvas, dimensions.width, dimensions.height, currentTime - (videoEndTime - finalFrameDuration), finalFrameDuration, selectedBackgroundType);
                } else {
                    // v2.83: Usar textDisplayDuration capturado no início
                    // v12.9: Use Context.texts.displayDuration for correct text visibility
                    const textDisplayDuration = Context.texts.displayDuration || 0;

                    // v2.90: Refactored timing - removed delay, text starts immediately
                    const animIn = 1.0;
                    const animOut = 1.0;
                    const timeInClip = currentTime - clampedStart;
                    let textAnimationProgress = 0;

                    if (textDisplayDuration === 0) {
                        // Permanent text - fade in and stay
                        textAnimationProgress = Math.min(1, timeInClip / animIn);
                    } else {
                        // v7.96: Adaptar durações para clips curtos
                        // Se animIn(1) + dur + animOut(1) > totalDuration, encurtamos proporcionalmente
                        let effectiveDur = textDisplayDuration;
                        let effectiveAnimIn = animIn;
                        let effectiveAnimOut = animOut;

                        const totalNeeded = animIn + textDisplayDuration + animOut;
                        if (totalNeeded > duration) {
                            const ratio = duration / totalNeeded;
                            effectiveAnimIn *= ratio;
                            effectiveAnimOut *= ratio;
                            effectiveDur *= ratio;
                        }

                        const stableStart = effectiveAnimIn;
                        const stableEnd = stableStart + effectiveDur;
                        const fadeOutEnd = stableEnd + effectiveAnimOut;

                        if (timeInClip <= stableStart) {
                            textAnimationProgress = timeInClip / (effectiveAnimIn || 0.1);
                        } else if (timeInClip <= stableEnd) {
                            textAnimationProgress = 1;
                        } else if (timeInClip <= fadeOutEnd) {
                            textAnimationProgress = 1 - (timeInClip - stableEnd) / (effectiveAnimOut || 0.1);
                        } else {
                            textAnimationProgress = 0;
                        }
                    }

                    // v2.88: removed heavy logging per frame to improve performance


                    // v2.89: Log quando texto fica visível pela primeira vez
                    if (textAnimationProgress > 0 && !renderFrameSync._firstVisibleLogged) {
                        console.log(`[TextRender] ✓ Texto ficou visível pela primeira vez aos ${timeInClip.toFixed(2)}s (currentTime: ${currentTime.toFixed(2)}s, progress: ${textAnimationProgress.toFixed(2)})`);
                        renderFrameSync._firstVisibleLogged = true;
                    }

                    // Só renderizar textos se o progresso for maior que 0
                    if (textAnimationProgress > 0) {
                        // v3.0: Determinar se estamos na fase de entrada ou saída baseado no tempo
                        const stableStart = animIn;
                        const stableEnd = stableStart + textDisplayDuration;
                        const isEntryPhase = timeInClip <= stableStart;

                        // Renderizar textos com animação de entrada/saída
                        renderTextsWithAnimation(ctx, canvas, composersTextForVideo, phoneTextForVideo, dimensions.width, dimensions.height, {
                            animationProgress: textAnimationProgress,
                            isEntryPhase: isEntryPhase,
                            hitText: hitText,
                            showHitText: showHitText,
                            showPhoneText: showPhoneText,
                            showComposersText: showComposersText,
                            musicName: musicName,
                            showMusicName: showMusicName,
                            logoOpacity: 0.7,
                            showContactBg: false,
                            showComposersBg: false,
                            currentTime: currentTime,
                            textPosition: textPosition,
                            fontFamily: fontFamily,
                            entryAnimation: textEntryAnimation,
                            exitAnimation: textExitAnimation,
                            isExport: true // v7.98: Garantir remoção de bordas no export
                        });

                        // v7.98: Debug sync (log a cada 1s)
                        if (Math.floor(currentTime) !== renderFrameSync._lastTextSyncLog) {
                            renderFrameSync._lastTextSyncLog = Math.floor(currentTime);
                            const tClip = currentTime - clampedStart;
                            // console.log(`[ExportSync] t=${currentTime.toFixed(1)}s (Clip=${tClip.toFixed(1)}s), TextVisible=${(textAnimationProgress>0)}, Alpha=${textAnimationProgress.toFixed(2)}`);
                        }
                    }


                    // v2.83: Usar isSubtitlesEnabled capturado no início
                    if (isSubtitlesEnabled) {
                        // Log apenas uma vez no início para não poluir
                        if (currentTime < 0.1 && !renderFrameSync._legendasLogged) {
                            console.log(`[ExportCaptions] Captions ENABLED. Count: ${subtitlesData.length}`);
                            renderFrameSync._legendasLogged = true;
                        }

                        if (subtitlesData.length > 0) {
                            // SEMPRE buscar legenda (sem condições)
                            const subtitleText = getSubtitleAtTime(currentTime);

                            // Log AGressivo: sempre que a legenda mudar
                            if (subtitleText !== renderFrameSync._lastSubtitleText) {
                                renderFrameSync._lastSubtitleText = subtitleText;
                            }

                            // Log detalhado a cada segundo para debug
                            const timeSec = Math.floor(currentTime);
                            if (timeSec !== renderFrameSync._lastLoggedSecond && currentTime < 10) {
                                renderFrameSync._lastLoggedSecond = timeSec;
                            }

                            if (subtitleText) {
                                // Calcular posição do box dos compositores para posicionar legenda abaixo
                                const refSize = Math.min(canvas.width, canvas.height);
                                const bandH = canvas.height / 5;
                                const band4Top = 3 * bandH;
                                const compBoxPadding = Math.round(refSize * 0.015);
                                const composersBoxBottom = band4Top + bandH - compBoxPadding;

                                // v1.8: Desenhar a legenda diretamente com sombra/outline para melhor legibilidade
                                // sem precisar clipar a imagem de fundo, o que evita o "stuttering" visual
                                // v1.9: Karaoke Style! Passando objeto completo e currentTime
                                drawSubtitle(ctx, subtitleText, canvas.width, canvas.height, composersBoxBottom, currentTime);
                            }
                        }

                    }

                    // v1.117: Lógica de Fade Visual (Export Engine Parity)
                    // v1.156: Movido p/ fora do bloco de legendas (Global)
                    const fadeDur = 2.5;
                    let visualFadeAlpha = 0;

                    if (Context.fadein && relativeTime < fadeDur) {
                        visualFadeAlpha = 1 - (relativeTime / fadeDur);
                    } else if (Context.fadeout && relativeTime > (duration - fadeDur)) {
                        visualFadeAlpha = (relativeTime - (duration - fadeDur)) / fadeDur;
                    }

                    if (visualFadeAlpha > 0) {
                        ctx.save();
                        ctx.globalAlpha = Math.max(0, Math.min(1, visualFadeAlpha));
                        ctx.fillStyle = '#000000';
                        ctx.fillRect(0, 0, canvas.width, canvas.height);
                        ctx.restore();
                    }
                }
            } catch (e) {
                console.error("Error in renderFrameSync:", e);
            }
        }

        // Renderizar primeiro frame
        log('Renderizando frame inicial...');
        await renderFrameSync(clampedStart, GenerationContext);

        log('Frame do vídeo renderizado com sucesso');

        // v2.36 FIX: "Warm-Up" do Canvas para evitar stuttering na primeira imagem
        // Renderizar pelo menos um frame de cada imagem para forçar upload de texturas e compilação de shaders
        log('🔥 Iniciando aquecimento do renderizador...');
        if (loadedImages.length > 0) {
            for (let i = 0; i < loadedImages.length; i++) {
                updateProgress(28 + (i / loadedImages.length) * 2, `Aquecendo mídia ${i + 1}...`);
                // Renderizar frame no início de cada imagem/slot
                const relStartTime = imageStartTimes[i] || 0;
                await renderFrameSync(clampedStart + relStartTime, GenerationContext);
                await new Promise(r => setTimeout(r, 10));
            }
        } else {
            for (let i = 0; i < 3; i++) {
                updateProgress(28 + i, 'Aquecendo motores...');
                await renderFrameSync(clampedStart + (i * 0.03), GenerationContext);
                await new Promise(r => setTimeout(r, 20));
            }
        }
        await renderFrameSync(clampedStart, GenerationContext); // Resetar para frame inicial exato
        log('✅ Aquecimento concluído.');

        // Adicionar canvas ao DOM temporariamente (necessário para alguns navegadores)
        // IMPORTANTE: Canvas precisa estar visível (mesmo que fora da tela) para gerar frames
        canvas.style.position = 'fixed';
        canvas.style.top = '0';
        canvas.style.left = '0';
        canvas.style.width = dimensions.width + 'px';
        canvas.style.height = dimensions.height + 'px';
        canvas.style.opacity = '0.01'; // Quase invisível mas ainda "visível" para o navegador
        canvas.style.pointerEvents = 'none';
        document.body.appendChild(canvas);

        // Aguardar um frame para garantir que o canvas está no DOM e renderizado
        // Usar setTimeout ao invés de requestAnimationFrame para evitar problemas de parsing
        // Mover o await para uma linha separada para evitar problemas de parsing
        const canvasReady = new Promise(function (resolve) {
            setTimeout(function () {
                resolve();
            }, 16); // ~1 frame a 60fps
        });
        await canvasReady;

        // Verificar se foi cancelado
        if (currentGeneration.cancelled) {
            throw new Error('Geração cancelada pelo usuário');
        }

        // Armazenar referência ao canvas
        currentGeneration.canvas = canvas;

        const fps = 60; // v1.155: Restaurado para 60 FPS (V6)
        GenerationContext.fps = fps;

        // v5.0: Sistema de Captura Real-time (V6)
        let videoStream = canvas.captureStream(fps);
        let videoWriter = null;
        currentGeneration.videoStream = videoStream;
        currentGeneration.videoWriter = videoWriter;

        // v11.3: Usar Contexto unificado

        // Variáveis para controle preciso de tempo e frames
        let frameCount = 0;
        let lastFrameTime = performance.now();

        // Variável para capturar miniatura (print do canvas)
        let capturedThumbnail = null;
        let recordingStartTime = null;

        log(`Configuração de renderização preparada (${fps} FPS).`);

        // v3.26: Aumentar warm-up
        await new Promise(resolve => setTimeout(resolve, 1000));

        if (currentGeneration.cancelled) {
            throw new Error('Geração cancelada pelo usuário');
        }

        // Criar stream de áudio
        const audioDestination = audioContext.createMediaStreamDestination();
        const source = audioContext.createBufferSource();
        currentGeneration.audioDestination = audioDestination;
        currentGeneration.source = source;

        // v7.3: Criar um NOVO AudioBuffer Estéreo com o tamanho EXATO do recorte
        const exactSamples = Math.ceil(duration * sampleRate);
        const numChannels = decodedAudio.numberOfChannels;
        const clipBuffer = audioContext.createBuffer(numChannels, exactSamples, sampleRate);
        for (let channel = 0; channel < numChannels; channel++) {
            const channelData = decodedAudio.getChannelData(channel);
            const clipChannelData = channelData.slice(startSample, startSample + exactSamples);
            clipBuffer.copyToChannel(clipChannelData, channel);
        }
        source.buffer = clipBuffer;

        // v7.7: Implementar Fade In / Fade Out via GainNode
        const gainNode = audioContext.createGain();
        const gainFadeDuration = 1.5;
        gainNode.gain.setValueAtTime(0, audioContext.currentTime);

        if (GenerationContext.fadein) {
            gainNode.gain.linearRampToValueAtTime(1.0, audioContext.currentTime + gainFadeDuration);
        } else {
            gainNode.gain.setValueAtTime(1.0, audioContext.currentTime);
        }

        if (GenerationContext.fadeout) {
            const fadeOutStartTime = audioContext.currentTime + duration - gainFadeDuration;
            gainNode.gain.setValueAtTime(1.0, fadeOutStartTime);
            gainNode.gain.linearRampToValueAtTime(0, audioContext.currentTime + duration);
        }

        source.connect(gainNode);
        gainNode.connect(audioDestination);
        log(`Áudio: duração solicitada=${duration.toFixed(3)}s, samples=${exactSamples}`);

        // Verificar se os tracks estão disponíveis
        const videoTrack = videoStream.getVideoTracks()[0];
        const audioTrack = audioDestination.stream.getAudioTracks()[0];

        if (!videoTrack || !audioTrack) {
            throw new Error('Track de vídeo ou áudio não disponível');
        }

        // Combinar streams de vídeo e áudio
        const combinedStream = new MediaStream([videoTrack, audioTrack]);

        // Detectar melhor codec disponível (v1.153: Preferir WebM/VP8 p/ maior compatibilidade Chrome/Canvas)
        let mimeType = 'video/webm; codecs=vp8';
        const codecs = [
            'video/webm; codecs=vp9',
            'video/webm; codecs=vp8',
            'video/webm',
            'video/mp4; codecs=h264',
            'video/mp4'
        ];

        for (const codec of codecs) {
            if (MediaRecorder.isTypeSupported(codec)) {
                mimeType = codec;
                log(`Usando codec: ${codec}`);
                break;
            }
        }

        // Usar MediaRecorder para gravar
        const chunks = [];
        let totalChunksSize = 0;

        let recorder = new MediaRecorder(combinedStream, {
            mimeType: mimeType,
            videoBitsPerSecond: 15000000,
            audioBitsPerSecond: 128000
        });
        currentGeneration.recorder = recorder;

        if (recorder) {
            recorder.ondataavailable = (e) => {
                if (e.data && e.data.size > 0) {
                    chunks.push(e.data);
                    totalChunksSize += e.data.size;
                }
            };
        }

        return new Promise((resolve, reject) => {
            currentGeneration.isFinished = false;

            const finalize = async (finalBlob) => {
                if (currentGeneration.isFinished) return;
                currentGeneration.isFinished = true;
                currentGeneration.isGenerating = false; // v11.3: Liberar preview renderer (pós-geração)
                try {
                    if (currentGeneration.cancelled) {
                        if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
                        reject(new Error('Geração cancelada'));
                        return;
                    }
                    if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
                    if (!finalBlob || finalBlob.size === 0) {
                        reject(new Error('Nenhum dado gerado.'));
                        return;
                    }
                    log(`Vídeo OK: ${(finalBlob.size / 1024 / 1024).toFixed(2)} MB`);
                    const videoURL = URL.createObjectURL(finalBlob);
                    const videoEl = document.getElementById('generatedVideo');
                    const downloadBtn = document.getElementById('downloadVideoBtn');
                    if (videoEl) {
                        videoEl.src = videoURL;
                        // v1.156: Hack "Seekable" p/ forçar cromo a ler a duração do WebM
                        videoEl.addEventListener('loadedmetadata', () => {
                            if (videoEl.duration === Infinity || videoEl.duration <= 0) {
                                videoEl.currentTime = 1e10; // Ir p/ o "final"
                                videoEl.addEventListener('seeked', () => {
                                    videoEl.currentTime = 0;
                                    log(`[Metadata] Duração recalculada: ${videoEl.duration.toFixed(2)}s`);
                                }, { once: true });
                            }
                        }, { once: true });
                    }

                    if (downloadBtn) {
                        downloadBtn.onclick = () => {
                            const a = document.createElement('a'); a.href = videoURL;
                            a.download = `meu-hit-${Date.now()}.mp4`;
                            a.click();
                        };
                    }

                    // v1.152: Update history if available
                    if (typeof addGeneratedVideo === 'function' && socialFormatSelect) {
                        try {
                            const fileName = `hit_${Date.now()}.mp4`;
                            await addGeneratedVideo(socialFormatSelect.value, videoURL, fileName, dimensions, capturedThumbnail);
                        } catch (err) { console.error('Gallery error:', err); }
                    }

                    const container = document.getElementById('videoResultContainer');
                    if (container) {
                        container.style.display = 'block';
                        container.scrollIntoView({ behavior: 'smooth' });
                    }
                    updateProgress(100, 'Vídeo Gerado com Sucesso!');
                    resolve(videoURL);
                } catch (e) { reject(e); }
            };

            if (recorder) {
                recorder.onstop = async () => {
                    log(`Recorder finalizado. Chunks: ${chunks.length}`);
                    const blob = chunks.length > 0 ? new Blob(chunks, { type: mimeType }) : null;
                    await finalize(blob);
                    // v1.156: Finalize já chamou resolve(videoURL) internamente
                };
            }

            setTimeout(async () => {
                try {
                    const totalTime = (duration || 0) * 1000;

                    // Phase 2: Pré-cálculo de Intensidade (v4.26)
                    updateProgress(30, 'Analisando beats...');
                    window._precomputedVols = [];
                    window._precomputedBeats = [];
                    let lastV = 0;
                    let lastB = 0;
                    const totalF = Math.ceil(duration * fps);

                    for (let f = 0; f <= totalF; f++) {
                        const t = f / fps;
                        const sIdx = Math.floor(t * sampleRate);
                        let sum = 0;
                        let c = 0;
                        for (let si = 0; si < 1024 && (sIdx + si) < cutAudio.length; si++) {
                            sum += Math.abs(cutAudio[sIdx + si]);
                            c++;
                        }
                        const vValue = c > 0 ? Math.min(1.0, (sum / c) * 5) : 0;
                        const d = vValue * 100 - lastV * 100;
                        if (d > 8) lastB = 1.0; else lastB *= 0.92;
                        window._precomputedVols[f] = vValue;
                        window._precomputedBeats[f] = lastB;
                        lastV = vValue;
                    }

                    log(`Iniciando loop de renderização sincronizada (${duration.toFixed(2)}s)...`);

                    let startTimePerf = performance.now();
                    let totalFrames = Math.ceil(duration * fps);

                    console.log(`%c[RENDER TRACE] ========== INÍCIO DA RENDERIZAÇÃO ==========`, 'background: #ff6b6b; color: white; font-weight: bold; padding: 5px');
                    console.log(`%c[RENDER TRACE] duration: ${duration.toFixed(2)}s`, 'background: #222; color: #4ecdc4; font-weight: bold');
                    console.log(`%c[RENDER TRACE] totalFrames calculado: ${totalFrames}`, 'background: #222; color: #4ecdc4; font-weight: bold');
                    console.log(`%c[RENDER TRACE] videoWriter ativo: ${!!videoWriter}`, 'background: #222; color: ' + (videoWriter ? '#00ff00' : '#ff0000'));

                    log(`Iniciando renderização determinística: ${totalFrames} frames.`);

                    // v5.2: TIMEOUT DE SEGURANÇA (Aumentado v1.154 p/ evitar cortes prematuros)
                    const safetyTimeout = setTimeout(() => {
                        console.log(`%c[SAFETY] Timeout acionado! (Duração excedida)`, 'background: #ff0000; color: white; font-weight: bold');
                        currentGeneration.timedOut = true; // Flag p/ identificar timeout de segurança
                        if (recorder && recorder.state === 'recording') recorder.stop();
                        if (source) { try { source.stop(); } catch (e) { } }
                        if (typeof resolveRender === 'function') resolveRender();
                    }, Math.max((duration * 10) + 60, (duration + 60)) * 1000);

                    currentGeneration.safetyTimeout = safetyTimeout;

                    GenerationContext.isPlayback = !videoWriter;
                    log(`Gerando via ${videoWriter ? 'WebCodecs' : 'CaptureStream'} (Sync Mode: ${GenerationContext.isPlayback ? 'Playback' : 'Deterministic'})`);

                    // Preparar vídeos de fundo for playback
                    loadedImages.forEach(item => {
                        if (item.useVideo && item.video) {
                            item.video.muted = true;
                            item.video.play().catch(e => log('Erro playback fundo: ' + e.message));
                            item.video.currentTime = clampedStart;
                        }
                    });

                    await renderFrameSync(clampedStart, GenerationContext);
                    log('Warm-up frame renderizado.');

                    startTimePerf = performance.now();
                    source.start(0);
                    let resolveRender;
                    const renderFinishedPromise = new Promise(res => resolveRender = res);

                    if (recorder) {
                        recorder.start(); // v11.9: Sem timeslice para melhor performance de I/O em máquinas lentas
                    }

                    const recordLoop = async () => {
                        try {
                            if (currentGeneration.cancelled || currentGeneration.isFinished || currentGeneration.timedOut) {
                                resolveRender();
                                return;
                            }

                            // v9.0: Stable Frame-Count Based Timing (Deterministic for export)
                            // This replaces performance.now() to ensure that even if the CPU lags, 
                            // the exported video frames are perfectly spaced in time.
                            const currentTime = (frameCount / fps) + clampedStart;
                            const actualElapsed = frameCount / fps;

                            if (actualElapsed >= duration || currentGeneration.timedOut) {
                                log(`[Video] Renderização Real-time concluída (${actualElapsed.toFixed(2)}s).`);
                                if (recorder) {
                                    recorder.requestData(); // 🔑 Flush V6
                                    recorder.stop();
                                }
                                resolveRender();
                                return;
                            }

                            // Renderizar Frame em Real-time (V6)
                            await renderFrameSync(currentTime, GenerationContext);
                            frameCount++;

                            // Progress UI
                            const progress = Math.min(1, actualElapsed / duration);
                            const percent = 30 + (progress * 50);

                            // Log de progresso a cada ~1s
                            const currentSec = Math.floor(actualElapsed);
                            if (currentSec !== recordLoop._lastSec) {
                                recordLoop._lastSec = currentSec;
                                updateProgress(percent, `Gerando Vídeo... ${percent.toFixed(0)}%`);
                                if (modalProgressTime) modalProgressTime.textContent = `${actualElapsed.toFixed(1)}s / ${duration.toFixed(1)}s`;
                            }

                            requestAnimationFrame(recordLoop);
                        } catch (err) {
                            console.error('[recordLoop] Erro fatal:', err);
                            resolveRender();
                        }
                    };

                    recordLoop();
                    await renderFinishedPromise;
                    log('Ciclo de frames terminado.');

                    if (currentGeneration.safetyTimeout) {
                        clearTimeout(currentGeneration.safetyTimeout);
                    }

                    if (videoWriter) {
                        try {
                            await videoWriter.close();
                        } catch (e) { }
                    }

                    updateProgress(95, 'Processando metadados...');

                    // O recorder.stop() vai disparar o onstop -> finalize -> resolve(videoURL)
                    if (recorder && (recorder.state === 'recording' || recorder.state === 'paused')) {
                        recorder.requestData(); // Garantir flush final
                        recorder.stop();
                    }
                    try { source.stop(); } catch (e) { }
                    stopSpeechRecognition();
                } catch (err) {
                    reject(new Error('Erro na gravação: ' + err.message));
                }
            }, 100);
        });
    }

    // Função para resetar o formulário ao estado inicial
    function resetFormToInitialState() {
        // Resetar áudio
        if (audioInput) {
            audioInput.value = '';
        }
        const audioPlayer = document.getElementById('audioPlayer');
        if (audioPlayer) {
            audioPlayer.src = '';
            audioPlayer.parentElement.style.display = 'none';
        }
        const audioTrimSection = document.getElementById('audioTrimSection');
        if (audioTrimSection) {
            audioTrimSection.style.display = 'none';
        }

        // Resetar imagens de fundo
        backgroundImages = [];
        currentCarouselIndex = 0;
        renderImagesList();
        if (backgroundInput) {
            backgroundInput.value = '';
        }

        // Resetar seleção de tipo de fundo para cor
        const colorRadio = document.querySelector('input[name="backgroundType"][value="color"]');
        if (colorRadio) {
            colorRadio.checked = true;
            colorRadio.dispatchEvent(new Event('change'));
        }

        // Resetar campos de texto aos valores padrão
        if (compInput) {
            compInput.value = 'compositor1, compositor2, compositor3, compositor4, compositor5';
        }
        if (telefoneInput) {
            telefoneInput.value = '(99) 99999-9999';
        }
        const hitTextInput = document.getElementById('hitTextInput');
        if (hitTextInput) {
            hitTextInput.value = 'Esse é o seu hit!';
        }
        const phoneTextPrefix = document.getElementById('phoneTextPrefix');
        if (phoneTextPrefix) {
            phoneTextPrefix.value = 'Chama no PV';
        }
        const musicNameInput = document.getElementById('musicNameInput');
        if (musicNameInput) {
            musicNameInput.value = '';
        }
        const showMusicNameCheckbox = document.getElementById('showMusicName');
        if (showMusicNameCheckbox) {
            showMusicNameCheckbox.checked = true;
        }
        updateMusicNamePreview();

        // Resetar checkboxes de exibição
        const showHitText = document.getElementById('showHitText');
        const showPhoneText = document.getElementById('showPhoneText');
        const showComposersText = document.getElementById('showComposersText');
        if (showHitText) showHitText.checked = true;
        if (showPhoneText) showPhoneText.checked = true;
        if (showComposersText) showComposersText.checked = true;

        // Resetar legendas automáticas
        const enableSubtitlesCheckbox = document.getElementById('enableAutoSubtitles');
        const subtitlesStatusContainer = document.getElementById('subtitlesStatus');
        if (enableSubtitlesCheckbox) enableSubtitlesCheckbox.checked = false;
        if (subtitlesStatusContainer) subtitlesStatusContainer.style.display = 'none';
        subtitlesData = [];
        currentSubtitle = '';

        // Resetar opções de fade
        if (fadeinInput) fadeinInput.checked = false;
        if (fadeoutInput) fadeoutInput.checked = true;

        // Resetar range do áudio em todas as abas
        document.querySelectorAll('.tab-range-container').forEach(container => {
            const rsStart = container.querySelector('.rs-start');
            const rsEnd = container.querySelector('.rs-end');
            if (rsStart) rsStart.value = 0;
            if (rsEnd) rsEnd.value = 100;

            const dStart = container.querySelector('.rs-display-start');
            const dEnd = container.querySelector('.rs-display-end');
            if (dStart) dStart.textContent = '0:00';
            if (dEnd) dEnd.textContent = '0:00';
        });

        // Resetar estado global
        ['color', 'image', 'video_with_captions', 'templates'].forEach(m => {
            modeRanges[m] = { start: 0, end: 100 };
        });

        // Resetar prévia estática
        const thumb = document.getElementById('thumb');
        if (thumb && thumbOriginalHTML && !thumb.querySelector('#universalPreviewCanvas')) {
            thumb.innerHTML = thumbOriginalHTML;
        }

        // Ocultar botões de download e prévia
        if (downloadLink) downloadLink.style.display = 'none';
        if (previewVideoBtn) previewVideoBtn.style.display = 'none';

        // Atualizar estado do botão
        if (startBtn) startBtn.disabled = true;

        // Atualizar prévia
        updatePreviewSize();
    }

    // Função de validação para habilitar/desabilitar botão
    function validateForm() {
        const hasAudio = audioInput && audioInput.files && audioInput.files.length > 0;

        // Verificar se os textos estão visíveis (checkbox marcado = true)
        const showComposersCheckbox = document.getElementById('showComposersText');
        const showPhoneCheckbox = document.getElementById('showPhoneText');
        const showComposersChecked = showComposersCheckbox ? showComposersCheckbox.checked : true;
        const showPhoneChecked = showPhoneCheckbox ? showPhoneCheckbox.checked : true;

        // Compositores só são obrigatórios se estiverem visíveis
        let hasComposers = true;
        if (showComposersChecked) {
            hasComposers = compInput && compInput.value && compInput.value.trim().length > 0;
        }

        // Telefone só é obrigatório se estiver visível
        let hasTelefone = true;
        if (showPhoneChecked) {
            if (telefoneInput) {
                const telefoneValue = telefoneInput.value.trim();
                // Remover caracteres não numéricos para contar dígitos
                const digitsOnly = telefoneValue.replace(/\D/g, '');
                hasTelefone = digitsOnly.length >= 8; // Pelo menos 8 dígitos (número mínimo válido)
            } else {
                hasTelefone = false;
            }
        }

        const isValid = hasAudio && hasComposers && hasTelefone;
        return isValid;
    }

    function updateStartButtonState() {
        if (startBtn) {
            const isValid = validateForm();
            startBtn.disabled = !isValid;
        }
    }

    // Atualizar estado do botão quando campos mudarem
    if (audioInput) audioInput.addEventListener('change', updateStartButtonState);
    if (compInput) {
        compInput.addEventListener('input', updateStartButtonState);
        compInput.addEventListener('change', updateStartButtonState);
    }
    if (telefoneInput) {
        telefoneInput.addEventListener('input', updateStartButtonState);
        telefoneInput.addEventListener('change', updateStartButtonState);
        // Também validar quando a máscara for aplicada
        telefoneInput.addEventListener('blur', updateStartButtonState);
    }

    // Atualizar estado do botão quando checkboxes de exibição mudarem
    const showComposersCheckbox = document.getElementById('showComposersText');
    const showPhoneCheckbox = document.getElementById('showPhoneText');
    if (showComposersCheckbox) {
        showComposersCheckbox.addEventListener('change', updateStartButtonState);
    }
    if (showPhoneCheckbox) {
        showPhoneCheckbox.addEventListener('change', updateStartButtonState);
    }

    // Aguardar um pouco para garantir que os elementos estão carregados
    setTimeout(() => {
        updateStartButtonState();
    }, 100);

    // Também validar quando a página estiver totalmente carregada
    window.addEventListener('load', () => {
        setTimeout(updateStartButtonState, 200);
    });

    // ============================================
    // FUNÇÃO ISOLADA PARA GERAÇÃO DE VÍDEO VISUAL
    // ============================================
    // Esta função é completamente isolada e não depende de:
    // - Elementos do DOM
    // - Valores de debug
    // - Prévia estática
    // - Áudio (gera apenas visual)
    // Especificações exatas para 1080x1920px
    // ============================================
    async function generateVideoVisual1080x1920() {
        // Dados fake para teste (sem áudio)
        const FAKE_DATA = {
            width: 1080,
            height: 1920,
            backgroundColor: '#0b1220', // Cor de fundo padrão
            backgroundImage: null, // Sem imagem de fundo para teste
            hitText: 'Esse é o seu hit!',
            phoneText: '+55 (71) 988855400',
            composers: 'Néthone Carvalho / Anísio José / Jorge Ney / Edjota / Rodrigo Reis',
            logoPath: "/images/logo-branca-1000.svg"
        };

        // Especificações exatas para 1080x1920
        const SPECS = {
            margins: {
                left: 52.61,
                right: 52.61
            },
            logo: {
                width: 434.39,
                top: 95.24,
                left: 52.61, // Alinhada à esquerda (mesma margem)
                bottomMargin: 69.57
            },
            contactBox: {
                width: 965.37,
                height: 163.35,
                position: 5, // Posição 5 (do topo da parte 5 até o topo da parte 6)
                hitFontSize: 64.6,
                phoneFontSize: 35.77
            },
            composersBox: {
                width: 965.37,
                height: 421.21,
                positionStart: 6, // Entre posição 6 e 7
                positionEnd: 7,
                fontSize: 40
            }
        };
        // Criar canvas
        const canvas = document.createElement('canvas');
        canvas.width = FAKE_DATA.width;
        canvas.height = FAKE_DATA.height;
        const ctx = canvas.getContext('2d');

        // 1. Desenhar background
        ctx.fillStyle = FAKE_DATA.backgroundColor;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Se houver imagem de fundo (para futuro)
        if (FAKE_DATA.backgroundImage) {
            // Carregar e desenhar imagem de fundo aqui
        }

        // 2. Dividir o vídeo em 8 partes iguais
        const sectionHeight = canvas.height / 8;
        const position5Top = sectionHeight * 4;
        const position5Bottom = sectionHeight * 5;
        const position6Top = sectionHeight * 5;
        const position7Top = sectionHeight * 6;
        const position7Bottom = sectionHeight * 7;

        // 3. Desenhar retângulo de compositores (posição 6-7) - desenhar primeiro para ficar atrás
        const section6to7Height = position7Bottom - position6Top;
        const composerHorizontalMargin = canvas.width * 0.10;
        const composersWidth = Math.max(canvas.width - (composerHorizontalMargin * 2), 50);
        const composersBoxLeft = composerHorizontalMargin;
        const composersBoxTop = position6Top + (section6to7Height - SPECS.composersBox.height) / 2; // Centralizado verticalmente

        // Background do retângulo de compositores
        ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
        ctx.fillRect(composersBoxLeft, composersBoxTop, composersWidth, SPECS.composersBox.height);

        // Texto dos compositores
        // Atributos: font-family: 'Arial', font-weight: 700, font-size: 40px, line-height: 183%, text-align: center, text-transform: capitalize, color: #FFFFFF
        ctx.font = `700 ${SPECS.composersBox.fontSize}px Arial`;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#FFFFFF';

        // Função para aplicar text-transform: capitalize
        const capitalizeText = (text) => {
            return text.split(' ').map(word => {
                if (word.length === 0) return word;
                return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
            }).join(' ');
        };

        // Quebrar texto em linhas
        const composersWords = FAKE_DATA.composers.split(' / ').map(word => capitalizeText(word.trim()));
        const lines = [];
        let currentLine = '';
        const composerPaddingX = composersWidth * 0.10;
        const composerPaddingY = SPECS.composersBox.height * 0.10;
        const maxTextWidth = Math.max(composersWidth - (composerPaddingX * 2), composersWidth * 0.2);

        for (let i = 0; i < composersWords.length; i++) {
            const testLine = currentLine + (currentLine ? ' / ' : '') + composersWords[i];
            const metrics = ctx.measureText(testLine);
            if (metrics.width > maxTextWidth && currentLine) {
                lines.push(currentLine);
                currentLine = composersWords[i];
            } else {
                currentLine = testLine;
            }
        }
        if (currentLine) lines.push(currentLine);

        // Calcular espaçamento vertical para centralizar texto
        // line-height: 183% = fontSize * 1.83
        const lineHeight = SPECS.composersBox.fontSize * 1.83;
        const totalTextHeight = (lines.length - 1) * lineHeight + SPECS.composersBox.fontSize; // Última linha não tem line-height completo
        const usableComposerHeight = Math.max(SPECS.composersBox.height - (composerPaddingY * 2), SPECS.composersBox.height * 0.2);
        const textStartY = composersBoxTop + composerPaddingY + (usableComposerHeight - totalTextHeight) / 2 + SPECS.composersBox.fontSize;

        // Desenhar linhas centralizadas com sombra
        // Com ctx.textAlign = 'center', o canvas centraliza automaticamente na posição X fornecida
        const shadowOffsetX = 2;
        const shadowOffsetY = 2;
        const shadowColor = '#000000e8';
        const centerX = composersBoxLeft + (composersWidth / 2); // Centro do retângulo

        for (let i = 0; i < lines.length; i++) {
            const y = textStartY + (i * lineHeight);

            // Com textAlign = 'center', o texto é centralizado automaticamente em centerX
            // Sombra
            ctx.fillStyle = shadowColor;
            ctx.fillText(lines[i], centerX + shadowOffsetX, y + shadowOffsetY);

            // Texto
            ctx.fillStyle = '#FFFFFF';
            ctx.fillText(lines[i], centerX, y);
        }

        // 4. Desenhar retângulo de contato (posição 5) - desenhar depois para ficar na frente
        const contactBoxLeft = (canvas.width - SPECS.contactBox.width) / 2; // Centralizado
        const contactCenterX = contactBoxLeft + (SPECS.contactBox.width / 2); // Centro do bloco de contato
        const availableHeight = position5Bottom - position5Top;
        const contactBoxTop = position5Top + (availableHeight - SPECS.contactBox.height) / 2; // Centralizado verticalmente

        // Background do retângulo de contato
        // Texto "Esse é o seu hit!"
        ctx.font = `bold ${SPECS.contactBox.hitFontSize}px sans-serif`;
        ctx.textAlign = 'center';
        const hitTextMetrics = ctx.measureText(FAKE_DATA.hitText);
        const lineSpacing = 5; // Espaçamento de 5px entre os textos
        const totalTextHeightContact = SPECS.contactBox.hitFontSize + SPECS.contactBox.phoneFontSize + lineSpacing;
        const textStartYContact = contactBoxTop + (SPECS.contactBox.height - totalTextHeightContact) / 2 + SPECS.contactBox.hitFontSize;

        // Desenhar "Esse é o seu hit!" com sombra
        ctx.fillStyle = shadowColor;
        ctx.fillText(FAKE_DATA.hitText, contactCenterX + shadowOffsetX, textStartYContact + shadowOffsetY);
        ctx.fillStyle = '#fff';
        ctx.fillText(FAKE_DATA.hitText, contactCenterX, textStartYContact);

        // Texto do telefone "Chama no PV [telefone]" (sem hífen)
        ctx.font = `bold ${SPECS.contactBox.phoneFontSize}px sans-serif`;
        ctx.textAlign = 'center'; // Centralizar o texto completo

        // Posicionar 5px abaixo do texto "Esse é o seu hit!"
        const phoneLineY = textStartYContact + SPECS.contactBox.hitFontSize + lineSpacing;

        // Montar texto completo: "Chama no PV [telefone]" (sem hífen)
        const phoneLineText = `Chama no PV ${FAKE_DATA.phoneText}`;

        // Verificar se o texto cabe no container (com margem de segurança)
        const maxPhoneTextWidth = SPECS.contactBox.width - 40; // Padding de 20px de cada lado
        const phoneTextMetrics = ctx.measureText(phoneLineText);

        // Se o texto for muito largo, ajustar ou truncar
        let finalPhoneText = phoneLineText;
        if (phoneTextMetrics.width > maxPhoneTextWidth) {
            // Se necessário, podemos reduzir o tamanho da fonte ou quebrar em duas linhas
            // Por enquanto, apenas garantir que não ultrapasse
        }

        // Verificar se a posição Y está dentro do container
        const phoneTextBottom = phoneLineY + SPECS.contactBox.phoneFontSize;
        if (phoneTextBottom > contactBoxTop + SPECS.contactBox.height) {
            // Ajustar posição se necessário
            const adjustedPhoneLineY = contactBoxTop + SPECS.contactBox.height - SPECS.contactBox.phoneFontSize - 10;
            const phoneLineYFinal = Math.min(phoneLineY, adjustedPhoneLineY);

            // Desenhar texto completo centralizado com sombra
            ctx.fillStyle = shadowColor;
            ctx.fillText(finalPhoneText, centerX + shadowOffsetX, phoneLineYFinal + shadowOffsetY);
            ctx.fillStyle = '#fff';
            ctx.fillText(finalPhoneText, centerX, phoneLineYFinal);
        } else {
            // Desenhar texto completo centralizado com sombra
            ctx.fillStyle = shadowColor;
            ctx.fillText(finalPhoneText, centerX + shadowOffsetX, phoneLineY + shadowOffsetY);
            ctx.fillStyle = '#fff';
            ctx.fillText(finalPhoneText, centerX, phoneLineY);
        }

        // 5. Desenhar logo (posição 1)
        // Função auxiliar isolada para carregar logo (com fallbacks)
        const loadLogoIsolated = async () => {
            return new Promise((resolve, reject) => {
                const img = new Image();
                img.crossOrigin = 'anonymous';
                // Tentar logo-branca-1000.svg primeiro
                img.onload = () => resolve(img);
                img.onerror = () => {
                    // Fallback para logo-250.png
                    const fallbackImg = new Image();
                    fallbackImg.crossOrigin = 'anonymous';
                    fallbackImg.onload = () => resolve(fallbackImg);
                    fallbackImg.onerror = () => {
                        // Último fallback para logo.png
                        const lastFallbackImg = new Image();
                        lastFallbackImg.crossOrigin = 'anonymous';
                        lastFallbackImg.onload = () => resolve(lastFallbackImg);
                        lastFallbackImg.onerror = reject;
                        lastFallbackImg.src = "/images/logo.png";
                    };
                    fallbackImg.src = "/images/logo-250.png";
                };
                img.src = FAKE_DATA.logoPath;
            });
        };

        try {
            const logoImg = await loadLogoIsolated();

            // Calcular altura proporcional mantendo aspect ratio
            const logoAspectRatio = logoImg.width / logoImg.height;
            const logoHeight = SPECS.logo.width / logoAspectRatio;

            // Desenhar logo com opacidade e sombra
            ctx.save();
            ctx.globalAlpha = 0.7; // 70% de opacidade
            // Adicionar sombra ao redor da logo para destacar em fundos brancos
            ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
            ctx.shadowBlur = 10;
            ctx.shadowOffsetX = 3;
            ctx.shadowOffsetY = 3;
            ctx.drawImage(logoImg, SPECS.logo.left, SPECS.logo.top, SPECS.logo.width, logoHeight);
            ctx.restore();
        } catch (err) {
            // Continuar sem logo - não desenhar placeholder para manter isolado
        }
        // Retornar canvas para uso futuro
        return canvas;
    }

    // Função para testar a geração visual (pode ser chamada do console)
    // Uso: testVideoVisual() ou testVideoVisual('1080x1920') ou testVideoVisual('1080x1080'), etc.
    window.testVideoVisual = async function (dimension = '1080x1920') {
        try {
            // Parsear dimensão
            const [width, height] = dimension.split('x').map(Number);
            if (!width || !height) {
                throw new Error('Formato inválido. Use: "1080x1920", "1080x1080", "1920x1080", ou "1080x1350"');
            }
            // Criar canvas com dimensões especificadas
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');

            // Dados fake para teste
            const FAKE_DATA = {
                width: width,
                height: height,
                backgroundColor: '#0b1220',
                backgroundImage: null,
                hitText: 'Esse é o seu hit!',
                phoneText: '+55 (71) 988855400',
                composers: 'Néthone Carvalho / Anísio José / Jorge Ney / Edjota / Rodrigo Reis',
                logoPath: "/images/logo-branca-1000.svg"
            };

            // Calcular escala proporcional baseado em 1080x1920
            const baseWidth = 1080;
            const baseHeight = 1920;
            const scaleX = width / baseWidth;
            const scaleY = height / baseHeight;
            const scale = Math.min(scaleX, scaleY); // Usar o menor para manter proporções

            // Especificações proporcionais
            const SPECS = {
                margins: {
                    left: 52.61 * scaleX,
                    right: 52.61 * scaleX
                },
                logo: {
                    width: 434.39 * scaleX,
                    top: 95.24 * scaleY,
                    left: 52.61 * scaleX,
                    bottomMargin: 69.57 * scaleY
                },
                contactBox: {
                    width: 965.37 * scaleX,
                    height: 163.35 * scaleY,
                    position: 5,
                    hitFontSize: 64.6 * scale,
                    phoneFontSize: 35.77 * scale
                },
                composersBox: {
                    width: 965.37 * scaleX,
                    height: 421.21 * scaleY,
                    positionStart: 6,
                    positionEnd: 7,
                    fontSize: 40 * scale
                }
            };

            // 1. Desenhar background
            ctx.fillStyle = FAKE_DATA.backgroundColor;
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            // 2. Dividir o vídeo em 8 partes iguais
            const sectionHeight = canvas.height / 8;
            const position5Top = sectionHeight * 4;
            const position5Bottom = sectionHeight * 5;
            const position6Top = sectionHeight * 5;
            const position7Top = sectionHeight * 6;
            const position7Bottom = sectionHeight * 7;

            // 3. Desenhar retângulo de compositores (posição 6-7)
            const section6to7Height = position7Bottom - position6Top;
            const composerHorizontalMargin = canvas.width * 0.10;
            const composersBoxWidth = Math.max(canvas.width - (composerHorizontalMargin * 2), 50);
            const composersBoxLeft = composerHorizontalMargin;
            const composersBoxTop = position6Top + (section6to7Height - SPECS.composersBox.height) / 2;


            // Texto dos compositores
            ctx.font = `700 ${SPECS.composersBox.fontSize}px Arial`;
            ctx.textAlign = 'center';
            ctx.fillStyle = '#FFFFFF';

            const capitalizeText = (text) => {
                return text.split(' ').map(word => {
                    if (word.length === 0) return word;
                    return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
                }).join(' ');
            };

            const composersWords = FAKE_DATA.composers.split(' / ').map(word => capitalizeText(word.trim()));
            const lines = [];
            let currentLine = '';
            const composerPaddingX = composersBoxWidth * 0.10;
            const composerPaddingY = SPECS.composersBox.height * 0.10;
            const maxTextWidth = Math.max(composersBoxWidth - (composerPaddingX * 2), composersBoxWidth * 0.2);

            for (let i = 0; i < composersWords.length; i++) {
                const testLine = currentLine + (currentLine ? ' / ' : '') + composersWords[i];
                const metrics = ctx.measureText(testLine);
                if (metrics.width > maxTextWidth && currentLine) {
                    lines.push(currentLine);
                    currentLine = composersWords[i];
                } else {
                    currentLine = testLine;
                }
            }
            if (currentLine) lines.push(currentLine);

            const lineHeight = SPECS.composersBox.fontSize * 1.83;
            const totalTextHeight = (lines.length - 1) * lineHeight + SPECS.composersBox.fontSize;
            const usableComposerHeight = Math.max(SPECS.composersBox.height - (composerPaddingY * 2), SPECS.composersBox.height * 0.2);
            const textStartY = composersBoxTop + composerPaddingY + (usableComposerHeight - totalTextHeight) / 2 + SPECS.composersBox.fontSize;

            const shadowOffsetX = 2;
            const shadowOffsetY = 2;
            const shadowColor = '#000000e8';
            const centerX = composersBoxLeft + (composersBoxWidth / 2);

            for (let i = 0; i < lines.length; i++) {
                const y = textStartY + (i * lineHeight);
                ctx.fillStyle = shadowColor;
                ctx.fillText(lines[i], centerX + shadowOffsetX, y + shadowOffsetY);
                ctx.fillStyle = '#FFFFFF';
                ctx.fillText(lines[i], centerX, y);
            }

            // 4. Desenhar retângulo de contato (posição 5)
            const contactBoxLeft = (canvas.width - SPECS.contactBox.width) / 2;
            const contactCenterX = contactBoxLeft + (SPECS.contactBox.width / 2); // Centro do bloco de contato
            const availableHeight = position5Bottom - position5Top;
            const contactBoxTop = position5Top + (availableHeight - SPECS.contactBox.height) / 2;

            // Texto "Esse é o seu hit!"
            ctx.font = `bold ${SPECS.contactBox.hitFontSize}px sans-serif`;
            ctx.textAlign = 'center';
            const lineSpacing = 5 * scale; // Espaçamento proporcional de 5px
            const totalTextHeightContact = SPECS.contactBox.hitFontSize + SPECS.contactBox.phoneFontSize + lineSpacing;
            const textStartYContact = contactBoxTop + (SPECS.contactBox.height - totalTextHeightContact) / 2 + SPECS.contactBox.hitFontSize;

            ctx.fillStyle = shadowColor;
            ctx.fillText(FAKE_DATA.hitText, contactCenterX + shadowOffsetX, textStartYContact + shadowOffsetY);
            ctx.fillStyle = '#fff';
            ctx.fillText(FAKE_DATA.hitText, contactCenterX, textStartYContact);

            // Texto do telefone
            ctx.font = `bold ${SPECS.contactBox.phoneFontSize}px sans-serif`;
            const phoneLineY = textStartYContact + SPECS.contactBox.hitFontSize + lineSpacing; // 5px abaixo
            const phoneLineText = `Chama no PV ${FAKE_DATA.phoneText}`;

            ctx.fillStyle = shadowColor;
            ctx.fillText(phoneLineText, contactCenterX + shadowOffsetX, phoneLineY + shadowOffsetY);
            ctx.fillStyle = '#fff';
            ctx.fillText(phoneLineText, contactCenterX, phoneLineY);

            // 5. Desenhar logo (posição 1)
            try {
                const logoImg = await new Promise((resolve, reject) => {
                    const img = new Image();
                    img.crossOrigin = 'anonymous';
                    img.onload = () => resolve(img);
                    img.onerror = () => {
                        const fallbackImg = new Image();
                        fallbackImg.crossOrigin = 'anonymous';
                        fallbackImg.onload = () => resolve(fallbackImg);
                        fallbackImg.onerror = () => {
                            const lastFallbackImg = new Image();
                            lastFallbackImg.crossOrigin = 'anonymous';
                            lastFallbackImg.onload = () => resolve(lastFallbackImg);
                            lastFallbackImg.onerror = reject;
                            lastFallbackImg.src = "/images/logo.png";
                        };
                        fallbackImg.src = "/images/logo-250.png";
                    };
                    img.src = FAKE_DATA.logoPath;
                });

                const logoAspectRatio = logoImg.width / logoImg.height;
                const logoHeight = SPECS.logo.width / logoAspectRatio;

                // Desenhar logo com opacidade e sombra
                ctx.save();
                ctx.globalAlpha = 0.7; // 70% de opacidade
                // Adicionar sombra ao redor da logo para destacar em fundos brancos
                ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
                ctx.shadowBlur = 10;
                ctx.shadowOffsetX = 3;
                ctx.shadowOffsetY = 3;
                ctx.drawImage(logoImg, SPECS.logo.left, SPECS.logo.top, SPECS.logo.width, logoHeight);
                ctx.restore();
            } catch (err) {
            }

            // Criar elemento img para visualizar
            const img = document.createElement('img');
            img.src = canvas.toDataURL('image/png');
            img.style.maxWidth = '100%';
            img.style.height = 'auto';
            img.style.border = '2px solid #000';
            img.style.margin = '20px';

            // Adicionar ao body para visualização
            const container = document.createElement('div');
            container.style.textAlign = 'center';
            container.style.padding = '20px';
            container.style.backgroundColor = '#f0f0f0';
            container.style.margin = '20px';
            container.style.borderRadius = '8px';
            container.innerHTML = `<h3>Prévia do Vídeo Visual (${width}x${height})</h3>`;
            container.appendChild(img);

            // Botão para download
            const downloadBtn = document.createElement('button');
            downloadBtn.textContent = 'Download PNG';
            downloadBtn.style.padding = '10px 20px';
            downloadBtn.style.margin = '10px';
            downloadBtn.style.cursor = 'pointer';
            downloadBtn.style.backgroundColor = '#10b981';
            downloadBtn.style.color = '#fff';
            downloadBtn.style.border = 'none';
            downloadBtn.style.borderRadius = '4px';
            downloadBtn.onclick = () => {
                const link = document.createElement('a');
                link.download = `video-preview-${width}x${height}.png`;
                link.href = canvas.toDataURL('image/png');
                link.click();
            };
            container.appendChild(downloadBtn);

            document.body.appendChild(container);

        } catch (err) {
            console.error('Erro ao gerar vídeo visual:', err);
            alert('Erro: ' + err.message);
        }
    };

    // Funções auxiliares para testar formatos específicos
    window.test1080x1920 = () => window.testVideoVisual('1080x1920');
    window.test1080x1080 = () => window.testVideoVisual('1080x1080');
    window.test1920x1080 = () => window.testVideoVisual('1920x1080');
    window.test1080x1350 = () => window.testVideoVisual('1080x1350');

    // ============================================
    // FIM DA FUNÇÃO ISOLADA
    // ============================================

    // Função principal - Usar WebCodecs
    /* startBtn listener disabled - handled by main.js */
    /*
    startBtn.addEventListener('click', async () => {
        if (!audioInput.files[0]) {
            alert('Escolha um arquivo de áudio');
            return;
        }
     
        startBtn.disabled = true;
     
        // Pausar áudio se estiver tocando
        const audioPlayer = document.getElementById('audioPlayer');
        if (audioPlayer && !audioPlayer.paused) {
            audioPlayer.pause();
        }
     
        try {
            // v1.157: Iniciar geração e capturar URL
     
            const videoUrl = await generateVideoWithWebCodecs();
     
            // v11.6: Esconder modal de progresso ANTES de abrir o de resultado
            const progressModal = document.getElementById('progressModal');
            if (progressModal) {
                progressModal.classList.remove('active');
                document.body.classList.remove('modal-open');
            }
     
            // v1.157: Abrir modal de prévia AUTOMATICAMENTE
            if (videoUrl && window.openVideoPreviewModal) {
                const previewPlayer = document.getElementById('videoPreviewPlayer');
                if (previewPlayer) {
                    previewPlayer.src = videoUrl;
                    // Aplicar hack de duração se necessário
                    previewPlayer.addEventListener('loadedmetadata', () => {
                        if (previewPlayer.duration === Infinity || previewPlayer.duration <= 0) {
                            previewPlayer.currentTime = 1e10;
                        }
                    }, { once: true });
                }
                window.openVideoPreviewModal();
            }
        } catch (err) {
            console.error(err);
            // Não mostrar alerta se foi cancelado pelo usuário
            if (!err.message.includes('cancelada')) {
                log('Erro: ' + err.message);
                alert('Erro ao gerar vídeo: ' + err.message);
            } else {
                log('Geração cancelada pelo usuário.');
            }
            const progressModal = document.getElementById('progressModal');
            if (progressModal) {
                progressModal.classList.remove('active');
                // Desbloquear scroll no mobile
                document.body.classList.remove('modal-open');
            }
        } finally {
            startBtn.disabled = false;
            currentGeneration.isGenerating = false; // v11.3: Reset redundante de segurança
        }
    });
    */


    // helpers
    function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
        const words = text.split(' ');
        let line = '';
        for (let n = 0; n < words.length; n++) {
            const testLine = line + words[n] + ' ';
            const metrics = ctx.measureText(testLine);
            if (metrics.width > maxWidth && n > 0) {
                ctx.fillText(line, x, y);
                line = words[n] + ' ';
                y += lineHeight;
            } else {
                line = testLine;
            }
        }
        ctx.fillText(line, x, y);
    }

    // Função para desenhar texto de baixo para cima (cresce para cima)
    // v1.25: Função para desenhar texto de baixo para cima (cresce para cima) com suporte a contorno
    function wrapTextBottomUp(ctx, text, x, bottomY, maxWidth, lineHeight, marginBottom, stroke = true) {
        const words = text.split(' ');
        const lines = [];
        let line = '';

        // Primeiro, quebrar o texto em linhas
        for (let n = 0; n < words.length; n++) {
            const testLine = line + words[n] + ' ';
            const metrics = ctx.measureText(testLine);
            if (metrics.width > maxWidth && n > 0) {
                lines.push(line.trim());
                line = words[n] + ' ';
            } else {
                line = testLine;
            }
        }
        if (line) lines.push(line.trim());

        // Desenhar linhas de baixo para cima
        const startY = bottomY - marginBottom;
        for (let i = lines.length - 1; i >= 0; i--) {
            const y = startY - (lines.length - 1 - i) * lineHeight;
            if (stroke) {
                ctx.lineJoin = 'round'; // v1.140: Arredondar bordas
                ctx.lineCap = 'round';
                ctx.strokeText(lines[i], x, y);
            }
            ctx.fillText(lines[i], x, y);
        }
    }
    function fileToImage(file) {
        return new Promise((res, rej) => {
            const url = URL.createObjectURL(file);
            const img = new Image();
            img.onload = () => {
                URL.revokeObjectURL(url);
                res(img);
            };
            img.onerror = rej;
            img.src = url;
        }
        );
    }

    // Helper function to load image from URL (for captions mode with placeholder/AI images)
    function urlToImage(url) {
        return new Promise((res, rej) => {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = () => res(img);
            img.onerror = () => rej(new Error(`Falha ao carregar imagem: ${url}`));
            img.src = url;
        });
    }

    // Helper function to create a gradient image canvas for placeholder slots
    async function createGradientImage(bgColors, width, height) {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');

        // Use provided bgColors or fallback to default gradient
        const colors = bgColors || ['#4f46e5', '#7c3aed'];
        const gradient = ctx.createLinearGradient(0, 0, width, height);

        if (Array.isArray(colors) && colors.length >= 2) {
            gradient.addColorStop(0, colors[0]);
            gradient.addColorStop(1, colors[1]);
        } else {
            gradient.addColorStop(0, '#4f46e5');
            gradient.addColorStop(1, '#7c3aed');
        }

        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, width, height);

        // Wait for image to fully load from data URL
        return new Promise((resolve) => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.src = canvas.toDataURL('image/png');
        });
    }

});

function resizeModal() {
    const modal = document.getElementById('videoPreviewModal');
    const content = modal?.querySelector('.modal-content');
    if (modal && content) {
        const viewportWidth = window.innerWidth;
        const viewportHeight = window.innerHeight;
        const modalWidth = content.offsetWidth;
        const modalHeight = content.offsetHeight;
        const scaleX = (viewportWidth - 40) / modalWidth;
        const scaleY = (viewportHeight - 40) / modalHeight;
        const scale = Math.min(scaleX, scaleY, 1);
        modal.style.transform = scale < 1 ? `scale(${scale})` : '';
    }
}

window.addEventListener('resize', resizeModal);
window.addEventListener('orientationchange', () => { setTimeout(resizeModal, 100); });

if (document.body) {
    const modalObserver = new MutationObserver(() => {
        const modalOverlay = document.getElementById('videoPreviewModal');
        if (modalOverlay && modalOverlay.classList.contains('active')) setTimeout(resizeModal, 50);
    });
    modalObserver.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style'] });
}

window.resizeVideoPreviewModal = resizeModal;

// v5.9.1 Fixed Fluid Size Adjusters
(function initFluidSizeAdjusters() {
    let adjustInterval = null;
    let cleanupEvents = null;

    function adjustValue(input, action) {
        if (!input) return;
        const step = parseFloat(input.step) || 1;
        let val = parseFloat(input.value);
        if (action === 'increase') val += step;
        else val -= step;
        val = Math.max(parseFloat(input.min), Math.min(parseFloat(input.max), val));
        input.value = val;
        input.dispatchEvent(new Event('input', { bubbles: true }));
    }

    function stopAdjust() {
        if (adjustInterval) {
            clearInterval(adjustInterval);
            adjustInterval = null;
        }
        if (cleanupEvents) {
            cleanupEvents();
            cleanupEvents = null;
        }
    }

    function startAdjust(targetId, action) {
        stopAdjust(); // Stop any existing
        const input = document.getElementById(targetId);
        if (!input) return;

        adjustValue(input, action); // Immediate change

        // Delay for auto-repeat
        const timeoutId = setTimeout(() => {
            adjustInterval = setInterval(() => adjustValue(input, action), 50);
        }, 300);

        // Cleanup function captured in closure
        cleanupEvents = () => {
            clearTimeout(timeoutId);
            document.removeEventListener('mouseup', stopAdjust);
            document.removeEventListener('mouseleave', stopAdjust);
        };

        document.addEventListener('mouseup', stopAdjust);
        document.addEventListener('mouseleave', stopAdjust);
    }

    document.addEventListener('mousedown', (e) => {
        const btn = e.target.closest('.btn-size-adjust');
        if (btn) {
            e.preventDefault();
            startAdjust(btn.dataset.target, btn.dataset.action);
        }
    });
})();

// v5.9.1 Force Initial Text Visibility (Robust)
(function forceInitialVisibility() {
    function triggerUpdates() {
        // 1. Force Input Events (to trigger listeners)
        const inputs = [
            'hitTextFontSize', 'musicNameFontSize', 'phoneFontSize', 'composersFontSize',
            'hitTextInput', 'musicNameInput', 'telefone', 'compositores'
        ];
        inputs.forEach(id => {
            const el = document.getElementById(id);
            if (el) el.dispatchEvent(new Event('input', { bubbles: true }));
        });

        // 2. Direct Renderer Update (Bypassing listeners if needed)
        if (typeof window.previewRenderer !== 'undefined' && window.previewRenderer) {
            try {
                if (typeof window.previewRenderer.syncData === 'function') {
                    window.previewRenderer.syncData();
                    console.log('[ForceInit] syncData called');
                }
                if (typeof window.previewRenderer.updateSize === 'function') {
                    window.previewRenderer.updateSize();
                }
                // Try to force a frame
                if (window.previewRenderer.start && typeof window.previewRenderer.start === 'function') {
                    window.previewRenderer.start();
                }
            } catch (e) {
                console.error('Force Init Error:', e);
            }
        }

        // 3. Official Update Functions
        if (typeof updatePreviewSize === 'function') updatePreviewSize();
        if (typeof forceTemplatePreviewUpdate === 'function') forceTemplatePreviewUpdate();
    }

    if (document.readyState === 'complete' || document.readyState === 'interactive') {
        setTimeout(triggerUpdates, 300);
        setTimeout(triggerUpdates, 1000);
        setTimeout(triggerUpdates, 2000); // Extra safety
    } else {
        document.addEventListener('DOMContentLoaded', () => {
            setTimeout(triggerUpdates, 300);
            setTimeout(triggerUpdates, 1000);
        });
    }
})();

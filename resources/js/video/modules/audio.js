
import { currentGeneration, modeRanges } from './state.js';
import { log, formatTime } from './utils.js';

export function setupAudioPlayer() {
    const audioPlayer = document.getElementById('audioPlayer');
    const playAudioBtn = document.getElementById('playAudio');
    const audioInput = document.getElementById('audio');
    const rangeWrap = document.getElementById('rangeWrap');

    // Elements for timing display
    const currentTimeEl = document.getElementById('currentTime');
    const totalTimeEl = document.getElementById('totalTime');
    const rangeStart = document.getElementById('rangeStart');
    const rangeEnd = document.getElementById('rangeEnd');

    if (!audioPlayer) return;

    // Updates the time display
    audioPlayer.addEventListener('timeupdate', () => {
        if (currentTimeEl) currentTimeEl.textContent = formatTime(audioPlayer.currentTime);

        // Update progress bar helper if it exists
        const progress = (audioPlayer.currentTime / audioPlayer.duration) * 100;
        const progressBar = document.getElementById('audioProgressBar');
        if (progressBar) progressBar.style.width = `${progress}%`;
    });

    audioPlayer.addEventListener('loadedmetadata', () => {
        if (totalTimeEl) totalTimeEl.textContent = formatTime(audioPlayer.duration);
        window.audioDuration = audioPlayer.duration; // Sync global

        // Reset ranges to full duration
        ['color', 'image', 'video_with_captions', 'templates'].forEach(m => {
            modeRanges[m] = { start: 0, end: audioPlayer.duration };
        });

        // Force update UI range sliders
        if (typeof window.initTabRanges === 'function') window.initTabRanges();

        // Update range inputs if they exist globally
        const inicioInput = document.getElementById('inicio');
        const fimInput = document.getElementById('fim');
        if (inicioInput) {
            inicioInput.max = audioPlayer.duration;
            inicioInput.value = 0;
        }
        if (fimInput) {
            fimInput.max = audioPlayer.duration;
            fimInput.value = audioPlayer.duration;
        }

        if (rangeStart) rangeStart.textContent = formatTime(0);
        if (rangeEnd) rangeEnd.textContent = formatTime(audioPlayer.duration);
    });

    if (playAudioBtn) {
        playAudioBtn.addEventListener('click', () => {
            if (audioPlayer.paused) {
                audioPlayer.play();
                playAudioBtn.innerHTML = '<i class="fas fa-pause"></i>';
            } else {
                audioPlayer.pause();
                playAudioBtn.innerHTML = '<i class="fas fa-play"></i>';
            }
        });
    }

    // Handle File Input
    if (audioInput) {
        audioInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) {
                // v1.250: Strict audio validation (no mp4/video)
                const isAudio = file.type.startsWith('audio/') ||
                    file.name.toLowerCase().endsWith('.mp3') ||
                    file.name.toLowerCase().endsWith('.wav') ||
                    file.name.toLowerCase().endsWith('.m4a');
                const isVideo = file.type.startsWith('video/') || file.name.toLowerCase().endsWith('.mp4');

                if (isVideo || !isAudio) {
                    Swal.fire({
                        icon: 'error',
                        title: 'Arquivo inválido',
                        text: 'Por favor, selecione apenas arquivos de áudio (MP3, WAV, etc). Vídeos (MP4) não são permitidos.',
                        confirmButtonColor: '#d33'
                    });
                    audioInput.value = ''; // Reset input
                    return;
                }

                const url = URL.createObjectURL(file);
                audioPlayer.src = url;
                if (rangeWrap) rangeWrap.style.display = 'block';
                log(`Audio loaded: ${file.name}`);
            }
        });
    }
}

// Global duration getter (wrapped to import/export if needed, but currently attached to window in main)
export function getAudioDuration() {
    // This logic is complex and involves DOM checking + state
    // We can keep it here or import the window version
    return window.audioDuration || 0;
}

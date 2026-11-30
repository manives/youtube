
import { modeRanges, currentGeneration } from './state.js';
import { log, formatTime, timeFormatToSeconds } from './utils.js';
import { getAudioDuration } from './audio.js'; // Import global getter or use direct access if unified

// v1.60: Tab switching logic
export function setupTabListeners() {
    const bgTypeTabs = document.querySelectorAll('.bg-type-tab');
    const videoWithCaptionsControls = document.getElementById('videoWithCaptionsControls');
    const backgroundTypeRadios = document.querySelectorAll('input[name="backgroundType"]');

    function updateTabStyles(activeValue) {
        bgTypeTabs.forEach(tab => {
            const icon = tab.querySelector('i');
            if (tab.dataset.value === activeValue) {
                tab.classList.add('active');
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

        if (videoWithCaptionsControls) {
            videoWithCaptionsControls.style.display = activeValue === 'video_with_captions' ? 'flex' : 'none';
        }

        const audioTrimContainer = document.getElementById('audioTrimContainer');
        if (audioTrimContainer) {
            if (activeValue === 'video_with_captions') {
                audioTrimContainer.style.setProperty('display', 'none', 'important');
            } else {
                audioTrimContainer.style.setProperty('display', 'block', 'important');
            }
        }
    }

    bgTypeTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const value = tab.dataset.value;
            const radio = document.querySelector(`input[name="backgroundType"][value="${value}"]`);
            if (radio) {
                radio.checked = true;
                radio.dispatchEvent(new Event('change', { bubbles: true }));
            }
            updateTabStyles(value);

            // Trigger global renderer update if available
            if (window.previewRenderer && typeof window.previewRenderer.updateMode === 'function') {
                window.previewRenderer.updateMode(value);
            }
        });
    });

    // Initial style update
    const checked = document.querySelector('input[name="backgroundType"]:checked');
    if (checked) updateTabStyles(checked.value);

    // Visibility toggling based on radio change
    backgroundTypeRadios.forEach(radio => {
        radio.addEventListener('change', (e) => {
            const selectedType = e.target.value;

            // Toggle specific containers
            const containers = {
                'color': 'backgroundColorContainer',
                'image': 'backgroundImagesOnlyContainer',
                'video_with_captions': 'backgroundCaptionsContainer',
                'templates': 'backgroundTemplatesContainer'
            };

            for (const [type, id] of Object.entries(containers)) {
                const el = document.getElementById(id);
                if (el) el.style.display = selectedType === type ? 'block' : 'none';
            }

            // Also update tab styles to match radio
            updateTabStyles(selectedType);

            // Trigger global updates if needed (legacy support)
            if (selectedType === 'video_with_captions' && typeof window.onUseCaptionsChange === 'function') {
                window.onUseCaptionsChange();
            }
        });
    });
}

// v1.60: Range Sliders logic
export function initTabRanges() {
    document.querySelectorAll('.tab-range-container').forEach(container => {
        const rsStart = container.querySelector('.rs-start');
        const rsEnd = container.querySelector('.rs-end');
        if (!rsStart || !rsEnd) return; // Skip if incomplete

        const updateRange = () => updateRangeSlider(container);

        rsStart.addEventListener('input', () => {
            rsStart.dataset.last = 'true';
            updateRange();
        });
        rsEnd.addEventListener('input', () => {
            rsEnd.dataset.last = 'true';
            updateRange();
        });

        // Mouse/Touch events for "final" update (optional, but good for heavy operations)
        ['mouseup', 'touchend'].forEach(evt => {
            rsStart.addEventListener(evt, () => {
                rsStart.dataset.last = 'true';
                updateRange();
            });
            rsEnd.addEventListener(evt, () => {
                rsEnd.dataset.last = 'true';
                updateRange();
            });
        });
    });
}

export function updateRangeSlider(container, skipRender = false) {
    if (!container) {
        // Fallback: try to find active container
        const selectedType = document.querySelector('input[name="backgroundType"]:checked')?.value || 'color';
        // Map type to probable container ID or class
        // This part is tricky without DOM context, relying on passed container is better
        return;
    }

    const rsStart = container.querySelector('.rs-start');
    const rsEnd = container.querySelector('.rs-end');
    const track = container.querySelector('.rs-track');
    const displayDuration = container.querySelector('.rs-display-duration');
    const selectedType = container.closest('.list-group-item')?.querySelector('input[name="backgroundType"]')?.value ||
        document.querySelector('input[name="backgroundType"]:checked')?.value || 'color';

    if (!rsStart || !rsEnd) return;

    let startVal = parseFloat(rsStart.value);
    let endVal = parseFloat(rsEnd.value);

    // Prevent overlap
    if (endVal < startVal) {
        if (rsEnd.dataset.last === 'true') {
            rsStart.value = endVal;
            startVal = endVal;
        } else {
            rsEnd.value = startVal;
            endVal = startVal;
        }
    }

    // Update State
    modeRanges[selectedType] = { start: startVal, end: endVal };

    // Visual Update (Track)
    if (track) {
        const max = parseFloat(rsEnd.max) || 100;
        const leftPercent = (startVal / max) * 100;
        const widthPercent = ((endVal - startVal) / max) * 100;
        track.style.left = `${leftPercent}%`;
        track.style.width = `${widthPercent}%`;
    }

    // Visual Update (Text)
    if (displayDuration) {
        let duration = endVal - startVal;
        if (duration < 0) duration = 0;
        displayDuration.textContent = formatTime(duration);
    }

    // Reset dataset flags
    rsStart.dataset.last = 'false';
    rsEnd.dataset.last = 'false';

    // Global Sync (Legacy)
    if (!skipRender) {
        // Notify timeline or preview if needed
        if (typeof window.renderTimeline === 'function') window.renderTimeline();
    }
}

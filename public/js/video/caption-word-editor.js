/**
 * Caption Word Editor Module
 * Handles word-level caption editing functionality
 */

// Alternar entre abas
window.switchCaptionTab = function (tabName) {
    console.log('[CaptionEditor] Switching to tab:', tabName);

    // Atualizar botões de aba
    document.querySelectorAll('.caption-tab').forEach(tab => {
        const isActive = tab.dataset.tab === tabName;
        tab.classList.toggle('active', isActive);

        // Atualizar estilos inline
        if (isActive) {
            tab.style.color = '#d97706';
            tab.style.borderBottomColor = '#d97706';
        } else {
            tab.style.color = '#6b7280';
            tab.style.borderBottomColor = 'transparent';
        }
    });

    // Atualizar views
    const phraseView = document.getElementById('captionPhraseView');
    const wordView = document.getElementById('captionWordView');

    if (phraseView && wordView) {
        phraseView.style.display = (tabName === 'phrases') ? 'block' : 'none';
        wordView.style.display = (tabName === 'words') ? 'block' : 'none';
    }

    // Renderizar aba ativa
    if (tabName === 'words') {
        renderCaptionWordList();
    }
};

// Renderizar lista de palavras
function renderCaptionWordList() {
    const container = document.getElementById('captionWordListContainer');
    if (!container) {
        console.error('[CaptionEditor] Container captionWordListContainer not found');
        return;
    }

    container.innerHTML = '';

    // Acessar currentCaptions do escopo global
    if (typeof window.currentCaptions === 'undefined' || !window.currentCaptions) {
        console.log('[CaptionEditor] Checking window.currentCaptions:', window.currentCaptions);
        console.log('[CaptionEditor] Type:', typeof window.currentCaptions);
        console.log('[CaptionEditor] Length:', window.currentCaptions ? window.currentCaptions.length : 'undefined');
        console.warn('[CaptionEditor] No captions available');
        container.innerHTML = '<div style="padding:20px;text-align:center;color:#6b7280">Nenhuma legenda disponível</div>';
        return;
    }

    window.currentCaptions.forEach((caption, phraseIndex) => {
        // Cabeçalho da frase
        const phraseHeader = document.createElement('div');
        phraseHeader.className = 'caption-phrase-header';
        phraseHeader.style.cssText = 'display:flex;justify-content:space-between;align-items:center;padding:12px;background:#f3f4f6;border-radius:8px;margin-bottom:8px';
        phraseHeader.innerHTML = `
            <div style="display:flex;gap:12px;align-items:center">
                <span style="font-weight:700;color:#374151">Frase ${phraseIndex + 1}</span>
                <span style="font-size:12px;color:#6b7280;font-family:monospace">${caption.start_time.toFixed(2)}s - ${caption.end_time.toFixed(2)}s</span>
            </div>
            <button class="phrase-play-btn" onclick="playCaptionLine(${phraseIndex})" 
                style="padding:6px 12px;background:#d97706;border:none;border-radius:6px;cursor:pointer;color:#fff">
                <i class="fas fa-play"></i>
            </button>
        `;
        container.appendChild(phraseHeader);

        // Grid de palavras
        const wordsGrid = document.createElement('div');
        wordsGrid.className = 'caption-words-grid';
        wordsGrid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:8px;margin-bottom:24px;padding:8px;background:#fafafa;border-radius:8px';

        // Verificar se há palavras individuais
        if (caption.words && caption.words.length > 0) {
            caption.words.forEach((word, wordIndex) => {
                const wordItem = createWordItem(phraseIndex, wordIndex, word);
                wordsGrid.appendChild(wordItem);
            });
        } else {
            // Fallback: dividir texto em palavras se não houver dados
            const words = caption.text.split(' ');
            const duration = caption.end_time - caption.start_time;
            const timePerWord = duration / words.length;

            // Criar estrutura de palavras estimada
            if (!caption.words) caption.words = [];

            words.forEach((wordText, wordIndex) => {
                const wordStart = caption.start_time + (wordIndex * timePerWord);
                const wordEnd = wordStart + timePerWord;

                const word = {
                    text: wordText,
                    start: wordStart,
                    end: wordEnd,
                    confidence: caption.confidence || 0.5
                };

                caption.words.push(word);

                const wordItem = createWordItem(phraseIndex, wordIndex, word);
                wordsGrid.appendChild(wordItem);
            });
        }

        container.appendChild(wordsGrid);
    });
}

// Criar item de palavra
function createWordItem(phraseIndex, wordIndex, word) {
    const wordItem = document.createElement('div');
    wordItem.className = 'caption-word-item';
    wordItem.style.cssText = 'display:flex;flex-direction:column;gap:4px;padding:8px;background:white;border:1px solid #e5e7eb;border-radius:6px';

    const wordStart = typeof word.start !== 'undefined' ? word.start : (word.startTime || 0);
    const wordEnd = typeof word.end !== 'undefined' ? word.end : (word.endTime || 0);

    wordItem.innerHTML = `
        <input 
            type="text" 
            class="word-text-input" 
            value="${word.text}"
            onchange="updateWordText(${phraseIndex}, ${wordIndex}, this.value)"
            onfocus="seekToWord(${phraseIndex}, ${wordIndex})"
            style="width:100%;padding:6px 8px;border:1px solid #d1d5db;border-radius:4px;font-size:14px;font-weight:600"
        />
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:4px 0">
            <span style="color:#6b7280;font-size:11px;font-family:monospace">${wordStart.toFixed(2)}s - ${wordEnd.toFixed(2)}s</span>
            <button 
                class="word-play-btn" 
                onclick="playWord(${phraseIndex}, ${wordIndex})" 
                title="Ouvir palavra"
                style="padding:4px 8px;background:#f3f4f6;border:1px solid #d1d5db;border-radius:4px;cursor:pointer;font-size:11px;color:#d97706"
            >
                <i class="fas fa-volume-up"></i> Ouvir
            </button>
        </div>
    `;

    return wordItem;
}

// Atualizar texto de palavra
window.updateWordText = function (phraseIndex, wordIndex, newText) {
    if (!window.currentCaptions || !window.currentCaptions[phraseIndex]) return;

    window.currentCaptions[phraseIndex].words[wordIndex].text = newText;
    // Sincronizar com frase completa e re-renderizar
    recalculatePhraseTimestamps(phraseIndex);

    console.log('[CaptionEditor] Updated word text:', phraseIndex, wordIndex, newText);
};

// Atualizar timestamp de palavra (DESABILITADO - usuário não pode alterar timestamps)
/*
window.updateWordTime = function (phraseIndex, wordIndex, field, value) {
    if (!window.currentCaptions || !window.currentCaptions[phraseIndex]) return;

    window.currentCaptions[phraseIndex].words[wordIndex][field] = parseFloat(value);
    // Recalcular timestamps da frase
    recalculatePhraseTimestamps(phraseIndex);

    console.log('[CaptionEditor] Updated word time:', phraseIndex, wordIndex, field, value);
};
*/

// Sincronizar frase a partir das palavras
function syncPhraseFromWords(phraseIndex) {
    const caption = window.currentCaptions[phraseIndex];
    if (caption.words && caption.words.length > 0) {
        caption.text = caption.words.map(w => w.text).join(' ');

        // v1.260: Robust timestamp extraction
        const getStart = w => typeof w.start !== 'undefined' ? w.start : (w.startTime || 0);
        const getEnd = w => typeof w.end !== 'undefined' ? w.end : (w.endTime || 0);

        caption.start_time = Math.min(...caption.words.map(getStart));
        caption.end_time = Math.max(...caption.words.map(getEnd));

        // Sync camelCase aliases for legacy support
        caption.startTime = caption.start_time;
        caption.endTime = caption.end_time;
    }
}

// Recalcular timestamps da frase
function recalculatePhraseTimestamps(phraseIndex) {
    syncPhraseFromWords(phraseIndex);

    // Atualizar view de frases se estiver visível
    const phraseView = document.getElementById('captionPhraseView');
    if (phraseView && phraseView.style.display !== 'none') {
        // Renderizar novamente a lista de frases
        if (typeof window.renderCaptionList === 'function') {
            window.renderCaptionList();
        }
    }
}

// Tocar palavra específica
window.playWord = function (phraseIndex, wordIndex) {
    const modalAudio = document.getElementById('captionAudioPlayer');
    if (!modalAudio || !window.currentCaptions || !window.currentCaptions[phraseIndex]) return;

    const word = window.currentCaptions[phraseIndex].words[wordIndex];

    const wordStart = typeof word.start !== 'undefined' ? word.start : (word.startTime || 0);
    const wordEnd = typeof word.end !== 'undefined' ? word.end : (word.endTime || 0);

    modalAudio.currentTime = wordStart;
    modalAudio.play();

    // Parar no fim da palavra
    const checkStop = () => {
        if (modalAudio.currentTime >= wordEnd) {
            modalAudio.pause();
            modalAudio.removeEventListener('timeupdate', checkStop);
        }
    };
    modalAudio.addEventListener('timeupdate', checkStop);

    console.log('[CaptionEditor] Playing word:', word.text, wordStart, wordEnd);
};

// Buscar posição da palavra
window.seekToWord = function (phraseIndex, wordIndex) {
    const modalAudio = document.getElementById('captionAudioPlayer');
    if (!modalAudio || !window.currentCaptions || !window.currentCaptions[phraseIndex]) return;

    const wordStart = typeof word.start !== 'undefined' ? word.start : (word.startTime || 0);
    modalAudio.currentTime = wordStart;

    console.log('[CaptionEditor] Seeking to word:', word.text, wordStart);
};

console.log('[CaptionEditor] Word editor module loaded');

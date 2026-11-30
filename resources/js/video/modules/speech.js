
// Estado global de legendas
export let subtitlesData = [];
export let currentSubtitle = '';
let speechRecognition = null;
let isRecognizing = false;
let audioSourceNode = null;
let mediaStreamDestination = null;

const subtitlesStatusEl = document.getElementById('subtitlesStatus');

function updateSubtitlesStatus(msg, color) {
    if (subtitlesStatusEl) {
        // Only show status element if it's not empty, for pro engine we handle state via main button
        subtitlesStatusEl.style.display = msg ? 'block' : 'none';
        subtitlesStatusEl.style.color = color || '#475569';
        subtitlesStatusEl.innerText = msg;
    }
}

export async function startSpeechRecognition(audioElement, startTime, audioFile = null) {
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

        // Para arquivos de áudio, usar o sistema de IA da plataforma (log removido a pedido)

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

                // Mapear e filtrar
                subtitlesData = data.subtitles.map(sub => {
                    // Normalize timestamps (ASR might return start, start_time or startTime)
                    const rawStart = sub.start ?? sub.start_time ?? sub.startTime ?? 0;
                    const rawEnd = sub.end ?? sub.end_time ?? sub.endTime ?? 0;

                    return {
                        text: sub.text,
                        startTime: parseFloat(rawStart),
                        endTime: parseFloat(rawEnd),
                        confidence: sub.confidence,
                        words: (sub.words || []).map(w => ({
                            text: w.text,
                            start: parseFloat(w.start ?? w.start_time ?? w.startTime ?? rawStart),
                            end: parseFloat(w.end ?? w.end_time ?? w.endTime ?? rawEnd),
                            confidence: w.confidence
                        }))
                    };
                }).filter(sub => {
                    return true;
                });

                // Disparar evento para atualizar a interface
                document.dispatchEvent(new CustomEvent('subtitlesLoaded', { detail: subtitlesData }));

            } else {
                throw new Error(data.error || 'Erro desconhecido na transcrição');
            }
        } catch (error) {
            console.error('Erro na transcrição:', error);
            updateSubtitlesStatus(`❌ ${error.message}`, '#f44336');
            throw error;
        }
    }
}

export function stopSpeechRecognition() {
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

export function getSubtitleAtTime(time, customData = null) {
    const data = customData || subtitlesData;
    if (!data || data.length === 0) {
        return null;
    }

    // Buscar legenda que corresponde ao tempo atual
    for (let i = 0; i < data.length; i++) {
        const sub = data[i];
        const subStart = typeof sub.startTime !== 'undefined' ? sub.startTime : sub.start_time;
        const subEnd = typeof sub.endTime !== 'undefined' ? sub.endTime : sub.end_time;
        if (time >= subStart && time <= subEnd) {
            return sub; // Retornar o objeto completo, não apenas o texto
        }
    }

    return null;
}

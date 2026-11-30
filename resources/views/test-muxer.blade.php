<!DOCTYPE html>
<html lang="pt-br">

<head>
    <meta charset="UTF-8">
    <title>Teste Export MP4 - Muxer Pro v5 (Local)</title>
    <!-- Use local library to avoid CDN issues -->
    <script src="/js/video/mp4-muxer.js"></script>
    <style>
        body {
            background: #111;
            color: white;
            text-align: center;
            font-family: 'Segoe UI', system-ui;
            padding: 20px;
        }

        .container {
            max-width: 900px;
            margin: 0 auto;
            background: #1a1a1a;
            padding: 30px;
            border-radius: 15px;
            box-shadow: 0 10px 40px rgba(0, 0, 0, 0.6);
        }

        canvas {
            background: #000;
            border: 3px solid #333;
            max-width: 100%;
            height: auto;
            border-radius: 10px;
            margin: 20px 0;
            display: block;
            margin-left: auto;
            margin-right: auto;
        }

        .controls {
            display: grid;
            gap: 20px;
            grid-template-columns: 1fr 1fr;
            margin-top: 20px;
            text-align: left;
        }

        .input-group {
            background: #252525;
            padding: 15px;
            border-radius: 10px;
            border: 1px solid #444;
        }

        label {
            display: block;
            margin-bottom: 10px;
            font-weight: 600;
            color: #3b82f6;
            font-size: 14px;
            text-transform: uppercase;
        }

        input[type="file"] {
            width: 100%;
            color: #999;
        }

        .btn-group {
            grid-column: span 2;
            display: flex;
            gap: 15px;
        }

        button {
            flex: 1;
            padding: 16px;
            font-size: 16px;
            font-weight: 700;
            border: none;
            border-radius: 8px;
            cursor: pointer;
            transition: all 0.3s;
            text-transform: uppercase;
        }

        #previewBtn {
            background: #3b82f6;
            color: white;
        }

        #previewBtn:hover {
            background: #2563eb;
        }

        #startBtn {
            background: #10b981;
            color: white;
        }

        #startBtn:hover {
            background: #059669;
        }

        button:disabled {
            background: #444 !important;
            opacity: 0.5;
            cursor: not-allowed;
        }

        #log {
            margin-top: 20px;
            padding: 15px;
            color: #10b981;
            font-weight: 600;
            background: #064e3b33;
            border-radius: 8px;
            min-height: 20px;
        }

        .error-log {
            color: #ef4444 !important;
            background: #7f1d1d33 !important;
        }

        #progressWrap {
            display: none;
            margin-top: 16px;
            background: #252525;
            border-radius: 10px;
            padding: 16px;
            border: 1px solid #444;
        }

        #progressLabel {
            font-size: 14px;
            color: #aaa;
            margin-bottom: 8px;
            display: flex;
            justify-content: space-between;
        }

        #progressBar {
            width: 100%;
            height: 12px;
            background: #333;
            border-radius: 6px;
            overflow: hidden;
            margin-bottom: 15px;
        }

        .result-actions {
            display: none;
            gap: 10px;
            margin-top: 15px;
        }

        .btn-download {
            background: #10b981;
            color: white;
            padding: 12px;
            border-radius: 6px;
            text-decoration: none;
            font-weight: bold;
            flex: 1;
            text-align: center;
            border: none;
            cursor: pointer;
            font-family: inherit;
        }

        #finalPreview {
            display: none;
            width: 100%;
            max-width: 480px;
            margin: 15px auto;
            border-radius: 8px;
            border: 2px solid #334155;
        }

        #progressFill {
            height: 100%;
            width: 0%;
            background: linear-gradient(90deg, #10b981, #3b82f6);
            border-radius: 6px;
            transition: width 0.3s ease;
        }
    </style>
</head>

<body>
    <div class="container">
        <h2>WebCodecs + MP4-Muxer Engine</h2>
        <p style="color: #888;">Motor Local (Sem Dependência de Internet)</p>

        <canvas id="c" width="1080" height="1920"></canvas>

        <div class="controls">
            <div class="input-group">
                <label>1. Imagens do Slideshow</label>
                <input type="file" id="imageInput" multiple accept="image/*">
            </div>
            <div class="input-group">
                <label>2. Trilha Sonora (Áudio)</label>
                <input type="file" id="audioInput"
                    accept=".mp3,.wav,.ogg,.m4a,.aac,.flac,audio/mpeg,audio/mp3,audio/wav,audio/ogg,audio/x-m4a,audio/aac,audio/flac">
            </div>
            <div class="input-group" style="grid-column: span 2; display: flex; gap: 20px;">
                <div style="flex: 1;">
                    <label>Largura (Width)</label>
                    <input type="number" id="resWidth" value="1080" step="2"
                        style="width: 100%; padding: 8px; border-radius: 5px; border: 1px solid #444; background: #333; color: white;">
                </div>
                <div style="flex: 1;">
                    <label>Altura (Height)</label>
                    <input type="number" id="resHeight" value="1920" step="2"
                        style="width: 100%; padding: 8px; border-radius: 5px; border: 1px solid #444; background: #333; color: white;">
                </div>
            </div>
            <div class="btn-group">
                <button id="previewBtn">TESTAR PRÉVIA</button>
                <button id="startBtn">GERAR MP4 FINAL</button>
            </div>
        </div>

        <div id="log">Aguardando arquivos...</div>

        <div id="progressWrap">
            <div id="progressLabel">
                <span id="progressText">Renderizando...</span>
                <span id="progressTime">0s</span>
            </div>
            <div id="progressBar">
                <div id="progressFill"></div>
            </div>

            <video id="finalPreview" controls></video>

            <div class="result-actions" id="resultActions">
                <button type="button" id="manualDownloadBtn" class="btn-download">BAIXAR VÍDEO MP4</button>
            </div>
        </div>
    </div>

    <script>
        const canvas = document.getElementById('c');
        const ctx = canvas.getContext('2d', { alpha: false });
        const log = document.getElementById('log');
        const previewBtn = document.getElementById('previewBtn');
        const startBtn = document.getElementById('startBtn');
        const resWidthInput = document.getElementById('resWidth');
        const resHeightInput = document.getElementById('resHeight');

        function updateCanvasSize() {
            canvas.width = parseInt(resWidthInput.value) || 1080;
            canvas.height = parseInt(resHeightInput.value) || 1920;
            updateLog(`Resolução Alterada: ${canvas.width}x${canvas.height}`);
            if (loadedImages.length > 0) renderFrame(0);
        }

        resWidthInput.addEventListener('change', updateCanvasSize);
        resHeightInput.addEventListener('change', updateCanvasSize);

        let loadedImages = [];
        let audioBuffer = null;
        let isPlaying = false;
        let audioCtx = null;
        let audioSource = null;
        let previewStartTime = 0;

        const IMG_DURATION = 3;
        const TRANSITION = 1;

        function updateLog(msg, isError = false) {
            log.innerText = msg;
            log.className = isError ? "error-log" : "";
            console.log(isError ? "[ERROR] " : "[LOG] ", msg);
        }

        // Check if lib is there
        if (window.Mp4Muxer) {
            updateLog("SISTEMA LOCAL PRONTO: Biblioteca carregada do servidor.");
        } else {
            updateLog("ERRO: Biblioteca mp4-muxer.js não encontrada em /js/video/.", true);
        }

        // ---------- ASSET LOADING ----------
        document.getElementById('imageInput').addEventListener('change', async (e) => {
            updateLog("Carregando imagens...");
            loadedImages = [];
            try {
                for (const file of e.target.files) {
                    const img = new Image();
                    img.src = URL.createObjectURL(file);
                    await new Promise((res, rej) => {
                        img.onload = res;
                        img.onerror = rej;
                    });
                    loadedImages.push(img);
                }
                updateLog(`${loadedImages.length} imagens carregadas.`);
                renderFrame(0);
            } catch (err) {
                updateLog("Erro ao carregar imagens.", true);
            }
        });

        document.getElementById('audioInput').addEventListener('change', async (e) => {
            updateLog("Processando áudio...");
            try {
                if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
                const file = e.target.files[0];
                const arrayBuffer = await file.arrayBuffer();
                audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
                updateLog(`Áudio pronto! (${audioBuffer.duration.toFixed(1)}s)`);
            } catch (err) {
                updateLog("Erro ao processar áudio.", true);
            }
        });

        function drawImageFit(img) {
            const scale = Math.max(canvas.width / img.width, canvas.height / img.height);
            const w = img.width * scale;
            const h = img.height * scale;
            ctx.drawImage(img, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
        }

        function renderFrame(time) {
            ctx.fillStyle = '#111';
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            const totalSlide = IMG_DURATION + TRANSITION;
            const index = Math.floor(time / totalSlide);
            if (index >= loadedImages.length) {
                if (loadedImages.length > 0) drawImageFit(loadedImages[loadedImages.length - 1]);
                return false;
            }

            const img = loadedImages[index];
            const local = time % totalSlide;

            if (local < IMG_DURATION) {
                ctx.globalAlpha = 1;
                drawImageFit(img);
            } else {
                const progress = (local - IMG_DURATION) / TRANSITION;
                ctx.globalAlpha = 1 - progress;
                drawImageFit(img);
                if (loadedImages[index + 1]) {
                    ctx.globalAlpha = progress;
                    drawImageFit(loadedImages[index + 1]);
                }
            }

            ctx.globalAlpha = 1;
            ctx.fillStyle = "rgba(0,0,0,0.8)";
            ctx.fillRect(0, canvas.height - 60, canvas.width, 60);
            ctx.fillStyle = "#10b981";
            ctx.font = "bold 20px monospace";
            ctx.fillText(` ▶ PRÉVIA: ${time.toFixed(1)}s`, 30, canvas.height - 22);
            return true;
        }

        previewBtn.onclick = async () => {
            if (loadedImages.length === 0 || !audioBuffer) return updateLog("Carregue arquivos!", true);

            if (isPlaying) {
                isPlaying = false;
                if (audioSource) {
                    try { audioSource.stop(); } catch (e) { }
                }
                previewBtn.innerText = "TESTAR PRÉVIA";
                return;
            }

            if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            if (audioCtx.state === 'suspended') await audioCtx.resume();

            isPlaying = true;
            previewBtn.innerText = "PARAR";
            audioSource = audioCtx.createBufferSource();
            audioSource.buffer = audioBuffer;
            audioSource.connect(audioCtx.destination);
            previewStartTime = audioCtx.currentTime;
            audioSource.start(0);

            function loop() {
                if (!isPlaying) return;
                const active = renderFrame(audioCtx.currentTime - previewStartTime);
                if (!active || (audioCtx.currentTime - previewStartTime) >= audioBuffer.duration) {
                    isPlaying = false;
                    previewBtn.innerText = "TESTAR PRÉVIA";
                    return;
                }
                requestAnimationFrame(loop);
            }
            loop();
        };

        startBtn.onclick = async () => {
            if (!window.Mp4Muxer) return updateLog("Muxer não carregado!", true);
            if (loadedImages.length === 0 || !audioBuffer) return alert("Arquivos ausentes!");

            startBtn.disabled = true;
            updateLog("Exportando MP4 Local...");
            const progressWrap = document.getElementById('progressWrap');
            const progressFill = document.getElementById('progressFill');
            const progressText = document.getElementById('progressText');
            const progressTime = document.getElementById('progressTime');
            progressWrap.style.display = 'block';

            const exportStart = performance.now();

            try {
                // TEST: use full audio duration to simulate 118s / 3553 frames
                const duration = audioBuffer.duration;
                const fps = 30;
                const totalFrames = Math.floor(duration * fps);

                const width = canvas.width;
                const height = canvas.height;

                const target = new Mp4Muxer.ArrayBufferTarget();
                const muxer = new Mp4Muxer.Muxer({
                    target: target,
                    video: { codec: 'avc', width: width, height: height, frameRate: fps },
                    audio: { codec: 'aac', sampleRate: audioBuffer.sampleRate, numberOfChannels: audioBuffer.numberOfChannels },
                    fastStart: 'in-memory'
                });

                const videoEncoder = new VideoEncoder({
                    output: (chunk, metadata) => muxer.addVideoChunk(chunk, metadata),
                    error: (e) => console.error(e)
                });
                videoEncoder.configure({ codec: 'avc1.640033', width: width, height: height, bitrate: 50_000_000, framerate: fps, hardwareAcceleration: 'prefer-hardware' });

                const audioEncoder = new AudioEncoder({
                    output: (chunk, metadata) => muxer.addAudioChunk(chunk, metadata),
                    error: (e) => console.error(e)
                });
                audioEncoder.configure({ codec: 'mp4a.40.2', sampleRate: audioBuffer.sampleRate, numberOfChannels: audioBuffer.numberOfChannels, bitrate: 128_000 });

                // v1.388: Pipelined frame loop with backpressure
                for (let i = 0; i < totalFrames; i++) {
                    renderFrame(i / fps);

                    const frame = new VideoFrame(canvas, { timestamp: (i * 1_000_000) / fps, duration: 1_000_000 / fps });
                    videoEncoder.encode(frame, { keyFrame: i % 60 === 0 });
                    frame.close();

                    // Backpressure: yield if GPU queue is backed up
                    if (videoEncoder.encodeQueueSize > 30) {
                        await new Promise(resolve => setTimeout(resolve, 0));
                    }

                    if (i % 30 === 0) {
                        const progress = (i / totalFrames) * 0.9;
                        const pct = Math.round(progress * 100);
                        progressFill.style.width = pct + '%';
                        progressText.innerText = `Renderizando Vídeo...`;

                        const now = performance.now();
                        const elapsedSec = (now - exportStart) / 1000;
                        const fpsEncoding = (i + 1) / elapsedSec;
                        const remainingFrames = totalFrames - i;
                        const eta = (remainingFrames / fpsEncoding).toFixed(1);

                        progressTime.innerText = `Restam: ${eta}s`;

                        if (i % 60 === 0) updateLog(`Frames: ${i}/${totalFrames} | Speed: ${fpsEncoding.toFixed(1)} fps`);
                    }
                }
                updateLog("Finalizando vídeo (flush)...");
                await videoEncoder.flush();

                updateLog("Processando áudio...");
                const sampleSize = 1024;
                for (let offset = 0; offset < audioBuffer.length; offset += sampleSize) {
                    const length = Math.min(sampleSize, audioBuffer.length - offset);
                    const data = new Float32Array(length * audioBuffer.numberOfChannels);
                    for (let c = 0; c < audioBuffer.numberOfChannels; c++) {
                        const chData = audioBuffer.getChannelData(c);
                        for (let s = 0; s < length; s++) data[s * audioBuffer.numberOfChannels + c] = chData[offset + s];
                    }
                    const ad = new AudioData({
                        format: 'f32', sampleRate: audioBuffer.sampleRate, numberOfFrames: length,
                        numberOfChannels: audioBuffer.numberOfChannels, timestamp: (offset * 1_000_000) / audioBuffer.sampleRate, data
                    });
                    audioEncoder.encode(ad);
                    ad.close();

                    if (offset % (sampleSize * 100) === 0) {
                        const progress = 0.9 + (offset / audioBuffer.length) * 0.1;
                        const pct = Math.round(progress * 100);
                        progressFill.style.width = pct + '%';
                        progressText.innerText = `Finalizando Áudio: ${pct}%`;
                    }
                }
                await audioEncoder.flush();

                videoEncoder.close();
                audioEncoder.close();

                muxer.finalize();
                const { buffer } = target;
                const totalTime = ((performance.now() - exportStart) / 1000).toFixed(2);

                progressFill.style.width = '100%';
                progressText.innerText = 'Concluído!';

                const videoBlob = new Blob([buffer], { type: 'video/mp4' });
                const videoURL = URL.createObjectURL(videoBlob);

                // v1.385: Manual download instead of automatic
                const finalPreview = document.getElementById('finalPreview');
                const resultActions = document.getElementById('resultActions');
                const manualDownloadBtn = document.getElementById('manualDownloadBtn');

                if (finalPreview) {
                    finalPreview.src = videoURL;
                    finalPreview.style.display = 'block';
                }

                if (resultActions) resultActions.style.display = 'flex';

                if (manualDownloadBtn) {
                    manualDownloadBtn.onclick = () => {
                        const a = document.createElement('a');
                        a.href = videoURL;
                        a.download = `meuhit-muxer-local-${Date.now()}.mp4`;
                        document.body.appendChild(a);
                        a.click();
                        setTimeout(() => document.body.removeChild(a), 100);
                    };
                }

                updateLog(`✅ MP4 Gerado! Tempo total: ${totalTime}s | Frames: ${totalFrames} | Resolução: ${canvas.width}x${canvas.height}`);
            } catch (err) {
                updateLog("Erro: " + err.message, true);
                console.error(err);
            } finally {
                startBtn.disabled = false;
            }
        };
    </script>
</body>

</html>
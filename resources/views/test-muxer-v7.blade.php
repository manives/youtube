<!DOCTYPE html>
<html lang="pt-br">

<head>
    <meta charset="UTF-8">
    <title>DIAGNÓSTICO V7 - Muxer Pro vs Real</title>
    <script src="/js/video/mp4-muxer.js"></script>
    <style>
        body {
            background: #0f172a;
            color: white;
            text-align: center;
            font-family: 'Inter', system-ui;
            padding: 20px;
        }

        .container {
            max-width: 1000px;
            margin: 0 auto;
            background: #1e293b;
            padding: 30px;
            border-radius: 15px;
            box-shadow: 0 10px 40px rgba(0, 0, 0, 0.6);
        }

        .grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 20px;
            text-align: left;
        }

        .panel {
            background: #334155;
            padding: 20px;
            border-radius: 10px;
        }

        h2 {
            color: #38bdf8;
            margin-top: 0;
        }

        canvas {
            background: #000;
            border: 2px solid #475569;
            max-width: 100%;
            height: auto;
            border-radius: 8px;
            margin: 20px 0;
        }

        .input-group {
            margin-bottom: 15px;
        }

        label {
            display: block;
            margin-bottom: 5px;
            font-weight: 600;
            font-size: 13px;
            color: #94a3b8;
        }

        button {
            width: 100%;
            padding: 14px;
            font-weight: 700;
            border: none;
            border-radius: 6px;
            cursor: pointer;
            transition: 0.2s;
            margin-top: 10px;
        }

        .btn-test {
            background: #3b82f6;
            color: white;
        }

        .btn-real {
            background: #10b981;
            color: white;
        }

        button:hover {
            filter: brightness(1.2);
        }

        button:disabled {
            opacity: 0.4;
            cursor: not-allowed;
        }

        #log {
            margin-top: 20px;
            padding: 15px;
            background: #020617;
            color: #10b981;
            font-family: monospace;
            border-radius: 6px;
            text-align: left;
            max-height: 200px;
            overflow-y: auto;
            white-space: pre-wrap;
        }

        .stat-box {
            display: flex;
            justify-content: space-between;
            padding: 5px 0;
            border-bottom: 1px solid #475569;
        }
    </style>
</head>

<body>
    <div class="container">
        <h2>Diagnóstico de Performance V7</h2>
        <p style="color: #94a3b8;">Objetivo: Isolar por que o gerador real ("minutos") é mais lento que o teste ("5s")
        </p>

        <canvas id="c" width="1280" height="720"></canvas>

        <div class="grid">
            <div class="panel">
                <h3>1. Assets de Teste</h3>
                <div class="input-group">
                    <label>Imagens ( múltiplas )</label>
                    <input type="file" id="imageInput" multiple accept="image/*">
                </div>
                <div class="input-group">
                    <label>Áudio ( MP3/WAV )</label>
                    <input type="file" id="audioInput"
                        accept=".mp3,.wav,.ogg,.m4a,.aac,.flac,audio/mpeg,audio/mp3,audio/wav,audio/ogg,audio/x-m4a,audio/aac,audio/flac">
                </div>
                <div class="input-group">
                    <label>Parâmetros ( JSON do compositor )</label>
                    <input type="file" id="jsonInput" accept=".json">
                </div>
            </div>

            <div class="panel">
                <h3>2. Execução</h3>
                <div class="stat-box"><span>Frames Totais:</span> <span id="stat-frames">0</span></div>
                <div class="stat-box"><span>Tempo Estimado:</span> <span id="stat-time">0s</span></div>
                <button id="btnCore" class="btn-test">TESTE 1: APENAS DRAWIMAGE (Otimizado)</button>
                <button id="btnReal" class="btn-real">TESTE 2: ENGINE PRO (Completo)</button>
            </div>
        </div>

        <div id="log">Console de Diagnóstico v7 pronto...</div>
    </div>

    <script type="module">
        // Importar módulos reais do projeto (se o build permitisse, mas aqui vamos simular ou usar paths diretos)
        // Nota: Para este teste isolado, vamos usar uma versão "espelhada" do render-engine-muxer.js

        const canvas = document.getElementById('c');
        const ctx = canvas.getContext('2d', { alpha: false });
        const logEl = document.getElementById('log');

        let loadedImages = [];
        let audioBuffer = null;
        let config = null;

        function updateLog(msg, color = "#10b981") {
            const time = new Date().toLocaleTimeString();
            logEl.innerHTML += `<div>[${time}] <span style="color:${color}">${msg}</span></div>`;
            logEl.scrollTop = logEl.scrollHeight;
            console.log(msg);
        }

        // --- ASSET LOADING ---
        document.getElementById('imageInput').onchange = async (e) => {
            updateLog("Carregando imagens...");
            loadedImages = [];
            for (const file of e.target.files) {
                const img = new Image();
                img.src = URL.createObjectURL(file);
                await new Promise(r => img.onload = r);
                loadedImages.push(img);
            }
            updateLog(`${loadedImages.length} imagens prontas.`);
            updateStats();
        };

        document.getElementById('audioInput').onchange = async (e) => {
            updateLog("Processando áudio...");
            const ctx = new AudioContext();
            audioBuffer = await ctx.decodeAudioData(await e.target.files[0].arrayBuffer());
            updateLog(`Áudio: ${audioBuffer.duration.toFixed(1)}s`);
            updateStats();
        };

        document.getElementById('jsonInput').onchange = async (e) => {
            const text = await e.target.files[0].text();
            config = JSON.parse(text);
            updateLog("Configuração JSON carregada.");
        };

        function updateStats() {
            if (!audioBuffer) return;
            const fps = 30;
            const totalFrames = Math.floor(audioBuffer.duration * fps);
            document.getElementById('stat-frames').innerText = totalFrames;
            document.getElementById('stat-time').innerText = audioBuffer.duration.toFixed(1) + "s";
        }

        // --- TEST 1: RAW PERFORMANCE (O que o usuário diz que leva 5s) ---
        document.getElementById('btnCore').onclick = async () => {
            if (loadedImages.length === 0 || !audioBuffer) return alert("Faltam arquivos!");
            updateLog("INICIANDO TESTE 1 (Apenas DrawImage)...", "#38bdf8");

            const start = performance.now();
            const fps = 30;
            const duration = audioBuffer.duration;
            const totalFrames = Math.floor(duration * fps);

            const target = new Mp4Muxer.ArrayBufferTarget();
            const muxer = new Mp4Muxer.Muxer({
                target,
                video: { codec: 'avc', width: canvas.width, height: canvas.height, frameRate: fps },
                fastStart: 'in-memory'
            });

            const videoEncoder = new VideoEncoder({
                output: (chunk, metadata) => muxer.addVideoChunk(chunk, metadata),
                error: (e) => updateLog("Encoder Error: " + e.message, "red")
            });

            // Usando a config exata do test-muxer de 5s
            videoEncoder.configure({ codec: 'avc1.4d002a', width: canvas.width, height: canvas.height, bitrate: 50_000_000 });

            for (let i = 0; i < totalFrames; i++) {
                const imgIdx = Math.floor((i / totalFrames) * loadedImages.length);
                const img = loadedImages[imgIdx];

                // Simples draw (Otimizado)
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

                const bitmap = await createImageBitmap(canvas);
                const frame = new VideoFrame(bitmap, { timestamp: (i * 1_000_000) / fps, duration: 1_000_000 / fps });
                videoEncoder.encode(frame, { keyFrame: i % 60 === 0 });
                frame.close();
                bitmap.close();

                if (i % 50 === 0) updateLog(`Progresso: ${Math.round((i / totalFrames) * 100)}%`);
            }

            await videoEncoder.flush();
            videoEncoder.close();
            muxer.finalize();

            const end = performance.now();
            updateLog(`TESTE 1 CONCLUÍDO EM ${((end - start) / 1000).toFixed(2)}s`, "yellow");

            const blob = new Blob([target.buffer], { type: 'video/mp4' });
            downloadBlob(blob, "teste-v7-core.mp4");
        };

        // --- TEST 2: REAL ENGINE LOGIC (Simulando o Gerador) ---
        // Aqui vamos tentar carregar as animações reais se possível, ou simular carga pesada
        document.getElementById('btnReal').onclick = async () => {
            if (loadedImages.length === 0 || !audioBuffer) return alert("Faltam arquivos!");
            updateLog("INICIANDO TESTE 2 (Simulação do Gerador Real)...", "#10b981");

            const start = performance.now();
            const fps = 30;
            const duration = audioBuffer.duration;
            const totalFrames = Math.floor(duration * fps);

            const target = new Mp4Muxer.ArrayBufferTarget();
            const muxer = new Mp4Muxer.Muxer({
                target,
                video: { codec: 'avc', width: canvas.width, height: canvas.height, frameRate: fps },
                fastStart: 'in-memory'
            });

            const videoEncoder = new VideoEncoder({
                output: (chunk, metadata) => muxer.addVideoChunk(chunk, metadata),
                error: (e) => updateLog("Encoder Error: " + e.message, "red")
            });

            // v1.328: Configuração que está "travando" ou "lentificada"
            // Mudando para High Profile para testar se é isso
            videoEncoder.configure({
                codec: 'avc1.64002a',
                width: canvas.width,
                height: canvas.height,
                bitrate: 50_000_000,
                hardwareAcceleration: 'prefer-hardware'
            });

            for (let i = 0; i < totalFrames; i++) {
                // SIMULAÇÃO DE CARGA PESADA (Transitions, Multi-layer, Shadows)
                const time = i / fps;
                renderHeavyFrame(time);

                const bitmap = await createImageBitmap(canvas);
                const frame = new VideoFrame(bitmap, { timestamp: (i * 1_000_000) / fps, duration: 1_000_000 / fps });

                videoEncoder.encode(frame, { keyFrame: i % 60 === 0 });
                frame.close();
                bitmap.close();

                if (i % 50 === 0) {
                    updateLog(`Real Engine: ${Math.round((i / totalFrames) * 100)}%`);
                    await new Promise(r => setTimeout(r, 0)); // Yield como o oficial
                }
            }

            updateLog("Aguardando Flush do Encoder (Aqui é onde trava/lentifica)...");
            const flushStart = performance.now();
            await videoEncoder.flush();
            updateLog(`Flush concluído em ${((performance.now() - flushStart) / 1000).toFixed(2)}s`);

            videoEncoder.close();
            muxer.finalize();

            const end = performance.now();
            updateLog(`TESTE 2 CONCLUÍDO EM ${((end - start) / 1000).toFixed(2)}s`, "yellow");

            const blob = new Blob([target.buffer], { type: 'video/mp4' });
            downloadBlob(blob, "teste-v7-real.mp4");
        };

        function renderHeavyFrame(time) {
            // Desenha imagem de fundo
            const imgIdx = Math.floor((time / audioBuffer.duration) * loadedImages.length) % loadedImages.length;
            ctx.drawImage(loadedImages[imgIdx], 0, 0, canvas.width, canvas.height);

            // Simular camadas extras
            for (let layer = 0; layer < 10; layer++) {
                ctx.fillStyle = `rgba(0,0,0,0.1)`;
                ctx.fillRect(layer * 10, layer * 10, 100, 100);
                ctx.font = "bold 50px Arial";
                ctx.strokeStyle = "white";
                ctx.lineWidth = 5;
                ctx.strokeText("STRESS TEST", 200, 200 + layer * 50);
            }

            // Simular blur ou sombra (caro)
            ctx.shadowColor = "black";
            ctx.shadowBlur = 20;
            ctx.fillStyle = "white";
            ctx.fillText("TIME: " + time.toFixed(2), 100, 100);
            ctx.shadowBlur = 0;
        }

        function downloadBlob(blob, filename) {
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = filename;
            a.click();
        }

        function combineChannels(audioBuffer, offset, length) {
            const channels = audioBuffer.numberOfChannels;
            const combined = new Float32Array(length * channels);
            for (let i = 0; i < length; i++) {
                for (let c = 0; c < channels; c++) {
                    combined[i * channels + c] = audioBuffer.getChannelData(c)[offset + i];
                }
            }
            return combined;
        }

    </script>
</body>

</html>
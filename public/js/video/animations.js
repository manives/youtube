/**
 * Funções de Animação para Templates de Vídeo
 * Compositor.top - Sistema de Templates v4.0
 */

// ============================================================================
// LIQUID BLOBS - Blobs líquidos animados com gradientes
// ============================================================================
function drawLiquidBlobs(ctx, width, height, params, volume, beat, time) {
    const config = {
        color1: params.color1 || '#667eea',
        color2: params.color2 || '#764ba2',
        speed: params.speed || 1,
        blobCount: params.blobCount || 5
    };

    // Fundo com gradiente
    const bgGradient = ctx.createLinearGradient(0, 0, width, height);
    bgGradient.addColorStop(0, config.color1);
    bgGradient.addColorStop(1, config.color2);
    ctx.fillStyle = bgGradient;
    ctx.fillRect(0, 0, width, height);

    // Desenhar blobs
    ctx.globalCompositeOperation = 'lighter';

    for (let i = 0; i < config.blobCount; i++) {
        const offset = (i / config.blobCount) * Math.PI * 2;
        const speedMult = config.speed * (0.5 + (i % 3) * 0.3);

        // Posição do blob
        const x = width * 0.5 + Math.cos(time * speedMult + offset) * width * 0.3;
        const y = height * 0.5 + Math.sin(time * speedMult * 0.7 + offset) * height * 0.3;

        // Tamanho reage ao volume
        const baseSize = Math.min(width, height) * 0.15;
        const size = baseSize * (1 + (volume || 0) * 0.3);

        // Gradiente radial para o blob
        const gradient = ctx.createRadialGradient(x, y, 0, x, y, size);
        gradient.addColorStop(0, config.color1 + 'cc');
        gradient.addColorStop(0.5, config.color2 + '88');
        gradient.addColorStop(1, config.color1 + '00');

        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(x, y, size, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.globalCompositeOperation = 'source-over';
}

// ============================================================================
// COSMIC VOYAGE - Campo estelar em movimento (Versão Determinística v5.14)
// ============================================================================
function drawCosmicVoyage(ctx, width, height, params, volume, beat, time) {
    const config = {
        starColor: params.starColor || '#ffffff',
        speed: params.speed || 1.5,
        density: params.density || 150
    };

    // Fundo escuro
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, width, height);

    // Inicializar estrelas se necessário (Estado imutável por frame)
    if (!window._cosmicStars || window._cosmicStars.length !== config.density) {
        window._cosmicStars = [];
        for (let i = 0; i < config.density; i++) {
            window._cosmicStars.push({
                x: Math.random() * width,
                y: Math.random() * height,
                zStart: Math.random() * width,
                size: Math.random() * 2 + 0.5
            });
        }
    }

    const stars = window._cosmicStars;
    const centerX = width / 2;
    const centerY = height / 2;

    // v5.14: Definir movimento baseado no tempo absoluto para garantir fluidez no export
    const totalSpeed = config.speed * 300; // Pixels por segundo (base)
    // v8.02: Movimento Linear Constante (Independente do Volume para evitar Jitter no Export)
    const totalTravel = time * totalSpeed;

    ctx.fillStyle = config.starColor;

    stars.forEach(star => {
        // Calcular Z atual baseado no descolamento total (Looping usando modulo)
        // star.zStart é o ponto inicial. Subtraímos o totalTravel e usamos modulo para voltar ao fundo.
        let currentZ = (star.zStart - totalTravel) % width;
        if (currentZ < 0) currentZ += width;

        // Projeção 3D para 2D
        const k = 128 / (currentZ + 1); // +1 para evitar divisão por zero
        const px = (star.x - centerX) * k + centerX;
        const py = (star.y - centerY) * k + centerY;
        const size = star.size * k;

        // Desenhar estrela
        if (px >= 0 && px <= width && py >= 0 && py <= height) {
            const opacity = Math.min(1, (width - currentZ) / width);
            ctx.globalAlpha = opacity;
            ctx.fillRect(px, py, size, size);
        }
    });

    ctx.globalAlpha = 1;
}

// ============================================================================
// OVERLAPPING WAVES - Ondas senoidais sobrepostas
// ============================================================================
function drawOverlappingWaves(ctx, width, height, params, volume, beat, time) {
    const config = {
        color1: params.color1 || '#00d2ff',
        color2: params.color2 || '#3a7bd5',
        color3: params.color3 || '#00d2ff',
        amplitude: params.amplitude || 50,
        frequency: params.frequency || 1
    };

    // Fundo com gradiente
    const bgGradient = ctx.createLinearGradient(0, 0, 0, height);
    bgGradient.addColorStop(0, '#1a1a2e');
    bgGradient.addColorStop(1, '#16213e');
    ctx.fillStyle = bgGradient;
    ctx.fillRect(0, 0, width, height);

    const waves = [
        { color: config.color1, offset: 0, speed: 1, alpha: 0.3 },
        { color: config.color2, offset: Math.PI / 2, speed: 0.8, alpha: 0.4 },
        { color: config.color3, offset: Math.PI, speed: 1.2, alpha: 0.3 }
    ];

    const volumeFactor = 1 + (volume || 0) * 0.5;

    waves.forEach(wave => {
        ctx.beginPath();
        ctx.moveTo(0, height);

        for (let x = 0; x <= width; x += 5) {
            const progress = x / width;
            const waveY = height * 0.5 +
                Math.sin(progress * Math.PI * 4 * config.frequency + time * wave.speed + wave.offset) *
                config.amplitude * volumeFactor;

            if (x === 0) {
                ctx.moveTo(x, waveY);
            } else {
                ctx.lineTo(x, waveY);
            }
        }

        ctx.lineTo(width, height);
        ctx.lineTo(0, height);
        ctx.closePath();

        ctx.fillStyle = wave.color + Math.floor(wave.alpha * 255).toString(16).padStart(2, '0');
        ctx.fill();
    });
}

// ============================================================================
// EQUALIZER BARS - Barras de equalizador reagindo ao áudio (v5.14)
// ============================================================================
function drawEqualizerBars(ctx, width, height, params, frequencyData, time = 0) {
    const config = {
        barColor: params.barColor || '#10b981',
        backgroundColor: params.backgroundColor || '#1f2937',
        barCount: params.barCount || 64,
        smoothing: params.smoothing || 0.7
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
        const dataIndex = Math.floor((i / config.barCount) * dataArray.length);
        const value = dataArray[dataIndex] || 0;
        const normalizedValue = value > 1.0 ? (value / 255) : value;
        const barHeight = Math.max(2, normalizedValue * height * 0.9);
        const x = i * barWidth;
        const y = height - barHeight;

        const gradient = ctx.createLinearGradient(x, y, x, height);
        gradient.addColorStop(0, config.barColor);
        gradient.addColorStop(1, config.barColor + '88');

        ctx.fillStyle = gradient;
        ctx.fillRect(x + barSpacing / 2, y, actualBarWidth, barHeight);
    }
}

// ============================================================================
// Exportar funções para uso global
// ============================================================================
if (typeof window !== 'undefined') {
    window.drawLiquidBlobs = drawLiquidBlobs;
    window.drawCosmicVoyage = drawCosmicVoyage;
    window.drawOverlappingWaves = drawOverlappingWaves;
    window.drawEqualizerBars = drawEqualizerBars;
}

// ============================================================================
// LEGACY ANIMATIONS (Restored for Compatibility)
// ============================================================================

export function drawSolidColor(ctx, width, height, params) {
    ctx.fillStyle = params.color || '#0b1220';
    ctx.fillRect(0, 0, width, height);
}

export function drawLiquidBlobs(ctx, width, height, params, volume, beat, time) {
    const config = {
        color1: params.color1 || '#667eea',
        color2: params.color2 || '#764ba2',
        speed: params.speed || 1,
        blobCount: params.blobCount || 5
    };
    const bgGradient = ctx.createLinearGradient(0, 0, width, height);
    bgGradient.addColorStop(0, config.color1);
    bgGradient.addColorStop(1, config.color2);
    ctx.fillStyle = bgGradient;
    ctx.fillRect(0, 0, width, height);
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < config.blobCount; i++) {
        const offset = (i / config.blobCount) * Math.PI * 2;
        const speedMult = config.speed * (0.5 + (i % 3) * 0.3);
        const x = width * 0.5 + Math.cos(time * speedMult + offset) * width * 0.3;
        const y = height * 0.5 + Math.sin(time * speedMult * 0.7 + offset) * height * 0.3;
        const baseSize = Math.min(width, height) * 0.15;
        const size = baseSize * (1 + (volume || 0) * 0.3);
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

export function drawCosmicVoyage(ctx, width, height, params, volume, beat, time) {
    const config = { starColor: params.starColor || '#ffffff', speed: params.speed || 1.5, density: params.density || 150 };
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, width, height);
    // Define centerX and centerY for this function's scope
    const centerX = width / 2;
    const centerY = height / 2;
    if (!window._cosmicStars || window._cosmicStars.length !== config.density) {
        window._cosmicStars = Array.from({ length: config.density }, () => ({
            x: Math.random() * width, y: Math.random() * height,
            zStart: Math.random() * width, size: Math.random() * 2 + 0.5
        }));
    }
    const totalSpeed = config.speed * 300;
    const totalTravel = time * totalSpeed;
    ctx.fillStyle = config.starColor;
    window._cosmicStars.forEach(star => {
        let currentZ = (star.zStart - totalTravel) % width;
        if (currentZ < 0) currentZ += width;
        const k = 128 / (currentZ + 1);
        const px = (star.x - centerX) * k + centerX;
        const py = (star.y - centerY) * k + centerY;
        const size = star.size * k;
        if (px >= 0 && px <= width && py >= 0 && py <= height) {
            ctx.globalAlpha = Math.min(1, (width - currentZ) / width);
            ctx.fillRect(px, py, size, size);
        }
    });
    ctx.globalAlpha = 1;
}

export function drawOverlappingWaves(ctx, width, height, params, volume, beat, time) {
    const config = { color1: params.color1 || '#00d2ff', color2: params.color2 || '#3a7bd5', color3: params.color3 || '#00d2ff', amplitude: params.amplitude || 50, frequency: params.frequency || 1 };
    const bgGradient = ctx.createLinearGradient(0, 0, 0, height);
    bgGradient.addColorStop(0, '#1a1a2e');
    bgGradient.addColorStop(1, '#16213e');
    ctx.fillStyle = bgGradient;
    ctx.fillRect(0, 0, width, height);
    const waves = [{ color: config.color1, offset: 0, speed: 1, alpha: 0.3 }, { color: config.color2, offset: Math.PI / 2, speed: 0.8, alpha: 0.4 }, { color: config.color3, offset: Math.PI, speed: 1.2, alpha: 0.3 }];
    const volumeFactor = 1 + (volume || 0) * 0.5;
    waves.forEach(wave => {
        ctx.beginPath();
        for (let x = 0; x <= width; x += 5) {
            const progress = x / width;
            const waveY = height * 0.5 + Math.sin(progress * Math.PI * 4 * config.frequency + time * wave.speed + wave.offset) * config.amplitude * volumeFactor;
            if (x === 0) ctx.moveTo(x, waveY); else ctx.lineTo(x, waveY);
        }
        ctx.lineTo(width, height); ctx.lineTo(0, height); ctx.closePath();
        ctx.fillStyle = wave.color + Math.floor(wave.alpha * 255).toString(16).padStart(2, '0');
        ctx.fill();
    });
}

export function drawEqualizerBars(ctx, width, height, params, frequencyData, time = 0) {
    const config = { barColor: params.barColor || '#10b981', backgroundColor: params.backgroundColor || '#1f2937', barCount: params.barCount || 64, smoothing: params.smoothing || 0.7, heightScale: params.heightScale || 1.0 };
    ctx.fillStyle = config.backgroundColor;
    ctx.fillRect(0, 0, width, height);
    let dataArray = frequencyData;
    if (!dataArray || dataArray.length === 0) {
        dataArray = new Array(config.barCount).fill(0).map((_, i) => Math.abs(Math.sin(time * 2 + i * 0.2)) * 100);
    }
    const barWidth = width / config.barCount;
    const barSpacing = barWidth * 0.1;
    const actualBarWidth = barWidth - barSpacing;
    for (let i = 0; i < config.barCount; i++) {
        const frequencyLimit = 0.65;
        const dataIndex = Math.floor((i / config.barCount) * (dataArray.length * frequencyLimit));
        const value = dataArray[dataIndex] || 0;
        const normalizedValue = value > 1.0 ? (value / 255) : value;
        const barHeight = Math.max(2, normalizedValue * height * config.heightScale);
        const x = i * barWidth; const y = height - barHeight;
        const gradient = ctx.createLinearGradient(x, y, x, height);
        gradient.addColorStop(0, config.barColor); gradient.addColorStop(1, config.barColor + '88');
        ctx.fillStyle = gradient; ctx.fillRect(x + barSpacing / 2, y, actualBarWidth, barHeight);
    }
}

// ============================================================================
// ADVANCED GRADIENT ANIMATIONS (v8.0)
// ============================================================================

// Helper to create a gradient from stops
function createGradientFromStops(ctx, gradient, stops) {
    if (!stops || stops.length === 0) {
        gradient.addColorStop(0, '#5046E6');
        gradient.addColorStop(1, '#7C3AED');
        return gradient;
    }
    stops.forEach(s => {
        gradient.addColorStop(Math.max(0, Math.min(1, s.pos)), s.color);
    });
    return gradient;
}

// 1. STATIC GRADIENT
export function drawStaticGradient(ctx, width, height, params) {
    const type = params.gradientType || 'linear';
    const stops = params.stops || [];

    // params.centerX and centerY are percentages (0-100)
    const cxPct = params.centerX !== undefined ? params.centerX : 50;
    const cyPct = params.centerY !== undefined ? params.centerY : 50;

    const centerX = width * (cxPct / 100);
    const centerY = height * (cyPct / 100);

    // --- All other gradient types ---
    let gradient;

    if (type === 'radial') {
        const radius = Math.max(width, height) / 2;
        gradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, radius);
    } else if (type === 'angular') {
        // Conic Gradient
        if (ctx.createConicGradient) {
            gradient = ctx.createConicGradient(0, centerX, centerY);
        } else {
            gradient = ctx.createLinearGradient(0, 0, 0, height);
        }
    } else {
        // Default Linear with Angle Support
        const angleDeg = params.angle || 0;
        // Align with UI: 0deg is Right (90deg CSS), 90deg is Down (180deg CSS)
        // Removing the -90 offset so 0deg is horizontal Left-to-Right
        const angleRad = angleDeg * (Math.PI / 180);
        const halfW = width / 2;
        const halfH = height / 2;
        // Use a slightly smaller multiplier so the gradient is tighter and more visible
        const maxRadius = Math.sqrt(halfW * halfW + halfH * halfH) * 0.8;
        const x0 = centerX - Math.cos(angleRad) * maxRadius;
        const y0 = centerY - Math.sin(angleRad) * maxRadius;
        const x1 = centerX + Math.cos(angleRad) * maxRadius;
        const y1 = centerY + Math.sin(angleRad) * maxRadius;
        gradient = ctx.createLinearGradient(x0, y0, x1, y1);
    }

    createGradientFromStops(ctx, gradient, stops);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
}

// 2. LINEAR SCROLL (Fluxo Linear)
export function drawLinearScroll(ctx, width, height, params, volume, beat, time) {
    const speed = (params.speed || 1.0) * 0.5;
    const offset = (time * speed) % 1;

    ctx.save();
    const gradient = ctx.createLinearGradient(0, -height * offset, 0, height * (2 - offset));

    // Multi-pass stops to create seamless loop
    const doubledStops = [...params.stops, ...params.stops.map(s => ({ ...s, pos: s.pos + 1 }))];
    doubledStops.forEach(s => {
        const p = s.pos / 2; // scale to fit 2x height
        if (p >= 0 && p <= 1) gradient.addColorStop(p, s.color);
    });

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
}

// 3. RADIAL PULSE (Pulso Radial)
export function drawRadialPulse(ctx, width, height, params, volume, beat, time) {
    const intensity = params.intensity || 1.0;
    const pulse = 1 + Math.sin(time * (params.speed || 1.0) * 2) * 0.2 * intensity;
    const centerX = width / 2;
    const centerY = height / 2;
    const radius = Math.max(width, height) * 0.8 * pulse;

    const gradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, radius);
    createGradientFromStops(ctx, gradient, params.stops);

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
}

// 4. MESH GRADIENT (Mesh Moderno)
export function drawMeshGradient(ctx, width, height, params, volume, beat, time) {
    const speed = params.speed || 1.0;
    const stops = params.stops || [];
    if (stops.length < 2) return drawStaticGradient(ctx, width, height, params);

    ctx.fillStyle = stops[0].color;
    ctx.fillRect(0, 0, width, height);

    ctx.globalCompositeOperation = 'screen';
    stops.slice(1).forEach((stop, i) => {
        const angle = time * speed * (0.3 + i * 0.1) + (i * Math.PI * 0.5);
        const x = width / 2 + Math.cos(angle) * width * 0.4;
        const y = height / 2 + Math.sin(angle * 0.8) * height * 0.4;
        const radius = Math.max(width, height) * (0.6 + (volume || 0) * 0.2);

        const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
        g.addColorStop(0, stop.color + 'aa');
        g.addColorStop(1, stop.color + '00');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, width, height);
    });
    ctx.globalCompositeOperation = 'source-over';
}

// 5. PLASMA WAVES (Ondas de Plasma)
export function drawPlasmaWaves(ctx, width, height, params, volume, beat, time) {
    const speed = params.speed || 1.0;
    const intensity = params.intensity || 1.0;
    const stops = params.stops || [];

    // Draw base background using first stop
    ctx.fillStyle = stops[0]?.color || '#000';
    ctx.fillRect(0, 0, width, height);

    ctx.globalCompositeOperation = 'overlay';
    for (let i = 0; i < 3; i++) {
        const t = time * speed * 0.5 + i;
        ctx.beginPath();
        for (let x = 0; x <= width; x += 20) {
            const y = height * (0.3 + i * 0.2) +
                Math.sin(x * 0.002 + t) * 100 * intensity +
                Math.cos(x * 0.001 - t * 0.5) * 50;
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.lineTo(width, height);
        ctx.lineTo(0, height);
        ctx.closePath();

        const color = stops[i % stops.length]?.color || '#fff';
        ctx.fillStyle = color + '44';
        ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
}

// 6. PARTICLES FLOW (Partículas)
export function drawParticlesFlow(ctx, width, height, params, volume, beat, time) {
    const stops = params.stops || [];
    const speed = params.speed || 1.0;

    // Draw background
    drawStaticGradient(ctx, width, height, params);

    if (!window._bgParticles || window._bgParticles.length !== 50) {
        window._bgParticles = Array.from({ length: 50 }, () => ({
            x: Math.random() * width,
            y: Math.random() * height,
            size: Math.random() * 4 + 1,
            vx: (Math.random() - 0.5) * 2,
            vy: (Math.random() - 0.5) * 2,
            color: stops[Math.floor(Math.random() * stops.length)]?.color || '#fff'
        }));
    }

    ctx.globalAlpha = 0.6;
    window._bgParticles.forEach(p => {
        p.x = (p.x + p.vx * speed + width) % width;
        p.y = (p.y + p.vy * speed + height) % height;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1 + (volume || 0)), 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();
    });
    ctx.globalAlpha = 1.0;
}

// 7. GEOMETRIC ZOOM (Zoom Geométrico)
export function drawGeometricZoom(ctx, width, height, params, volume, beat, time) {
    const speed = params.speed || 1.0;
    const stops = params.stops || [];

    ctx.fillStyle = stops[0]?.color || '#000';
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.translate(width / 2, height / 2);

    for (let i = 10; i > 0; i--) {
        const scale = ((time * speed * 0.2 + i / 10) % 1) * 2;
        const alpha = 1 - (scale / 2);
        const color = stops[i % stops.length]?.color || '#fff';

        ctx.strokeStyle = color;
        ctx.globalAlpha = alpha;
        ctx.lineWidth = 2;

        const size = Math.max(width, height) * scale;
        ctx.rotate(time * 0.1);
        ctx.strokeRect(-size / 2, -size / 2, size, size);
    }
    ctx.restore();
    ctx.globalAlpha = 1.0;
}

// 8. NEON LINES (Linhas Neon)
export function drawNeonLines(ctx, width, height, params, volume, beat, time) {
    drawStaticGradient(ctx, width, height, params);

    const stops = params.stops || [];
    const speed = params.speed || 1.0;

    ctx.lineWidth = 2;
    ctx.shadowBlur = 15;

    for (let i = 0; i < 10; i++) {
        const color = stops[i % stops.length]?.color || '#fff';
        ctx.strokeStyle = color;
        ctx.shadowColor = color;

        const y = (time * speed * 100 + i * (height / 10)) % height;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
    }

    ctx.shadowBlur = 0;
}

// 9. BOKEH BLUR (Bokeh Suave)
export function drawBokehBlur(ctx, width, height, params, volume, beat, time) {
    drawStaticGradient(ctx, width, height, params);

    const stops = params.stops || [];
    const speed = params.speed || 1.0;

    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < 15; i++) {
        const t = time * speed * 0.2 + i;
        const x = (Math.sin(t * 0.7) * 0.5 + 0.5) * width;
        const y = (Math.cos(t * 0.3) * 0.5 + 0.5) * height;
        const size = 50 + Math.sin(t) * 20 + (volume || 0) * 50;

        const g = ctx.createRadialGradient(x, y, 0, x, y, size);
        const color = stops[i % stops.length]?.color || '#fff';
        g.addColorStop(0, color + '66');
        g.addColorStop(1, color + '00');

        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, size, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
}

// 10. AURORA BOREALIS (Aurora Boreal)
export function drawAuroraBorealis(ctx, width, height, params, volume, beat, time) {
    // Dark base
    const bg = ctx.createLinearGradient(0, 0, 0, height);
    bg.addColorStop(0, '#020617');
    bg.addColorStop(1, '#0f172a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    const stops = params.stops || [];
    const speed = params.speed || 1.0;

    ctx.globalCompositeOperation = 'screen';
    ctx.filter = 'blur(40px)';

    for (let i = 0; i < Math.min(stops.length, 4); i++) {
        const t = time * speed * 0.3 + i * 2;
        const color = stops[i]?.color || '#22c55e';

        ctx.beginPath();
        ctx.moveTo(0, height);
        for (let x = 0; x <= width; x += 50) {
            const y = height * 0.4 + Math.sin(x * 0.001 + t) * 200 + Math.cos(x * 0.002 - t) * 100;
            ctx.lineTo(x, y);
        }
        ctx.lineTo(width, height);
        ctx.closePath();

        const g = ctx.createLinearGradient(0, height * 0.2, 0, height);
        g.addColorStop(0, color + '00');
        g.addColorStop(0.5, color + '44');
        g.addColorStop(1, color + '00');
        ctx.fillStyle = g;
        ctx.fill();
    }

    ctx.filter = 'none';
    ctx.globalCompositeOperation = 'source-over';
}

// Expose all to window for generator.js
window.drawSolidColor = drawSolidColor;
window.drawLiquidBlobs = drawLiquidBlobs;
window.drawCosmicVoyage = drawCosmicVoyage;
window.drawOverlappingWaves = drawOverlappingWaves;
window.drawEqualizerBars = drawEqualizerBars;
window.drawStaticGradient = drawStaticGradient;
window.drawLinearScroll = drawLinearScroll;
window.drawRadialPulse = drawRadialPulse;
window.drawMeshGradient = drawMeshGradient;
window.drawPlasmaWaves = drawPlasmaWaves;
window.drawParticlesFlow = drawParticlesFlow;
window.drawGeometricZoom = drawGeometricZoom;
window.drawNeonLines = drawNeonLines;
window.drawBokehBlur = drawBokehBlur;
window.drawAuroraBorealis = drawAuroraBorealis;

/**
 * TopMídia VideoCanvasEngine
 * Motor gráfico para renderização de quadros animados (15s e 40s) para o TopMídia Video Studio.
 * 
 * Recursos e Animações:
 * 1. Fundo com movimento contínuo da Vitrola/Vitrine Musical (pan X e Y + respiração de escala) com velocidade ajustável (bgSpeed).
 * 2. Bordas dos compositores animadas: rotação contínua 360º das cerdas e pinceladas + pulsação reativa à batida (Kick/Bass) via Web Audio API.
 * 3. Logomarca oficial com animação periódica idêntica à de toda a plataforma (FullAnimatedLogo, 2.4s, independente da música).
 * 4. Sistema de temas cromáticos (Paleta variada + extração inteligente da cor da capa).
 * 5. Barra de progresso elegante e minimalista (sem números de tempo) com bolinha na cor do tema, horizontal ou vertical, arrastável.
 * 6. Letra do refrão sincronizada (por letra, por frase ou bloco inteiro), com posicionamento livre.
 * 7. Título estilizado em Sunset Brush com pinceladas vibrantes.
 * 8. Suporte aos 4 formatos oficiais (1:1, 4:5, 9:16, 16:9).
 */

import {
    ensureFontLoaded,
    loadImage,
    FORMAT_CONFIGS,
    normalizeFormat,
    calculateComposerCoordinates,
} from './CanvasEngine';

export { ensureFontLoaded, loadImage, FORMAT_CONFIGS, normalizeFormat, calculateComposerCoordinates };
export {
    calculateTemplateLayout,
    TEMPLATES_CONFIG,
    TEMPLATE_IDS,
    validateLayout,
    computeMagneticGuides,
    TEMPLATE_ENGINE_VERSION,
} from './TemplateLayoutEngine.js';

/**
 * Coordenadas relativas dos 4 pontinhos do ".top" no SVG oficial (viewBox 1001x160)
 */
const LOGO_DOTS_DEF = [
    { xRatio: 745.346 / 1001, yRatio: 86.7405 / 160, rRatio: 26.03 / 1001, delay: 0.9, baseColor: '#f43f5e', hasCore: true },
    { xRatio: 774.727 / 1001, yRatio: 132.758 / 160, rRatio: 16.03 / 1001, delay: 0.6, baseColor: '#a855f7', hasCore: true },
    { xRatio: 818.572 / 1001, yRatio: 148.805 / 160, rRatio: 10.65 / 1001, delay: 0.3, baseColor: '#f43f5e', hasCore: false },
    { xRatio: 857.256 / 1001, yRatio: 140.973 / 160, rRatio: 7.82 / 1001, delay: 0.0, baseColor: '#9333ea', hasCore: false },
];

/**
 * Paleta de temas visuais disponíveis
 */
export const THEME_PRESETS = [
    {
        id: 'purple',
        name: 'Púrpura Neon',
        primary: '#a855f7',
        glow: '#c084fc',
        accent: '#ec4899',
        dark: '#581c87',
        brush: 'rgba(126, 34, 206, 0.74)',
        bgTint: 'rgba(168, 85, 247, 0.25)',
    },
    {
        id: 'amber',
        name: 'Fogo & Ouro',
        primary: '#f59e0b',
        glow: '#fbbf24',
        accent: '#ef4444',
        dark: '#78350f',
        brush: 'rgba(180, 83, 9, 0.74)',
        bgTint: 'rgba(245, 158, 11, 0.25)',
    },
    {
        id: 'cyan',
        name: 'Ciano Elétrico',
        primary: '#06b6d4',
        glow: '#38bdf8',
        accent: '#3b82f6',
        dark: '#164e63',
        brush: 'rgba(14, 116, 144, 0.74)',
        bgTint: 'rgba(6, 182, 212, 0.25)',
    },
    {
        id: 'emerald',
        name: 'Verde Esmeralda',
        primary: '#10b981',
        glow: '#34d399',
        accent: '#059669',
        dark: '#064e3b',
        brush: 'rgba(4, 120, 87, 0.74)',
        bgTint: 'rgba(16, 185, 129, 0.25)',
    },
    {
        id: 'rose',
        name: 'Rosa Choque',
        primary: '#ec4899',
        glow: '#f472b6',
        accent: '#a855f7',
        dark: '#831843',
        brush: 'rgba(190, 24, 93, 0.74)',
        bgTint: 'rgba(236, 72, 153, 0.25)',
    },
    {
        id: 'crimson',
        name: 'Vermelho Rubro',
        primary: '#ef4444',
        glow: '#f87171',
        accent: '#f97316',
        dark: '#7f1d1d',
        brush: 'rgba(185, 28, 28, 0.74)',
        bgTint: 'rgba(239, 68, 68, 0.25)',
    },
    {
        id: 'sunset',
        name: 'Sunset Laranja',
        primary: '#f97316',
        glow: '#fb923c',
        accent: '#f43f5e',
        dark: '#7c2d12',
        brush: 'rgba(194, 65, 12, 0.74)',
        bgTint: 'rgba(249, 115, 22, 0.25)',
    },
    {
        id: 'blue',
        name: 'Azul Royal',
        primary: '#3b82f6',
        glow: '#60a5fa',
        accent: '#8b5cf6',
        dark: '#1e3a8a',
        brush: 'rgba(29, 78, 216, 0.74)',
        bgTint: 'rgba(59, 130, 246, 0.25)',
    },
];

/**
 * Converte cor HEX para objeto Theme completo
 */
export const hexToTheme = (hex, name = 'Personalizado', id = null) => {
    if (!hex) return THEME_PRESETS[0];
    const cleanHex = hex.replace('#', '').toLowerCase();
    const r = parseInt(cleanHex.substring(0, 2), 16) || 168;
    const g = parseInt(cleanHex.substring(2, 4), 16) || 85;
    const b = parseInt(cleanHex.substring(4, 6), 16) || 247;

    const themeId = id || `custom_${cleanHex}`;

    return {
        id: themeId,
        name: name !== 'Personalizado' ? name : `Cor #${cleanHex.toUpperCase()}`,
        primary: `#${cleanHex}`,
        glow: `rgb(${Math.min(255, r + 40)}, ${Math.min(255, g + 40)}, ${Math.min(255, b + 40)})`,
        accent: `rgb(${Math.min(255, r + 60)}, ${Math.max(0, g - 20)}, ${Math.min(255, b + 40)})`,
        dark: `rgb(${Math.max(0, r - 60)}, ${Math.max(0, g - 60)}, ${Math.max(0, b - 60)})`,
        brush: `rgba(${r}, ${g}, ${b}, 0.74)`,
        bgTint: `rgba(${r}, ${g}, ${b}, 0.25)`,
        isCustom: true,
    };
};

/**
 * Obtém todos os temas personalizados salvos (localStorage + dados da música)
 */
export const getCustomThemes = (music = null) => {
    const customMap = new Map();

    // 1. Carrega do localStorage (persistência global no navegador do usuário)
    if (typeof window !== 'undefined') {
        try {
            const raw = localStorage.getItem('topmidia_custom_themes');
            if (raw) {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) {
                    parsed.forEach(item => {
                        const hex = typeof item === 'string' ? item : item?.primary;
                        if (hex && /^#[0-9a-fA-F]{6}$/i.test(hex)) {
                            const clean = hex.toLowerCase();
                            if (!THEME_PRESETS.some(p => p.primary.toLowerCase() === clean)) {
                                customMap.set(clean, typeof item === 'object' && item.name ? { ...item, isCustom: true } : hexToTheme(clean));
                            }
                        }
                    });
                }
            }
        } catch (_) {}
    }

    // 2. Mescla com os temas salvos na música (banco de dados)
    const dbThemes = [
        ...(music?.topmidia_settings?.custom_themes || []),
        ...(music?.topmidia_video_settings?.custom_themes || []),
    ];
    dbThemes.forEach(item => {
        const hex = typeof item === 'string' ? item : item?.primary;
        if (hex && /^#[0-9a-fA-F]{6}$/i.test(hex)) {
            const clean = hex.toLowerCase();
            if (!THEME_PRESETS.some(p => p.primary.toLowerCase() === clean) && !customMap.has(clean)) {
                customMap.set(clean, typeof item === 'object' && item.name ? { ...item, isCustom: true } : hexToTheme(clean));
            }
        }
    });

    return Array.from(customMap.values());
};

/**
 * Salva permanentemente uma nova cor personalizada como tema rápido
 */
export const saveCustomTheme = (hex, music = null) => {
    if (!hex || !/^#[0-9a-fA-F]{6}$/i.test(hex)) return null;
    const cleanHex = hex.toLowerCase();

    // Se a cor já corresponder a um preset padrão, retorna o preset
    const matchingPreset = THEME_PRESETS.find(p => p.primary.toLowerCase() === cleanHex);
    if (matchingPreset) return matchingPreset;

    const currentThemes = getCustomThemes(music);
    let theme = currentThemes.find(t => t.primary.toLowerCase() === cleanHex);

    if (!theme) {
        theme = hexToTheme(cleanHex);
        const updatedList = [...currentThemes, theme];
        if (typeof window !== 'undefined') {
            try {
                localStorage.setItem('topmidia_custom_themes', JSON.stringify(updatedList));
                window.dispatchEvent(new CustomEvent('topmidia_custom_themes_updated', { detail: updatedList }));
            } catch (_) {}
        }
    }

    return theme;
};

/**
 * Remove uma cor personalizada dos temas salvos
 */
export const removeCustomTheme = (hex) => {
    if (!hex || typeof window === 'undefined') return [];
    const cleanHex = hex.toLowerCase();

    try {
        const raw = localStorage.getItem('topmidia_custom_themes');
        if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) {
                const updated = parsed.filter(item => {
                    const h = typeof item === 'string' ? item : item?.primary;
                    return h && h.toLowerCase() !== cleanHex;
                });
                localStorage.setItem('topmidia_custom_themes', JSON.stringify(updated));
                window.dispatchEvent(new CustomEvent('topmidia_custom_themes_updated', { detail: updated }));
                return updated;
            }
        }
    } catch (_) {}

    return [];
};

/**
 * Extrai a cor vibrante dominante da capa para sugestão automática
 */
export const extractDominantCoverColor = (coverImg) => {
    if (!coverImg || !coverImg.width) return THEME_PRESETS[0];

    try {
        const offCanvas = document.createElement('canvas');
        offCanvas.width = 40;
        offCanvas.height = 40;
        const ctx = offCanvas.getContext('2d');
        if (!ctx) return THEME_PRESETS[0];

        ctx.drawImage(coverImg, 0, 0, 40, 40);
        const imgData = ctx.getImageData(0, 0, 40, 40).data;

        let maxScore = -1;
        let bestR = 168, bestG = 85, bestB = 247;

        for (let i = 0; i < imgData.length; i += 16) {
            const r = imgData[i];
            const g = imgData[i + 1];
            const b = imgData[i + 2];

            const maxC = Math.max(r, g, b);
            const minC = Math.min(r, g, b);
            const delta = maxC - minC;

            // Ignora pretos e brancos quase puros
            if (maxC < 35 || minC > 230 || delta < 25) continue;

            const saturation = delta / maxC;
            const lightness = (maxC + minC) / (2 * 255);

            // Favorece cores vivas com saturação alta e luminosidade intermediária
            const score = saturation * 2.0 + (1 - Math.abs(lightness - 0.5));
            if (score > maxScore) {
                maxScore = score;
                bestR = r;
                bestG = g;
                bestB = b;
            }
        }

        const toHex = (c) => c.toString(16).padStart(2, '0');
        const hex = `#${toHex(bestR)}${toHex(bestG)}${toHex(bestB)}`;
        return hexToTheme(hex, 'Sugerida da Capa');
    } catch (e) {
        return THEME_PRESETS[0];
    }
};

/**
 * Desenha o fundo da capa animado (Estilo Vitrola / Vitrine Musical de Show.jsx)
 * com velocidade controlável via `bgSpeed` (0.5x a 3.0x).
 */
export const drawAnimatedCoverBackground = (ctx, img, width, height, t = 0, bgSpeed = 1.0, filters = {}, isStatic = false, bgZoom = 1.0, bgPanX = 0, bgPanY = 0) => {
    if (!img) {
        const grad = ctx.createLinearGradient(0, 0, width, height);
        grad.addColorStop(0, '#1e1b4b');
        grad.addColorStop(0.5, '#312e81');
        grad.addColorStop(1, '#0f172a');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
        return;
    }

    const userZoom = Math.max(1.0, Number(bgZoom) || 1.0);
    const imgRatio = img.width / img.height;
    const targetRatio = width / height;
    let baseSw, baseSh;

    if (imgRatio > targetRatio) {
        baseSh = img.height;
        baseSw = img.height * targetRatio;
    } else {
        baseSw = img.width;
        baseSh = img.width / targetRatio;
    }

    // O zoom reduz a janela de recorte na imagem de origem, ampliando o enquadramento no canvas
    const sw = baseSw / userZoom;
    const sh = baseSh / userZoom;

    // Centro padrão da imagem
    const defaultSx = (img.width - sw) / 2;
    const defaultSy = (img.height - sh) / 2;

    // Folga máxima para deslocamento nas extremidades (nunca ultrapassa os limites da imagem)
    const maxSlackX = (img.width - sw) / 2;
    const maxSlackY = (img.height - sh) / 2;

    // Normaliza panX e panY entre -1 e 1
    const clampedPanX = Math.max(-1, Math.min(1, Number(bgPanX) || 0));
    const clampedPanY = Math.max(-1, Math.min(1, Number(bgPanY) || 0));

    // sx e sy finais, garantindo matematicamente que fiquem entre 0 e (img.width - sw) e 0 e (img.height - sh)
    let sx = defaultSx + (clampedPanX * maxSlackX);
    let sy = defaultSy + (clampedPanY * maxSlackY);

    sx = Math.max(0, Math.min(img.width - sw, sx));
    sy = Math.max(0, Math.min(img.height - sh, sy));

    let panX = 0;
    let panY = 0;
    let scale = 1.0;

    if (!isStatic && Number(bgSpeed) > 0) {
        const speed = Math.max(0.2, Math.min(4.0, Number(bgSpeed) || 1.0));
        const periodX = 16 / speed;
        const periodY = 22 / speed;
        panX = Math.sin((t * Math.PI * 2) / periodX) * (width * 0.03);
        panY = Math.cos((t * Math.PI * 2) / periodY) * (height * 0.02);
        scale = 1.06 + 0.02 * Math.sin((t * Math.PI * 2) / (periodY * 0.8));
    }

    const drawW = width * scale;
    const drawH = height * scale;
    const drawX = (width - drawW) / 2 + panX;
    const drawY = (height - drawH) / 2 + panY;

    const exposure = Number(filters?.exposure) || 0;
    const contrast = Number(filters?.contrast) || 0;
    const saturation = Number(filters?.saturation) || 0;
    const temperature = Number(filters?.temperature) || 0;
    const tint = Number(filters?.tint) || 0;
    const highlights = Number(filters?.highlights) || 0;
    const shadows = Number(filters?.shadows) || 0;

    ctx.save();

    // 1. Filtros CSS diretos acelerados por hardware
    const brightnessVal = Math.max(0, 1 + (exposure / 100));
    const contrastVal = Math.max(0, 1 + (contrast / 100));
    const saturateVal = Math.max(0, 1 + (saturation / 100));
    const hueVal = tint * 1.8;

    const filterList = [
        `brightness(${brightnessVal})`,
        `contrast(${contrastVal})`,
        `saturate(${saturateVal})`,
        `hue-rotate(${hueVal}deg)`,
    ];

    try {
        ctx.filter = filterList.join(' ');
    } catch (e) {}

    ctx.drawImage(img, sx, sy, sw, sh, drawX, drawY, drawW, drawH);
    ctx.filter = 'none';
    ctx.restore();

    // 2. Filtro Temperatura
    if (temperature !== 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'overlay';
        if (temperature > 0) {
            const alpha = Math.min(0.55, (temperature / 100) * 0.45);
            ctx.fillStyle = `rgba(255, 140, 20, ${alpha})`;
        } else {
            const alpha = Math.min(0.55, (Math.abs(temperature) / 100) * 0.45);
            ctx.fillStyle = `rgba(20, 140, 255, ${alpha})`;
        }
        ctx.fillRect(0, 0, width, height);
        ctx.restore();
    }

    // 3. Altas Luzes (Highlights)
    if (highlights !== 0) {
        ctx.save();
        if (highlights > 0) {
            ctx.globalCompositeOperation = 'screen';
            const alpha = Math.min(0.5, (highlights / 100) * 0.4);
            ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
        } else {
            ctx.globalCompositeOperation = 'multiply';
            const alpha = Math.min(0.4, (Math.abs(highlights) / 100) * 0.35);
            ctx.fillStyle = `rgba(180, 180, 180, ${1 - alpha})`;
        }
        ctx.fillRect(0, 0, width, height);
        ctx.restore();
    }

    // 4. Sombras (Shadows)
    if (shadows !== 0) {
        ctx.save();
        if (shadows > 0) {
            ctx.globalCompositeOperation = 'screen';
            const alpha = Math.min(0.45, (shadows / 100) * 0.4);
            ctx.fillStyle = `rgba(80, 80, 90, ${alpha})`;
        } else {
            ctx.globalCompositeOperation = 'multiply';
            const alpha = Math.min(0.55, (Math.abs(shadows) / 100) * 0.45);
            ctx.fillStyle = `rgba(0, 0, 0, ${alpha})`;
        }
        ctx.fillRect(0, 0, width, height);
        ctx.restore();
    }

    // 5. Vinheta suave e adaptativa ao formato (preserva a iluminação e vivacidade dos atores em 16:9, 9:16 e 1:1)
    ctx.save();
    ctx.translate(width / 2, height / 2);
    ctx.scale(width / 2, height / 2);
    const vignette = ctx.createRadialGradient(0, 0, 0.45, 0, 0, 1.25);
    vignette.addColorStop(0, 'rgba(0, 0, 0, 0.0)');
    vignette.addColorStop(0.60, 'rgba(10, 5, 25, 0.12)');
    vignette.addColorStop(0.85, 'rgba(10, 5, 25, 0.35)');
    vignette.addColorStop(1, 'rgba(5, 2, 15, 0.60)');
    ctx.fillStyle = vignette;
    ctx.fillRect(-1.5, -1.5, 3, 3);
    ctx.restore();

    ctx.save();
    const topGrad = ctx.createLinearGradient(0, 0, 0, height * 0.35);
    topGrad.addColorStop(0, 'rgba(10, 6, 25, 0.42)');
    topGrad.addColorStop(1, 'rgba(10, 6, 25, 0.0)');
    ctx.fillStyle = topGrad;
    ctx.fillRect(0, 0, width, height * 0.35);
    ctx.restore();
};

/**
 * Desenha a borda circular de pincelada animada:
 * - Rotação contínua e suave das cerdas em torno da imagem (`rotOffset = t * rotSpeed`).
 * - Raio perfeitamente estável (sem pulsação ou alteração de escala da foto).
 * - Cores e brilhos sincronizados com o tema selecionado.
 */
export const drawAnimatedCircularBrushBorder = (ctx, cx, cy, radius, isHighlighted = false, t = 0, beatIntensity = 0, theme = null) => {
    ctx.save();

    const activeTheme = theme || THEME_PRESETS[0];
    // Raio estático para que a imagem do compositor não sofra alteração de escala/pulsação
    const dynamicRadius = radius;

    const brushColor = isHighlighted ? (activeTheme.accent || '#ec4899') : (activeTheme.primary || '#a855f7');
    const glowColor = isHighlighted ? (activeTheme.glow || '#f472b6') : (activeTheme.glow || '#c084fc');
    const accentColor = activeTheme.dark || 'rgba(126, 34, 206, 0.85)';

    // Glow suave externo nas cerdas
    const glowBlur = isHighlighted ? 24 : 16;
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = glowBlur;

    // Rotação contínua da borda estilizada de pinceladas em torno da imagem do compositor
    const rotSpeed = isHighlighted ? 1.2 : 0.9;
    const rotOffset = (t * rotSpeed);

    const segments = 24;
    const angleStep = (Math.PI * 2) / segments;

    for (let i = 0; i < segments; i++) {
        const a1 = i * angleStep + rotOffset;
        const a2 = (i + 1.25) * angleStep + rotOffset;
        const jitter = ((i % 3) - 1) * 3;
        const r1 = dynamicRadius + 6 + jitter;

        ctx.beginPath();
        ctx.arc(cx, cy, r1, a1, a2);
        ctx.strokeStyle = i % 2 === 0 ? brushColor : accentColor;
        ctx.lineWidth = 7 + (i % 4);
        ctx.lineCap = 'round';
        ctx.stroke();

        // Cerdas salientes estilizadas girando em torno da foto
        if (i % 3 === 0) {
            const bristleAngle = a1 + angleStep * 0.5;
            const bristleLen = 8 + ((i * 7) % 8);
            const bx1 = cx + Math.cos(bristleAngle) * (dynamicRadius + 4);
            const by1 = cy + Math.sin(bristleAngle) * (dynamicRadius + 4);
            const bx2 = cx + Math.cos(bristleAngle) * (dynamicRadius + 4 + bristleLen);
            const by2 = cy + Math.sin(bristleAngle) * (dynamicRadius + 4 + bristleLen);

            ctx.beginPath();
            ctx.moveTo(bx1, by1);
            ctx.lineTo(bx2, by2);
            ctx.strokeStyle = glowColor;
            ctx.lineWidth = 2.5;
            ctx.stroke();
        }
    }

    // Anel interno branco puro
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.arc(cx, cy, dynamicRadius + 2, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = isHighlighted ? 4.5 : 3.5;
    ctx.stroke();

    ctx.restore();

    return dynamicRadius;
};

/**
 * Desenha avatar circular com foto dos compositores
 */
export const drawAnimatedBrushCircularAvatar = (ctx, img, fallbackText, cx, cy, radius, isHighlighted = false, t = 0, beatIntensity = 0, theme = null) => {
    const dynamicRadius = drawAnimatedCircularBrushBorder(ctx, cx, cy, radius, isHighlighted, t, beatIntensity, theme);

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, dynamicRadius, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();

    if (img) {
        const minDim = Math.min(img.width, img.height);
        const sx = (img.width - minDim) / 2;
        const sy = (img.height - minDim) / 2;
        ctx.drawImage(img, sx, sy, minDim, minDim, cx - dynamicRadius, cy - dynamicRadius, dynamicRadius * 2, dynamicRadius * 2);
    } else {
        const grad = ctx.createLinearGradient(cx - dynamicRadius, cy - dynamicRadius, cx + dynamicRadius, cy + dynamicRadius);
        grad.addColorStop(0, '#4f46e5');
        grad.addColorStop(1, '#312e81');
        ctx.fillStyle = grad;
        ctx.fillRect(cx - dynamicRadius, cy - dynamicRadius, dynamicRadius * 2, dynamicRadius * 2);

        ctx.fillStyle = '#ffffff';
        ctx.font = `bold ${Math.round(dynamicRadius * 0.7)}px 'Playball', cursive, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const initial = (fallbackText || 'C').charAt(0).toUpperCase();
        ctx.fillText(initial, cx, cy);
    }

    ctx.restore();

    return dynamicRadius;
};

/**
 * Desenha o Pill Badge com link de perfil https://compositor.top/p/{slug}
 */
export const drawAnimatedProfileLinkPill = (ctx, url, cx, cy, pulse = 0, theme = null, textScale = 1.0) => {
    ctx.save();
    const activeTheme = theme || THEME_PRESETS[0];
    const clampedScale = Math.max(0.60, Math.min(1.0, Number(textScale) || 1.0));
    const height = Math.round(30 * clampedScale);
    const text = url || 'https://compositor.top';
    const fontSize = Math.max(8.5, Math.round(11 * clampedScale));
    ctx.font = `bold ${fontSize}px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`;
    const textWidth = ctx.measureText(text).width;
    const minW = Math.round(180 * clampedScale);
    const width = Math.min(Math.round(330 * clampedScale), Math.max(textWidth + Math.round(44 * clampedScale), minW));
    const radius = height / 2;
    const x = cx - width / 2;
    const y = cy - height / 2;

    ctx.shadowColor = 'rgba(0, 0, 0, 0.75)';
    ctx.shadowBlur = (12 + pulse * 8) * clampedScale;
    ctx.shadowOffsetY = 4 * clampedScale;

    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(x, y, width, height, radius);
    } else {
        ctx.moveTo(x + radius, y);
        ctx.arcTo(x + width, y, x + width, y + height, radius);
        ctx.arcTo(x + width, y + height, x, y + height, radius);
        ctx.arcTo(x, y + height, x, y, radius);
        ctx.arcTo(x, y, x + width, y, radius);
        ctx.closePath();
    }
    ctx.fillStyle = 'rgba(20, 10, 44, 0.94)';
    ctx.fill();

    ctx.strokeStyle = pulse > 0.4 ? (activeTheme.accent || '#ec4899') : (activeTheme.glow || '#c084fc');
    ctx.lineWidth = (1.8 + pulse * 1.0) * clampedScale;
    ctx.stroke();

    ctx.shadowColor = 'transparent';

    ctx.fillStyle = '#e9d5ff';
    ctx.font = `${Math.round(12 * clampedScale)}px sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('🔗', x + Math.round(10 * clampedScale), cy);

    ctx.fillStyle = '#ffffff';
    ctx.font = `bold ${fontSize}px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`;
    ctx.fillText(text, x + Math.round(26 * clampedScale), cy);

    ctx.restore();
    return width;
};

/**
 * Desenha o card do compositor animado
 */
export const drawAnimatedComposerBlock = (ctx, comp, img, cx, cy, radius, isHighlighted = false, slotIndex = 0, t = 0, beatIntensity = 0, theme = null, textScale = 1.0) => {
    const pulse = Math.min(1.0, Math.max(0, beatIntensity));
    const clampedScale = Math.max(0.60, Math.min(1.0, Number(textScale) || 1.0));

    const dynamicRadius = drawAnimatedBrushCircularAvatar(ctx, img, comp.name, cx, cy, radius, isHighlighted, t, pulse, theme);

    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.95)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetX = 2;
    ctx.shadowOffsetY = 3;
    ctx.fillStyle = '#ffffff';
    const baseFontSize = isHighlighted ? 44 : (radius >= 110 ? 38 : Math.max(26, Math.round(radius * 0.36)));
    const nameFontSize = Math.max(14, Math.round(baseFontSize * clampedScale));
    ctx.font = `${nameFontSize}px 'Playball', 'Caveat', cursive, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const nameY = cy + dynamicRadius + Math.round(12 * clampedScale);
    ctx.fillText(comp.name || 'Compositor', cx, nameY);
    ctx.restore();

    const pillY = nameY + nameFontSize + Math.round(12 * clampedScale);
    const cleanCompSlug = comp.slug || (comp.name ? comp.name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "") : 'perfil');
    const profileUrl = comp.profile_url || `https://compositor.top/p/${cleanCompSlug}`;
    const pillWidth = drawAnimatedProfileLinkPill(ctx, profileUrl, cx, pillY, pulse, theme, clampedScale);

    const totalHeight = (pillY + 16 * clampedScale) - (cy - dynamicRadius);
    const totalWidth = Math.max((dynamicRadius + 18) * 2, pillWidth);

    const compIdentifier = comp.id || comp.name || 'comp';
    return {
        id: `composer_slot_${slotIndex}`,
        type: 'composer',
        slotIndex,
        slotKey: `slot_${slotIndex}`,
        composerId: compIdentifier,
        composerName: comp.name,
        cx,
        cy,
        radius: dynamicRadius,
        pillWidth,
        pillY,
        nameY,
        textScale: clampedScale,
        x: cx - totalWidth / 2,
        y: cy - dynamicRadius - 15,
        width: totalWidth,
        height: totalHeight + 15,
    };
};

/**
 * Desenha a marca oficial compositor.top com a animação idêntica à de toda a plataforma:
 * Animação periódica de 2.4s (FullAnimatedLogo.jsx) totalmente independente da batida musical.
 */
export const drawAnimatedLogo = (ctx, logoImg, canvasWidth, canvasHeight, align = 'right', customPos = null, t = 0) => {
    if (!logoImg) return null;

    const isLandscape = canvasWidth > canvasHeight;
    const logoRatio = isLandscape ? (0.30 * 0.75) : 0.30;
    const marginX = canvasWidth * 0.10;
    const marginY = canvasHeight * 0.10;
    const logoW = canvasWidth * logoRatio;
    const aspectRatio = logoImg.width ? (logoImg.height / logoImg.width) : 0.16;
    const logoH = logoW * aspectRatio;

    const leftX = marginX;
    const centerX = (canvasWidth - logoW) / 2;
    const rightX = canvasWidth - marginX - logoW;

    let x;
    let y = marginY;

    if (customPos && typeof customPos.x === 'number') {
        // Movimentação livre pelo Canvas respeitando os limites do vídeo
        x = Math.max(0, Math.min(canvasWidth - logoW, customPos.x));
        y = typeof customPos.y === 'number'
            ? Math.max(0, Math.min(canvasHeight - logoH, customPos.y))
            : marginY;
    } else {
        if (align === 'left') {
            x = leftX;
        } else if (align === 'center') {
            x = centerX;
        } else {
            x = rightX;
        }
    }

    // 1. Desenha a base branca da marca com sombra suave
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.75)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 3;
    ctx.drawImage(logoImg, x, y, logoW, logoH);
    ctx.restore();

    // 2. Animação Oficial dos 4 Pontinhos do ".top"
    // Ciclo de 2.4s com curva keyframe dotAppear:
    // 0% a 30%: opacidade 0.2 -> 1.0, escala 0.6 -> 1.0
    // 30% a 70%: opacidade 1.0, escala 1.0
    // 70% a 100%: opacidade 1.0 -> 0.2, escala 1.0 -> 0.6
    ctx.save();

    const period = 2.4;

    LOGO_DOTS_DEF.forEach((dot) => {
        const dotX = x + dot.xRatio * logoW;
        const dotY = y + dot.yRatio * logoH;
        const baseRadius = dot.rRatio * logoW;

        const localTime = ((t - dot.delay) % period + period) % period;
        const p = localTime / period; // 0.0 a 1.0

        let opacity = 1.0;
        let scaleFactor = 1.0;

        if (p < 0.30) {
            const norm = p / 0.30;
            opacity = 0.20 + 0.80 * norm;
            scaleFactor = 0.60 + 0.40 * norm;
        } else if (p < 0.70) {
            opacity = 1.0;
            scaleFactor = 1.0;
        } else {
            const norm = (p - 0.70) / 0.30;
            opacity = 1.0 - 0.80 * norm;
            scaleFactor = 1.0 - 0.40 * norm;
        }

        const currentRadius = baseRadius * scaleFactor;

        ctx.save();
        ctx.globalAlpha = opacity;

        // Glow neon da bolinha
        ctx.shadowColor = dot.baseColor;
        ctx.shadowBlur = 14 * opacity;

        // Preenchimento gradiente com centro brilhante
        const dotGrad = ctx.createRadialGradient(
            dotX - currentRadius * 0.25, dotY - currentRadius * 0.25, currentRadius * 0.1,
            dotX, dotY, currentRadius
        );
        dotGrad.addColorStop(0, '#ffffff');
        dotGrad.addColorStop(0.45, dot.baseColor);
        dotGrad.addColorStop(1, dot.baseColor === '#f43f5e' ? '#be123c' : '#7e22ce');

        ctx.beginPath();
        ctx.arc(dotX, dotY, currentRadius, 0, Math.PI * 2);
        ctx.fillStyle = dotGrad;
        ctx.fill();

        // Núcleo branco suave nas bolinhas principais
        if (dot.hasCore) {
            ctx.beginPath();
            ctx.arc(dotX, dotY, currentRadius * 0.45, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(255, 255, 255, ${0.85 * opacity})`;
            ctx.fill();
        }

        ctx.restore();
    });

    ctx.restore();

    return {
        id: 'logo',
        type: 'logo',
        x,
        y,
        width: logoW,
        height: logoH,
        protectedMargin: 30,
    };
};

/**
 * Desenha uma pincelada orgânica estilizada atrás de uma linha de texto
 */
const drawLineBrushStroke = (ctx, x, y, width, height, pulse = 0, theme = null) => {
    ctx.save();

    const activeTheme = theme || THEME_PRESETS[0];
    ctx.shadowColor = activeTheme.primary || 'rgba(168, 85, 247, 0.95)';
    ctx.shadowBlur = 28 + pulse * 14;
    ctx.fillStyle = activeTheme.brush || 'rgba(126, 34, 206, 0.74)';

    ctx.beginPath();
    ctx.moveTo(x - 28, y + height * 0.45);
    ctx.lineTo(x - 12, y + height * 0.15);
    ctx.lineTo(x - 20, y + height * 0.05);
    ctx.lineTo(x + 5, y - 3);
    ctx.lineTo(x + width * 0.4, y - 5);
    ctx.lineTo(x + width * 0.8, y + 2);
    ctx.lineTo(x + width + 18, y - 2);
    ctx.lineTo(x + width + 35, y + height * 0.35);
    ctx.lineTo(x + width + 22, y + height * 0.65);
    ctx.lineTo(x + width + 30, y + height * 0.9);
    ctx.lineTo(x + width * 0.75, y + height + 6);
    ctx.lineTo(x + width * 0.3, y + height + 4);
    ctx.lineTo(x - 5, y + height + 3);
    ctx.lineTo(x - 24, y + height * 0.75);
    ctx.closePath();
    ctx.fill();

    ctx.shadowBlur = 12;
    ctx.fillStyle = activeTheme.bgTint || 'rgba(192, 38, 211, 0.48)';
    ctx.beginPath();
    ctx.moveTo(x - 6, y + height * 0.35);
    ctx.lineTo(x + width * 0.5, y + 2);
    ctx.lineTo(x + width + 12, y + height * 0.4);
    ctx.lineTo(x + width * 0.6, y + height * 0.8);
    ctx.lineTo(x + 5, y + height * 0.75);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
};

/**
 * Desenha o título com a fonte "Sunset Brush Font" e subtítulo/gênero
 */
export const drawAnimatedSunsetBrushTitle = (ctx, title, subtitle, canvasWidth, position = 'top-left', titleScale = 1.0, customPos = null, logoBox = null, canvasHeight = null, t = 0, beatIntensity = 0, theme = null) => {
    ctx.save();

    const activeTheme = theme || THEME_PRESETS[0];
    const scale = Math.max(0.20, Math.min(1.40, Number(titleScale) || 1.0));
    const maxWidth = canvasWidth * 0.50;
    const angle = -5.5 * (Math.PI / 180);

    const marginX = canvasWidth * 0.10;
    const marginY = (canvasHeight || canvasWidth) * 0.10;
    let originX, originY;

    if (customPos && typeof customPos.x === 'number' && typeof customPos.y === 'number') {
        originX = customPos.x;
        originY = customPos.y;
    } else if (position === 'top-right') {
        originX = canvasWidth - marginX - maxWidth;
        originY = marginY + 10;
    } else if (position === 'center') {
        originX = Math.round((canvasWidth - maxWidth) / 2);
        originY = marginY + 10;
    } else {
        originX = marginX;
        originY = marginY + 10;
    }

    const words = (title || 'Título da Música').split(' ');
    const lines = [];
    let currentLine = '';

    const baseFontSize = words.length <= 2 ? 86 : (words.length <= 4 ? 74 : 62);
    const fontSize = Math.round(baseFontSize * scale);
    ctx.font = `${fontSize}px 'Sunset Brush', 'Sunset Brush Font', cursive, sans-serif`;

    for (const word of words) {
        const testLine = currentLine ? `${currentLine} ${word}` : word;
        const metrics = ctx.measureText(testLine);
        if (metrics.width > maxWidth && currentLine) {
            lines.push(currentLine);
            currentLine = word;
        } else {
            currentLine = testLine;
        }
    }
    if (currentLine) lines.push(currentLine);

    const lineHeight = fontSize * 1.05;
    let totalBlockHeight = lines.length * lineHeight;
    if (subtitle) {
        const subSpacing = Math.round(20 * scale);
        const subFontSize = Math.max(11, Math.round(15 * scale));
        totalBlockHeight += subSpacing + subFontSize + 12;
    }

    // RESTRIÇÃO: Auto-evitação da logomarca apenas quando a posição NÃO for personalizada pelo usuário
    if (!customPos && logoBox) {
        const pMargin = logoBox.protectedMargin || 30;
        const logoL = logoBox.x - pMargin;
        const logoR = logoBox.x + logoBox.width + pMargin;
        const logoT = logoBox.y - pMargin;
        const logoB = logoBox.y + logoBox.height + pMargin;

        const titleL = originX;
        const titleR = originX + maxWidth;
        const titleT = originY;
        const titleB = originY + totalBlockHeight;

        if (titleL < logoR && titleR > logoL && titleT < logoB && titleB > logoT) {
            originY = Math.max(originY, logoB + 14);
        }
    }

    ctx.translate(originX, originY);
    ctx.rotate(angle);

    const pulse = Math.min(1.0, Math.max(0, beatIntensity));
    let maxLineWidth = 0;

    lines.forEach((line, index) => {
        const lineY = index * lineHeight;
        const metrics = ctx.measureText(line);
        if (metrics.width > maxLineWidth) maxLineWidth = metrics.width;
        const lineWidth = Math.min(maxWidth, metrics.width);
        drawLineBrushStroke(ctx, 0, lineY + Math.round(6 * scale), lineWidth, fontSize * 0.72, pulse, activeTheme);
    });

    ctx.textBaseline = 'top';
    lines.forEach((line, index) => {
        const lineY = index * lineHeight;

        ctx.save();
        ctx.shadowColor = activeTheme.primary || 'rgba(168, 85, 247, 0.95)';
        ctx.shadowBlur = Math.round((24 + pulse * 14) * scale);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(line, 0, lineY);
        ctx.restore();

        ctx.save();
        ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
        ctx.shadowBlur = Math.round(8 * scale);
        ctx.shadowOffsetX = Math.round(3 * scale);
        ctx.shadowOffsetY = Math.round(4 * scale);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(line, 0, lineY);
        ctx.restore();

        ctx.fillStyle = '#ffffff';
        ctx.fillText(line, 0, lineY);
    });

    if (subtitle) {
        const subSpacing = Math.round(20 * scale);
        const subY = lines.length * lineHeight + subSpacing;
        const subFontSize = Math.max(11, Math.round(15 * scale));
        const subTracking = Math.max(2, Math.round(4 * scale));
        ctx.save();
        ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
        ctx.shadowBlur = 8;
        ctx.shadowOffsetX = 2;
        ctx.shadowOffsetY = 2;
        ctx.fillStyle = '#f8fafc';
        ctx.font = `800 ${subFontSize}px 'Montserrat', -apple-system, sans-serif`;
        ctx.letterSpacing = `${subTracking}px`;
        ctx.fillText(subtitle.toUpperCase(), 4, subY);
        const subMetrics = ctx.measureText(subtitle.toUpperCase());
        if (subMetrics.width > maxLineWidth) maxLineWidth = subMetrics.width;
        ctx.restore();
    }

    ctx.restore();

    const actualWidth = Math.min(maxWidth, Math.max(maxLineWidth, 140));

    return {
        id: 'title',
        type: 'title',
        x: originX,
        y: originY,
        width: actualWidth,
        height: totalBlockHeight,
    };
};

/**
 * Desenha a barra de progresso minimalista:
 * - Sem indicação numérica de tempo.
 * - Com uma bolinha luminosa na cor do tema na cabeça do progresso.
 * - Suporte a orientação horizontal ou vertical.
 * - Arrastável e posicionável livremente.
 */
export const drawAnimatedProgressBar = (ctx, progressRatio = 0, canvasWidth = 1080, canvasHeight = 1080, customPos = null, orientation = 'horizontal', theme = null, isDragging = false, direction = 'crescente') => {
    ctx.save();

    const activeTheme = theme || THEME_PRESETS[0];
    const rawClamped = Math.min(1.0, Math.max(0, progressRatio));
    const clampedProgress = direction === 'decrescente' ? (1.0 - rawClamped) : rawClamped;

    const isVertical = orientation === 'vertical';

    let x, y, width, height;

    if (isVertical) {
        width = 12;
        height = Math.round(canvasHeight * 0.45);
        if (customPos && typeof customPos.x === 'number' && typeof customPos.y === 'number') {
            x = customPos.x;
            y = customPos.y;
        } else {
            x = canvasWidth - (canvasWidth * 0.06);
            y = (canvasHeight - height) / 2;
        }
    } else {
        // Horizontal (Padrão)
        width = Math.round(canvasWidth * 0.65);
        height = 12;
        if (customPos && typeof customPos.x === 'number' && typeof customPos.y === 'number') {
            x = customPos.x;
            y = customPos.y;
        } else {
            x = (canvasWidth - width) / 2;
            y = canvasHeight - (canvasHeight * 0.10);
        }
    }

    const pillRadius = Math.min(width, height) / 2;

    // 1. Trilha de Fundo (Translucidez fosca com borda suave)
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.7)';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(x, y, width, height, pillRadius);
    } else {
        ctx.rect(x, y, width, height);
    }
    ctx.fillStyle = 'rgba(15, 10, 30, 0.65)';
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();

    // 2. Preenchimento de Progresso no Tema
    ctx.save();
    ctx.beginPath();
    let dotX, dotY;

    if (isVertical) {
        const fillH = height * clampedProgress;
        const fillY = y + height - fillH; // De baixo para cima

        if (typeof ctx.roundRect === 'function') {
            ctx.roundRect(x, fillY, width, fillH, pillRadius);
        } else {
            ctx.rect(x, fillY, width, fillH);
        }

        const grad = ctx.createLinearGradient(0, y + height, 0, y);
        grad.addColorStop(0, activeTheme.accent || '#ec4899');
        grad.addColorStop(1, activeTheme.primary || '#a855f7');
        ctx.fillStyle = grad;
        ctx.fill();

        dotX = x + width / 2;
        dotY = fillY;
    } else {
        const fillW = width * clampedProgress;

        if (typeof ctx.roundRect === 'function') {
            ctx.roundRect(x, y, fillW, height, pillRadius);
        } else {
            ctx.rect(x, y, fillW, height);
        }

        const grad = ctx.createLinearGradient(x, 0, x + width, 0);
        grad.addColorStop(0, activeTheme.accent || '#ec4899');
        grad.addColorStop(1, activeTheme.primary || '#a855f7');
        ctx.fillStyle = grad;
        ctx.fill();

        dotX = x + fillW;
        dotY = y + height / 2;
    }
    ctx.restore();

    // 3. Bolinha na Cor do Tema na Cabeça do Progresso
    const dotRadius = isDragging ? 12 : 9;
    ctx.save();
    ctx.shadowColor = activeTheme.glow || activeTheme.primary;
    ctx.shadowBlur = isDragging ? 22 : 15;

    const dotGrad = ctx.createRadialGradient(
        dotX - dotRadius * 0.25, dotY - dotRadius * 0.25, dotRadius * 0.1,
        dotX, dotY, dotRadius
    );
    dotGrad.addColorStop(0, '#ffffff');
    dotGrad.addColorStop(0.4, activeTheme.primary || '#a855f7');
    dotGrad.addColorStop(1, activeTheme.dark || '#581c87');

    ctx.beginPath();
    ctx.arc(dotX, dotY, dotRadius, 0, Math.PI * 2);
    ctx.fillStyle = dotGrad;
    ctx.fill();

    // Núcleo branco central
    ctx.beginPath();
    ctx.arc(dotX, dotY, dotRadius * 0.4, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();

    ctx.restore();

    ctx.restore();

    return {
        id: 'progressBar',
        type: 'progressBar',
        x: Math.min(x, dotX - dotRadius),
        y: Math.min(y, dotY - dotRadius),
        width: isVertical ? Math.max(width, dotRadius * 2) : width,
        height: isVertical ? height : Math.max(height, dotRadius * 2),
        orientation,
    };
};

/**
 * Desenha o Equalizador Sonoro / Ondas Reativas à Batida (Inspirado no Hitmaker):
 * - Barras de frequência dinâmicas sintetizadas pela batida e harmônicos.
 * - Brilho neon integrado com o tema ativo.
 * - Posicionamento flexível e livre no canvas.
 */
export const drawAnimatedEqualizerBars = (
    ctx,
    canvasWidth = 1080,
    canvasHeight = 1080,
    customPos = null,
    theme = null,
    beatIntensity = 0,
    time = 0,
    barCount = 28
) => {
    ctx.save();
    const activeTheme = theme || THEME_PRESETS[0];

    const eqWidth = Math.round(canvasWidth * 0.42);
    const eqHeight = Math.round(canvasHeight * 0.055);

    let originX, originY;
    if (customPos && typeof customPos.x === 'number' && typeof customPos.y === 'number') {
        originX = customPos.x;
        originY = customPos.y;
    } else {
        originX = canvasWidth / 2;
        originY = canvasHeight * 0.88;
    }

    const startX = originX - eqWidth / 2;
    const barW = (eqWidth / barCount) * 0.65;
    const gap = (eqWidth / barCount) * 0.35;
    const pulse = Math.min(1.0, Math.max(0, beatIntensity));

    for (let i = 0; i < barCount; i++) {
        const x = startX + i * (barW + gap);
        const centerDist = 1.0 - Math.abs((i - barCount / 2) / (barCount / 2));
        const wave = Math.sin(time * 6 + i * 0.45) * 0.35 + 0.65;
        const barH = Math.max(4, eqHeight * centerDist * wave * (0.35 + pulse * 0.85));
        const y = originY - barH / 2;

        const grad = ctx.createLinearGradient(x, y + barH, x, y);
        grad.addColorStop(0, activeTheme.primary || '#a855f7');
        grad.addColorStop(1, activeTheme.glow || '#c084fc');

        ctx.shadowColor = activeTheme.glow || '#a855f7';
        ctx.shadowBlur = 6 + pulse * 8;

        ctx.fillStyle = grad;
        if (typeof ctx.roundRect === 'function') {
            ctx.beginPath();
            ctx.roundRect(x, y, barW, barH, barW / 2);
            ctx.fill();
        } else {
            ctx.fillRect(x, y, barW, barH);
        }
    }

    ctx.restore();

    return {
        id: 'equalizer',
        type: 'equalizer',
        x: startX,
        y: originY - eqHeight / 2,
        width: eqWidth,
        height: eqHeight,
    };
};

/**
 * Desenha a letra do refrão sincronizada:
 * - Modo "por_letra": Revelação contínua caractere a caractere (efeito karaokê).
 * - Modo "por_frase": Destaque frase a frase na cadência do trecho.
 * - Modo "bloco_inteiro": O refrão completo diagramado com brilho na cor do tema.
 * - Posicionamento arrastável no canvas.
 */
export const drawAnimatedLyrics = (
    ctx,
    lyricsText,
    mode = 'por_palavra',
    progressRatio = 0,
    canvasWidth = 1080,
    canvasHeight = 1080,
    customPos = null,
    theme = null,
    titleScale = 1.0,
    lyricsFontSize = 28,
    timedLyrics = null,
    currentTime = 0,
    audioStartTime = 0,
    clipDuration = 15,
    isPromoterVideo = false
) => {
    // Se não há texto e não há transcrição, não desenha nada
    if ((!lyricsText || !lyricsText.trim()) && (!timedLyrics || timedLyrics.length === 0)) {
        return null;
    }

    ctx.save();
    const activeTheme = theme || THEME_PRESETS[0];

    const userFontSize = (typeof lyricsFontSize === 'number' && lyricsFontSize >= 14 && lyricsFontSize <= 72)
        ? lyricsFontSize
        : 28;
    const fontSize = Math.round(userFontSize * (canvasWidth / 1080));

    // Largura máxima permitida para a legenda (84% do Canvas para nunca encostar nas bordas)
    const maxAllowedWidth = Math.round(canvasWidth * 0.84);

    let originX, originY;
    if (customPos && typeof customPos.x === 'number' && typeof customPos.y === 'number') {
        originX = customPos.x;
        originY = customPos.y;
    } else {
        originX = canvasWidth / 2;
        originY = Math.round(canvasHeight * 0.74);
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Helper de quebra de palavras (Word Wrap) por medição fiel no Canvas
    const wrapPhraseToLines = (text, maxWidth, fontString) => {
        ctx.save();
        ctx.font = fontString;
        const words = String(text || '').split(/\s+/).filter(Boolean);
        if (words.length <= 1) {
            ctx.restore();
            return [String(text || '')];
        }

        const lines = [];
        let current = words[0];

        for (let i = 1; i < words.length; i++) {
            const nextWord = words[i];
            const candidate = `${current} ${nextWord}`;
            if (ctx.measureText(candidate).width <= maxWidth) {
                current = candidate;
            } else {
                lines.push(current);
                current = nextWord;
            }
        }
        lines.push(current);
        ctx.restore();
        return lines;
    };

    // ─────────────────────────────────────────────────────────────────────────
    // MODO 1: BLOCO INTEIRO
    // ─────────────────────────────────────────────────────────────────────────
    if (mode === 'bloco_inteiro') {
        const cleanText = (lyricsText || '')
            .replace(/\[refrão\]/gi, '')
            .replace(/\(refrão\)/gi, '')
            .trim();

        const rawPhrases = cleanText.split('\n').map(l => l.trim()).filter(Boolean);
        if (rawPhrases.length === 0) {
            ctx.restore();
            return null;
        }

        const fontNormal = `italic 700 ${fontSize}px 'Montserrat', sans-serif`;
        const wrappedAll = [];
        rawPhrases.forEach(phrase => {
            const subLines = wrapPhraseToLines(phrase, maxAllowedWidth, fontNormal);
            wrappedAll.push(...subLines);
        });

        const lineHeight = Math.round(fontSize * (wrappedAll.length > 4 ? 1.22 : 1.35));
        const totalLinesHeight = wrappedAll.length * lineHeight;
        let maxMeasuredWidth = 0;

        wrappedAll.forEach((line, idx) => {
            const lineY = originY + (idx - (wrappedAll.length - 1) / 2) * lineHeight;

            ctx.save();
            ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
            ctx.shadowBlur = 10;
            ctx.shadowOffsetY = 3;
            ctx.font = fontNormal;
            ctx.fillStyle = '#ffffff';
            ctx.fillText(line, originX, lineY);
            ctx.restore();

            // Glow sutil na cor do tema
            ctx.save();
            ctx.shadowColor = activeTheme.glow;
            ctx.shadowBlur = 14;
            ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
            ctx.font = fontNormal;
            ctx.fillText(line, originX, lineY);
            ctx.restore();

            ctx.font = fontNormal;
            const w = ctx.measureText(line).width;
            if (w > maxMeasuredWidth) maxMeasuredWidth = w;
        });

        const boxWidth = Math.max(160, Math.min(canvasWidth * 0.94, maxMeasuredWidth + 48));
        ctx.restore();

        return {
            id: 'lyrics',
            type: 'lyrics',
            x: originX - boxWidth / 2,
            y: originY - totalLinesHeight / 2,
            cx: originX,
            cy: originY,
            width: boxWidth,
            height: totalLinesHeight,
        };
    }

    // ─────────────────────────────────────────────────────────────────────────
    // VERIFICA SE HÁ TRANSCRIÇÃO SINCRO (IDÊNTICO À ÁREA DE AUDIÇÕES EM Show.jsx)
    // ─────────────────────────────────────────────────────────────────────────
    const hasTimedTranscription = Array.isArray(timedLyrics) && timedLyrics.length > 0;

    // ─────────────────────────────────────────────────────────────────────────
    // MODO 2: POR FRASE (UMA ÚNICA FRASE POR VEZ)
    // ─────────────────────────────────────────────────────────────────────────
    if (mode === 'por_frase') {
        let activePhrase = null;

        if (hasTimedTranscription) {
            // Filtra estritamente as frases pertencentes à janela deste corte
            let candidatePhrases = timedLyrics;
            if (typeof audioStartTime === 'number' && audioStartTime > 0 && typeof clipDuration === 'number' && clipDuration > 0) {
                const windowPhrases = timedLyrics.filter(p => {
                    const s = Number(p.startTime || 0);
                    const e = Number(p.endTime || (s + 2.5));
                    return (s >= audioStartTime - 0.5 && s <= audioStartTime + clipDuration + 0.8)
                        || (e >= audioStartTime && e <= audioStartTime + clipDuration + 0.8);
                });
                if (windowPhrases.length > 0) {
                    candidatePhrases = windowPhrases;
                }
            }

            const found = candidatePhrases.find(p => {
                const s = Number(p.startTime || 0);
                const e = Number(p.endTime || (s + 2.5));
                return currentTime >= (s - 0.15) && currentTime <= (e + 0.25);
            });

            if (found) {
                activePhrase = found.text;
            } else {
                const nextUpcoming = candidatePhrases.find(p => Number(p.startTime || 0) >= currentTime);
                if (nextUpcoming && (Number(nextUpcoming.startTime || 0) - currentTime) < 0.8) {
                    activePhrase = nextUpcoming.text;
                } else if (currentTime <= Number(candidatePhrases[0].startTime || 0)) {
                    // No início do clipe, mostra a primeira frase do refrão
                    activePhrase = candidatePhrases[0].text;
                } else if (currentTime >= Number(candidatePhrases[candidatePhrases.length - 1].startTime || 0)) {
                    // Mantém a última frase ativa até o fim do clipe
                    activePhrase = candidatePhrases[candidatePhrases.length - 1].text;
                }
            }
        }

        // Fallback: se não tiver transcrição com timestamps, usa progressRatio
        if (!activePhrase) {
            const cleanText = (lyricsText || '')
                .replace(/\[refrão\]/gi, '')
                .replace(/\(refrão\)/gi, '')
                .trim();
            const rawPhrases = cleanText.split('\n').map(l => l.trim()).filter(Boolean);
            if (rawPhrases.length > 0) {
                const clampedProgress = Math.min(1.0, Math.max(0, progressRatio));
                const activePhraseIdx = Math.min(rawPhrases.length - 1, Math.floor(clampedProgress * rawPhrases.length));
                activePhrase = rawPhrases[activePhraseIdx];
            }
        }

        if (!activePhrase) {
            ctx.restore();
            return null;
        }

        const fontActive = `800 ${Math.round(fontSize * 1.15)}px 'Montserrat', sans-serif`;
        const fontDim = `600 ${Math.round(fontSize * 1.05)}px 'Montserrat', sans-serif`;
        const activeColor = activeTheme.primary || '#ffffff';

        // Renderiza a frase atual centralizada com tipografia marcante
        const words = activePhrase.split(/\s+/).filter(Boolean);
        const phraseDuration = 3.5;
        const relTime = Math.max(0, currentTime - audioStartTime);
        const phraseProgress = Math.min(1.0, Math.max(0, (relTime % phraseDuration) / phraseDuration));

        ctx.font = fontActive;
        const phraseMetrics = ctx.measureText(activePhrase);
        const boxWidth = Math.max(160, Math.min(canvasWidth * 0.92, phraseMetrics.width + 56));
        const boxHeight = Math.round(fontSize * 1.4 * 1.5);

        // Caixa translúcida sutil de leitura (Pill / Box)
        ctx.save();
        ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
        ctx.shadowColor = 'rgba(0, 0, 0, 0.7)';
        ctx.shadowBlur = 18;
        ctx.beginPath();
        if (ctx.roundRect) {
            ctx.roundRect(originX - boxWidth / 2, originY - boxHeight / 2, boxWidth, boxHeight, 14);
        } else {
            ctx.rect(originX - boxWidth / 2, originY - boxHeight / 2, boxWidth, boxHeight);
        }
        ctx.fill();
        ctx.restore();

        // Renderiza cada palavra com destaque gradativo
        let currentX = originX - phraseMetrics.width / 2;
        const activeWordIdx = Math.min(words.length - 1, Math.floor(phraseProgress * words.length));

        ctx.textAlign = 'left';
        words.forEach((word, idx) => {
            const isWordActive = idx === activeWordIdx;
            const isPassed = idx < activeWordIdx;

            ctx.save();
            ctx.textAlign = 'left';
            ctx.font = isWordActive ? fontActive : fontDim;
            ctx.fillStyle = isWordActive ? activeColor : (isPassed ? '#f8fafc' : 'rgba(255, 255, 255, 0.45)');

            if (isWordActive) {
                ctx.shadowColor = activeTheme.primary || '#a855f7';
                ctx.shadowBlur = 14;
            }

            ctx.fillText(word, currentX, originY);
            ctx.restore();

            ctx.font = isWordActive ? fontActive : fontDim;
            currentX += ctx.measureText(word + ' ').width;
        });

        ctx.restore();

        return {
            id: 'lyrics',
            type: 'lyrics',
            x: originX - boxWidth / 2,
            y: originY - boxHeight / 2,
            cx: originX,
            cy: originY,
            width: boxWidth,
            height: boxHeight,
        };
    }

    // ─────────────────────────────────────────────────────────────────────────
    // MODO 3: POR PALAVRA (UMA ÚNICA PALAVRA POR VEZ COM TIMESTAMP REAL)
    // ─────────────────────────────────────────────────────────────────────────
    let activeWord = null;
    let prevWord = null;
    let nextWord = null;
    let wordFraction = 0;

    if (hasTimedTranscription) {
        // Coleta todas as palavras de todas as frases em ordem linear
        const allWords = [];
        timedLyrics.forEach(p => {
            if (p.words && Array.isArray(p.words) && p.words.length > 0) {
                p.words.forEach(w => allWords.push(w));
            } else if (p.text) {
                const tokens = p.text.split(/\s+/).filter(Boolean);
                const s = Number(p.startTime || 0);
                const e = Number(p.endTime || (s + 2));
                const dur = Math.max(0.1, e - s);
                const wDur = dur / Math.max(1, tokens.length);
                tokens.forEach((t, i) => {
                    allWords.push({
                        text: t,
                        start: s + i * wDur,
                        end: s + (i + 1) * wDur,
                    });
                });
            }
        });

        if (allWords.length > 0) {
            // Filtra estritamente as palavras pertencentes à janela deste corte [audioStartTime, audioStartTime + clipDuration]
            let candidateWords = allWords;
            if (typeof audioStartTime === 'number' && audioStartTime > 0 && typeof clipDuration === 'number' && clipDuration > 0) {
                const windowWords = allWords.filter(w => {
                    const s = Number(w.start || 0);
                    return s >= (audioStartTime - 0.4) && s <= (audioStartTime + clipDuration + 0.8);
                });
                if (windowWords.length > 0) {
                    candidateWords = windowWords;
                }
            }

            // Se o progresso atingiu o final do vídeo (>= 96%), fixa estritamente na última palavra do refrão
            if (progressRatio >= 0.96) {
                const finalWord = candidateWords[candidateWords.length - 1];
                activeWord = finalWord.text;
                const finalIdx = candidateWords.indexOf(finalWord);
                prevWord = finalIdx > 0 ? candidateWords[finalIdx - 1].text : null;
                nextWord = null;
                wordFraction = 1.0;
            } else {
                // Localiza a palavra ativa no tempo exato atual
                const activeIdx = candidateWords.findIndex((w, idx) => {
                    const start = Number(w.start || 0);
                    const end = Number(w.end || 0);
                    const nextW = candidateWords[idx + 1];
                    const nextStart = nextW ? Number(nextW.start || 0) : end;
                    const gap = nextStart - end;
                    const effectiveEnd = (gap >= 0 && gap < 0.35) ? nextStart : (end + 0.08);
                    return currentTime >= (start - 0.05) && currentTime < effectiveEnd;
                });

                if (activeIdx !== -1) {
                    const w = candidateWords[activeIdx];
                    activeWord = w.text;
                    prevWord = activeIdx > 0 ? candidateWords[activeIdx - 1].text : null;
                    nextWord = activeIdx < candidateWords.length - 1 ? candidateWords[activeIdx + 1].text : null;
                    const wDur = Math.max(0.01, (w.end - w.start));
                    wordFraction = Math.min(1, Math.max(0, (currentTime - w.start) / wDur));
                } else {
                    // Palavras cantadas até o momento atual dentro do corte
                    const wordsUpToNow = candidateWords.filter(w => Number(w.start || 0) <= currentTime + 0.35);
                    if (wordsUpToNow.length > 0) {
                        const lastW = wordsUpToNow[wordsUpToNow.length - 1];
                        activeWord = lastW.text;
                        const idx = candidateWords.indexOf(lastW);
                        prevWord = idx > 0 ? candidateWords[idx - 1].text : null;
                        nextWord = idx < candidateWords.length - 1 ? candidateWords[idx + 1].text : null;
                        wordFraction = 1.0;
                    } else {
                        // Antes do início da primeira palavra do refrão (ex: primeiro segundo instrumental),
                        // antecipa como preview a primeira palavra do refrão (nunca de um verso anterior!)
                        activeWord = candidateWords[0].text;
                        nextWord = candidateWords[1]?.text || null;
                        prevWord = null;
                        wordFraction = 0;
                    }
                }
            }
        }
    }

    // Fallback: se não tiver transcrição com timestamps, distribui uniformemente pelo corte
    if (!activeWord) {
        const cleanText = (lyricsText || '')
            .replace(/\[refrão\]/gi, '')
            .replace(/\(refrão\)/gi, '')
            .trim();
        const rawPhrases = cleanText.split('\n').map(l => l.trim()).filter(Boolean);
        const allWords = [];
        rawPhrases.forEach(phrase => {
            phrase.split(/\s+/).filter(Boolean).forEach(w => allWords.push(w));
        });

        if (allWords.length > 0) {
            const clampedProgress = Math.min(1.0, Math.max(0, progressRatio));
            const activeWordIdx = Math.min(allWords.length - 1, Math.floor(clampedProgress * allWords.length));
            activeWord = allWords[activeWordIdx];
            prevWord = activeWordIdx > 0 ? allWords[activeWordIdx - 1] : null;
            nextWord = activeWordIdx < allWords.length - 1 ? allWords[activeWordIdx + 1] : null;
            wordFraction = (clampedProgress * allWords.length) - activeWordIdx;
        }
    }

    if (!activeWord) {
        ctx.restore();
        return null;
    }

    const fontWord = `900 ${Math.round(fontSize * 1.3)}px 'Montserrat', sans-serif`;
    const fontSubWord = `600 ${Math.round(fontSize * 0.78)}px 'Montserrat', sans-serif`;

    // Micro-flash: pulso de escala maior no início da palavra, amortece até o fim
    const pulseScale = 1.0 + 0.08 * Math.pow(Math.max(0, 1 - wordFraction * 3), 2);

    // Renderiza palavra anterior (acima, atenuada)
    if (prevWord) {
        ctx.save();
        ctx.font = fontSubWord;
        ctx.fillStyle = 'rgba(255,255,255,0.25)';
        ctx.fillText(prevWord, originX, originY - Math.round(fontSize * 1.5));
        ctx.restore();
    }

    // Renderiza a palavra ativa (centro, destaque máximo com glow do tema)
    ctx.save();
    ctx.font = fontWord;
    ctx.translate(originX, originY);
    ctx.scale(pulseScale, pulseScale);
    ctx.shadowColor = activeTheme.glow;
    ctx.shadowBlur = 30;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(activeWord, 0, 0);
    // Segunda passagem para intensificar o glow
    ctx.shadowBlur = 18;
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.fillText(activeWord, 0, 0);
    ctx.restore();

    // Renderiza a próxima palavra (abaixo, atenuada como antecipação)
    if (nextWord) {
        ctx.save();
        ctx.font = fontSubWord;
        ctx.fillStyle = 'rgba(255,255,255,0.25)';
        ctx.fillText(nextWord, originX, originY + Math.round(fontSize * 1.5));
        ctx.restore();
    }

    // Largura real da palavra ativa para o bounding box
    ctx.font = fontWord;
    const activeWordWidth = ctx.measureText(activeWord).width * pulseScale;
    const boxWidth = Math.max(120, Math.min(canvasWidth * 0.80, activeWordWidth + 64));
    const boxHeight = Math.round(fontSize * 1.3 * 1.4);

    ctx.restore();

    return {
        id: 'lyrics',
        type: 'lyrics',
        x: originX - boxWidth / 2,
        y: originY - boxHeight / 2,
        cx: originX,
        cy: originY,
        width: boxWidth,
        height: boxHeight,
    };
};

/**
 * Renderiza um quadro individual de vídeo (Frame) no Canvas
 */
export const renderVideoCanvasFrame = async (canvas, {
    format = '1:1',
    positionTemplateId = 'classico',
    templateId = null,
    coverImage = null,
    logoImage = null,
    music = {},
    composers = [],
    composerImages = {},
    activeHighlightId = null,
    activeHighlightName = null,
    baseHighlightId = null,
    baseHighlightName = null,
    titlePosition = 'top-left',
    titleScale = 1.0,
    composersScale = 1.0,
    secondaryScaleRatio = 0.60,
    customTitle = null,
    customSubtitle = null,
    logoAlign = 'right',
    customPositions = {},
    filters = {},
    currentTime = 0,
    audioStartTime = 0,
    clipDuration = 15,
    beatIntensity = 0,
    bgSpeed = 1.0,
    bgZoom = 1.0,
    bgPanX = 0,
    bgPanY = 0,
    theme = null,
    showProgressBar = true,
    progressBarOrientation = 'horizontal',
    progressBarDirection = 'crescente',
    progressRatio = 0,
    showLyrics = false,
    lyricsMode = 'por_frase',
    lyricsText = null,
    timedLyrics = null,
    lyricsFontSize = 28,
    showEqualizer = false,
    magneticGuides = [],
    isStatic = false,
    isPromoter = false,
    hideComposerPhoto = false,
    hideComposerUrl = false,
}) => {
    if (!canvas) return null;

    if (isStatic) {
        currentTime = 0;
        beatIntensity = 0;
        bgSpeed = 0;
        showEqualizer = false;
        showProgressBar = false;
    }

    const normFormat = normalizeFormat(format);
    const config = FORMAT_CONFIGS[normFormat] || FORMAT_CONFIGS['1:1'];
    const { width, height } = config;

    if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
    }

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return null;

    const activeTheme = theme || THEME_PRESETS[0];

    ctx.clearRect(0, 0, width, height);

    // 1. Fundo Animado ou Estático (Estilo Vitrola com Pan e Escala)
    drawAnimatedCoverBackground(ctx, coverImage, width, height, currentTime, bgSpeed, filters, isStatic, bgZoom, bgPanX, bgPanY);

    // Pre-estimativa da posição da logo para cálculo do título
    let estimatedLogoBox = null;
    if (logoImage) {
        const isLandscape = width > height;
        const logoRatio = isLandscape ? (0.30 * 0.75) : 0.30;
        const marginX = width * 0.10;
        const marginY = height * 0.10;
        const logoW = width * logoRatio;
        const aspectRatio = logoImage.width ? (logoImage.height / logoImage.width) : 0.16;
        const logoH = logoW * aspectRatio;
        const leftX = marginX;
        const centerX = (width - logoW) / 2;
        const rightX = width - marginX - logoW;

        const customLogoPos = customPositions['logo'] || null;
        let lx, ly = marginY;
        if (customLogoPos && typeof customLogoPos.x === 'number') {
            lx = Math.max(0, Math.min(width - logoW, customLogoPos.x));
            ly = typeof customLogoPos.y === 'number'
                ? Math.max(0, Math.min(height - logoH, customLogoPos.y))
                : marginY;
        } else {
            lx = logoAlign === 'left' ? leftX : (logoAlign === 'center' ? centerX : rightX);
        }
        estimatedLogoBox = {
            id: 'logo',
            type: 'logo',
            x: lx,
            y: ly,
            width: logoW,
            height: logoH,
            protectedMargin: 30,
        };
    }

    // 2. Título com Sunset Brush e Pincelada no Tema
    const displayTitle = customTitle || music.title || 'Título da Música';
    const displaySubtitle = customSubtitle || music.genre_name || 'Música Brasileira';
    const titleCustomPos = customPositions['title'] || null;
    const titleBox = drawAnimatedSunsetBrushTitle(
        ctx,
        displayTitle,
        displaySubtitle,
        width,
        titlePosition,
        titleScale,
        titleCustomPos,
        estimatedLogoBox,
        height,
        currentTime,
        beatIntensity,
        activeTheme
    );

    // 3. Compositores e Slots Animados
    const isPromoterVideo = Boolean(isPromoter || (hideComposerPhoto && hideComposerUrl) || activeHighlightId === 'promoter');
    const rawComps = isPromoterVideo ? [] : (composers && composers.length > 0 ? composers : (music.enriched_composers || []));
    const compsWithFlags = rawComps.map(c => {
        let isCurrent = false;
        if (activeHighlightId && c.id && String(c.id) === String(activeHighlightId)) {
            isCurrent = true;
        } else if (activeHighlightName && (c.name?.toLowerCase() === activeHighlightName?.toLowerCase())) {
            isCurrent = true;
        } else if (!activeHighlightId && !activeHighlightName) {
            isCurrent = !!c.is_current_user;
        }
        return { ...c, is_current_user: isCurrent };
    });

    const calculatedSlots = calculateComposerCoordinates({
        composers: compsWithFlags,
        format: normFormat,
        templateId: positionTemplateId || templateId || 'classico',
        secondaryScaleRatio: (secondaryScaleRatio !== undefined ? secondaryScaleRatio : 0.60),
        composersScale,
        customPositions,
        canvasWidth: width,
        canvasHeight: height,
        baseHighlightId,
        baseHighlightName,
        activeHighlightId,
        activeHighlightName,
        titlePosition,
        titleScale,
        showLogo: true,
        logoAlign,
        theme: activeTheme,
    });

    const renderedComposerBoxes = [];

    calculatedSlots.forEach((slot) => {
        const comp = slot.comp;
        const img = (comp.id ? (composerImages[comp.id] || composerImages[String(comp.id)]) : null)
            || (comp.name ? (composerImages[comp.name] || composerImages[String(comp.name).trim()]) : null)
            || null;

        const isHighlighted = !!(slot.isHighlighted ?? slot.isHighlight ?? false);

        const box = drawAnimatedComposerBlock(
            ctx,
            comp,
            img,
            slot.cx,
            slot.cy,
            slot.radius,
            isHighlighted,
            slot.slotIndex,
            currentTime,
            beatIntensity,
            activeTheme,
            slot.textScale || 1.0
        );

        if (box) {
            box.slotKey = slot.slotKey;
            box.slotIndex = slot.slotIndex;
            renderedComposerBoxes.push(box);
        }
    });

    // 4. Letra do Refrão Sincronizada (Opcional - obrigatório para promoter)
    let lyricsBox = null;
    let actualTimedLyrics = timedLyrics;
    if (!actualTimedLyrics && music) {
        let meta = music.metadata;
        if (typeof meta === 'string') {
            try { meta = JSON.parse(meta); } catch (_) { meta = {}; }
        }
        meta = meta || {};
        let tx = meta.transcription || meta.transcription_data || music.transcription || music.transcription_data || null;
        if (typeof tx === 'string') {
            try { tx = JSON.parse(tx); } catch (_) { tx = null; }
        }
        if (Array.isArray(tx) && tx.length > 0) {
            actualTimedLyrics = tx;
        }
    }

    const actualShowLyrics = isPromoterVideo ? true : Boolean(showLyrics);
    const finalLyricsText = lyricsText || music?.lyrics || (music?.metadata?.lyrics) || '';

    if (actualShowLyrics && (finalLyricsText || (actualTimedLyrics && actualTimedLyrics.length > 0))) {
        const lyricsCustomPos = customPositions['lyrics'] || null;
        lyricsBox = drawAnimatedLyrics(
            ctx,
            finalLyricsText,
            lyricsMode,
            progressRatio,
            width,
            height,
            lyricsCustomPos,
            activeTheme,
            titleScale,
            lyricsFontSize,
            actualTimedLyrics,
            currentTime,
            audioStartTime,
            clipDuration,
            isPromoterVideo
        );
    }

    // 5. Barra de Progresso Minimalista com Bolinha na Cor do Tema (Opcional)
    let progressBarBox = null;
    if (showProgressBar) {
        const progressCustomPos = customPositions['progressBar'] || null;
        progressBarBox = drawAnimatedProgressBar(
            ctx,
            progressRatio,
            width,
            height,
            progressCustomPos,
            progressBarOrientation,
            activeTheme,
            false,
            progressBarDirection
        );
    }

    // 6. Equalizador Sonoro / Ondas Reativas à Batida (Inspirado no Hitmaker)
    let equalizerBox = null;
    if (showEqualizer) {
        const equalizerCustomPos = customPositions['equalizer'] || null;
        equalizerBox = drawAnimatedEqualizerBars(
            ctx,
            width,
            height,
            equalizerCustomPos,
            activeTheme,
            beatIntensity,
            currentTime
        );
    }

    // 7. Logo Oficial com animação periódica idêntica à plataforma (RESTRIÇÃO CRÍTICA: Desenhada por ÚLTIMO para que NADA fique por cima)
    let logoBox = null;
    if (logoImage) {
        const logoCustomPos = customPositions['logo'] || null;
        logoBox = drawAnimatedLogo(ctx, logoImage, width, height, logoAlign, logoCustomPos, currentTime);
    }

    // 8. Guias magnéticas de snapping e alinhamento (desenhadas durante o drag & drop)
    if (magneticGuides && magneticGuides.length > 0) {
        drawMagneticGuides(ctx, magneticGuides, width, height);
    }

    return {
        width,
        height,
        logoBox,
        titleBox,
        composers: renderedComposerBoxes,
        progressBarBox,
        lyricsBox,
        equalizerBox,
    };
};

/**
 * Renderiza linhas guias magnéticas de snapping e alinhamento no Canvas
 */
export const drawMagneticGuides = (ctx, guides, canvasWidth, canvasHeight) => {
    if (!guides || guides.length === 0) return;

    ctx.save();
    ctx.strokeStyle = '#38bdf8'; // Ciano neon vibrante
    ctx.lineWidth = 1.8;
    ctx.setLineDash([6, 6]);
    ctx.shadowColor = 'rgba(56, 189, 248, 0.85)';
    ctx.shadowBlur = 8;

    guides.forEach(g => {
        ctx.beginPath();
        if (g.type === 'vertical') {
            ctx.moveTo(g.x, 0);
            ctx.lineTo(g.x, canvasHeight);
        } else if (g.type === 'horizontal') {
            ctx.moveTo(0, g.y);
            ctx.lineTo(canvasWidth, g.y);
        }
        ctx.stroke();
    });

    ctx.restore();
};

export {
    getCustomTemplates,
    getCustomTemplateById,
    saveCustomTemplate,
    deleteCustomTemplate,
    applyCustomTemplateToFormat,
    ALL_FORMATS,
} from './CustomTemplateManager.js';


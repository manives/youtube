import React from 'react';

/**
 * Renderiza uma miniatura esquemática dinâmica e proporcional em SVG
 * representando com precisão o posicionamento de cada elemento do template
 * com área representativa do vídeo ampla e visualmente confortável.
 */
export default function TemplateCardThumbnail({
    snapshot = null,
    template = null,
    format = '1:1',
    isActive = false,
    className = 'w-full h-16 sm:h-20 transition-transform group-hover:scale-105',
    type = 'image',
}) {
    const strokeColor = isActive ? '#c084fc' : '#64748b';
    const fillColor = isActive ? '#a855f7' : '#475569';
    const highlightColor = isActive ? '#ec4899' : '#e2e8f0';
    const logoColor = isActive ? '#93c5fd' : '#94a3b8';
    const videoColor = isActive ? '#38bdf8' : '#38bdf8aa';

    // Determina o snapshot do formato solicitado
    const activeSnapshot = snapshot
        || template?.previewSnapshot?.[format]
        || template?.previewSnapshot?.['1:1']
        || null;

    // Dimensões relativas da moldura do canvas de acordo com o aspect ratio dentro de viewBox 0 0 96 64
    let frame = { x: 20, y: 4, w: 56, h: 56, rx: 4 }; // 1:1 Feed Quadrado (56x56)
    if (format === '4:5') {
        frame = { x: 24.8, y: 3, w: 46.4, h: 58, rx: 4 }; // 4:5 Retrato (46.4x58)
    } else if (format === '9:16') {
        frame = { x: 31.7, y: 3, w: 32.6, h: 58, rx: 4 }; // 9:16 Story/Reels (32.6x58)
    } else if (format === '16:9') {
        frame = { x: 5, y: 7.8, w: 86, h: 48.4, rx: 4 }; // 16:9 Paisagem (86x48.4)
    }

    if (!activeSnapshot) {
        return (
            <svg viewBox="0 0 96 64" className={className}>
                {/* Contorno e Fundo da Área Representativa do Vídeo */}
                <rect
                    x={frame.x}
                    y={frame.y}
                    width={frame.w}
                    height={frame.h}
                    rx={frame.rx}
                    fill={isActive ? 'rgba(168, 85, 247, 0.16)' : 'rgba(15, 23, 42, 0.85)'}
                    stroke={strokeColor}
                    strokeWidth={isActive ? '1.5' : '1.1'}
                    strokeDasharray={isActive ? 'none' : '2.5 2'}
                    opacity={isActive ? 0.95 : 0.65}
                />
                <circle cx={frame.x + frame.w / 2} cy={frame.y + frame.h / 2} r="5.5" fill={fillColor} opacity="0.6" />
            </svg>
        );
    }

    const fx = frame.x;
    const fy = frame.y;
    const fw = frame.w;
    const fh = frame.h;

    // 1. Título
    const t = activeSnapshot.title;
    const titleRect = t ? {
        x: fx + Math.max(0.04, Math.min(0.96 - (t.w || 0.35), t.x)) * fw,
        y: fy + Math.max(0.04, Math.min(0.96 - (t.h || 0.08), t.y)) * fh,
        w: Math.max(10, Math.min(fw * 0.75, (t.w || 0.38) * fw)),
        h: Math.max(2.6, Math.min(fh * 0.14, (t.h || 0.08) * fh)),
    } : null;

    // 2. Logo
    const l = activeSnapshot.logo;
    const logoRect = l ? {
        x: fx + Math.max(0.04, Math.min(0.96 - (l.w || 0.20), l.x)) * fw,
        y: fy + Math.max(0.04, Math.min(0.96 - (l.h || 0.06), l.y)) * fh,
        w: Math.max(7, Math.min(fw * 0.40, (l.w || 0.22) * fw)),
        h: Math.max(2.0, Math.min(fh * 0.10, (l.h || 0.05) * fh)),
    } : null;

    // 3. Destaque
    const hi = activeSnapshot.highlight;
    const hiCircle = hi ? {
        cx: fx + Math.max(0.08, Math.min(0.92, hi.cx)) * fw,
        cy: fy + Math.max(0.08, Math.min(0.92, hi.cy)) * fh,
        r: Math.max(3.8, Math.min(fh * 0.18, (hi.r || 0.11) * Math.min(fw, fh) * 1.25)),
    } : null;

    // 4. Secundários
    const secondaries = (activeSnapshot.secondary || []).slice(0, 8).map((sec, idx) => ({
        key: idx,
        cx: fx + Math.max(0.06, Math.min(0.94, sec.cx)) * fw,
        cy: fy + Math.max(0.06, Math.min(0.94, sec.cy)) * fh,
        r: Math.max(2.4, Math.min(fh * 0.13, (sec.r || 0.06) * Math.min(fw, fh) * 1.15)),
    }));

    // 5. Elementos de vídeo
    const isVideo = type === 'video' || template?.type === 'video' || !!activeSnapshot.progressBar;
    const pb = activeSnapshot.progressBar;
    const pbRect = (isVideo && pb) ? {
        x: fx + Math.max(0.04, Math.min(0.92, pb.x)) * fw,
        y: fy + Math.max(0.04, Math.min(0.96, pb.y)) * fh,
        w: Math.max(14, Math.min(fw * 0.92, (pb.w || 0.85) * fw)),
        h: 2.0,
    } : null;

    const lyrics = activeSnapshot.lyrics;
    const lyricsLine = (isVideo && lyrics) ? {
        x1: fx + Math.max(0.08, Math.min(0.92, (lyrics.x || 0.5) - 0.20)) * fw,
        x2: fx + Math.max(0.08, Math.min(0.92, (lyrics.x || 0.5) + 0.20)) * fw,
        y: fy + Math.max(0.08, Math.min(0.95, lyrics.y || 0.70)) * fh,
    } : null;

    const eq = activeSnapshot.equalizer;
    const eqX = (isVideo && eq) ? fx + Math.max(0.08, Math.min(0.92, eq.cx || eq.x || 0.5)) * fw : null;
    const eqY = (isVideo && eq) ? fy + Math.max(0.08, Math.min(0.92, eq.cy || eq.y || 0.4)) * fh : null;

    return (
        <svg viewBox="0 0 96 64" className={className}>
            {/* Contorno e Fundo da Área Representativa do Vídeo */}
            <rect
                x={frame.x}
                y={frame.y}
                width={frame.w}
                height={frame.h}
                rx={frame.rx}
                fill={isActive ? 'rgba(147, 51, 234, 0.18)' : 'rgba(15, 23, 42, 0.85)'}
                stroke={strokeColor}
                strokeWidth={isActive ? '1.5' : '1.1'}
                strokeDasharray={isActive ? 'none' : '2.5 2'}
                opacity={isActive ? 0.95 : 0.65}
            />

            {/* Logo */}
            {logoRect && (
                <rect
                    x={logoRect.x}
                    y={logoRect.y}
                    width={logoRect.w}
                    height={logoRect.h}
                    rx="1"
                    fill={logoColor}
                    opacity="0.8"
                />
            )}

            {/* Título */}
            {titleRect && (
                <rect
                    x={titleRect.x}
                    y={titleRect.y}
                    width={titleRect.w}
                    height={titleRect.h}
                    rx="1.2"
                    fill={fillColor}
                    opacity="0.9"
                />
            )}

            {/* Coautores Secundários */}
            {secondaries.map(sec => (
                <circle
                    key={sec.key}
                    cx={sec.cx}
                    cy={sec.cy}
                    r={sec.r}
                    fill={fillColor}
                    opacity="0.88"
                />
            ))}

            {/* Compositor Principal em Destaque */}
            {hiCircle && (
                <circle
                    cx={hiCircle.cx}
                    cy={hiCircle.cy}
                    r={hiCircle.r}
                    fill={highlightColor}
                    stroke={isActive ? '#c084fc' : '#94a3b8'}
                    strokeWidth="1.0"
                />
            )}

            {/* Elementos Exclusivos de Vídeo */}
            {pbRect && (
                <rect
                    x={pbRect.x}
                    y={pbRect.y}
                    width={pbRect.w}
                    height={pbRect.h}
                    rx="1.0"
                    fill="#ec4899"
                    opacity="0.9"
                />
            )}

            {lyricsLine && (
                <line
                    x1={lyricsLine.x1}
                    y1={lyricsLine.y}
                    x2={lyricsLine.x2}
                    y2={lyricsLine.y}
                    stroke={videoColor}
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    strokeDasharray="2.5 2"
                    opacity="0.85"
                />
            )}

            {eqX !== null && eqY !== null && (
                <g opacity="0.85">
                    <line x1={eqX - 3.5} y1={eqY + 3} x2={eqX - 3.5} y2={eqY - 3} stroke="#fbbf24" strokeWidth="1.2" strokeLinecap="round" />
                    <line x1={eqX} y1={eqY + 5} x2={eqX} y2={eqY - 5} stroke="#fbbf24" strokeWidth="1.2" strokeLinecap="round" />
                    <line x1={eqX + 3.5} y1={eqY + 2} x2={eqX + 3.5} y2={eqY - 2} stroke="#fbbf24" strokeWidth="1.2" strokeLinecap="round" />
                </g>
            )}
        </svg>
    );
}

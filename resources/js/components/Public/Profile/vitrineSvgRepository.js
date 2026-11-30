/**
 * vitrineSvgRepository.js
 * 
 * Leitor e extrator dinâmico do repositório de elementos vetoriais (background-base-vitrine.svg).
 * Permite que o arquivo SVG funcione como um catálogo aberto de ativos: qualquer novo elemento
 * (ícone, símbolo, onda, fita ou partícula) adicionado ao SVG é automaticamente descoberto,
 * extraído, centralizado e incorporado à composição procedural dos backgrounds da vitrine.
 */

import { useState, useEffect } from 'react';

// Cache em memória para evitar requisições repetidas após o primeiro carregamento
let cachedRepository = null;
let fetchPromise = null;

/**
 * Calcula a bounding box (minX, maxX, minY, maxY, centro e dimensões)
 * analisando os comandos do path SVG
 */
export function getBBoxFromPathData(pathString) {
    if (!pathString) return null;
    const tokens = pathString.match(/[a-df-z]|[-+]?(?:\d*\.\d+|\d+)(?:[eE][-+]?\d+)?/gi);
    if (!tokens || tokens.length < 2) return null;

    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    let curX = 0, curY = 0;
    let i = 0;
    let cmd = '';

    while (i < tokens.length) {
        const tok = tokens[i];
        if (/^[a-df-z]$/i.test(tok)) {
            cmd = tok;
            i++;
            continue;
        }

        if (cmd === 'M' || cmd === 'L' || cmd === 'T') {
            curX = parseFloat(tok);
            curY = parseFloat(tokens[i + 1]);
            i += 2;
        } else if (cmd === 'm' || cmd === 'l' || cmd === 't') {
            curX += parseFloat(tok);
            curY += parseFloat(tokens[i + 1]);
            i += 2;
        } else if (cmd === 'H') {
            curX = parseFloat(tok);
            i += 1;
        } else if (cmd === 'h') {
            curX += parseFloat(tok);
            i += 1;
        } else if (cmd === 'V') {
            curY = parseFloat(tok);
            i += 1;
        } else if (cmd === 'v') {
            curY += parseFloat(tok);
            i += 1;
        } else if (cmd === 'C') {
            const x1 = parseFloat(tokens[i]), y1 = parseFloat(tokens[i + 1]);
            const x2 = parseFloat(tokens[i + 2]), y2 = parseFloat(tokens[i + 3]);
            curX = parseFloat(tokens[i + 4]);
            curY = parseFloat(tokens[i + 5]);
            minX = Math.min(minX, x1, x2);
            maxX = Math.max(maxX, x1, x2);
            minY = Math.min(minY, y1, y2);
            maxY = Math.max(maxY, y1, y2);
            i += 6;
        } else if (cmd === 'S' || cmd === 'Q') {
            curX = parseFloat(tokens[i + 2]);
            curY = parseFloat(tokens[i + 3]);
            i += 4;
        } else if (cmd === 'Z' || cmd === 'z') {
            i++;
            continue;
        } else {
            i++;
            continue;
        }

        minX = Math.min(minX, curX);
        maxX = Math.max(maxX, curX);
        minY = Math.min(minY, curY);
        maxY = Math.max(maxY, curY);
    }

    if (!isFinite(minX)) return null;
    return {
        minX,
        maxX,
        minY,
        maxY,
        width: maxX - minX,
        height: maxY - minY,
        cx: (minX + maxX) / 2,
        cy: (minY + maxY) / 2
    };
}

/**
 * Analisa o conteúdo bruto do SVG e extrai os elementos categorizados
 */
export function parseSvgRepositoryContent(svgText) {
    if (!svgText) return null;

    // 1. Extrai conteúdo de <defs>
    const defsMatch = svgText.match(/<defs>([\s\S]*?)<\/defs>/i);
    const rawDefs = defsMatch ? defsMatch[1] : '';

    // 2. Remove <defs> para extração dos elementos gráficos
    const withoutDefs = svgText.replace(/<defs>[\s\S]*?<\/defs>/gi, '');

    // 3. Extrai todos os grupos <g>...</g>
    const groups = [];
    const groupRegex = /<g\b([^>]*)>([\s\S]*?)<\/g>/gi;
    let gm;
    while ((gm = groupRegex.exec(withoutDefs)) !== null) {
        const attrs = gm[1] || '';
        const inner = gm[2] || '';

        // Ignora a marca d'água / logotipo institucional se presente
        if (
            inner.includes('C69.9532 157.034') ||
            inner.includes('127.112 157.034') ||
            attrs.includes('logo') ||
            attrs.includes('branding')
        ) {
            continue;
        }

        groups.push({ attrs, inner, raw: gm[0] });
    }

    // 4. Extrai paths isolados fora de grupos
    const rootPaths = [];
    const withoutGroups = withoutDefs.replace(/<g\b[\s\S]*?<\/g>/gi, '');
    const pathRegex = /<path\s+([^>]+)\/?>/gi;
    let pm;
    while ((pm = pathRegex.exec(withoutGroups)) !== null) {
        const dMatch = pm[1].match(/d="([^"]+)"/i);
        if (dMatch) {
            rootPaths.push({
                raw: pm[0],
                attrs: pm[1],
                d: dMatch[1]
            });
        }
    }

    // Categorias do repositório
    const symbols = [];
    const waves = [];
    const ribbons = [];
    const particles = [];
    const equalizerBars = [];

    // Processa os grupos
    groups.forEach((g, idx) => {
        const dMatches = [...g.inner.matchAll(/d="([^"]+)"/gi)];
        const allD = dMatches.map(m => m[1]).join(' ');
        const bbox = getBBoxFromPathData(allD);
        if (!bbox) return;

        // Fitas volumétricas (largas com gradiente)
        if (
            g.inner.includes('paint2_linear') ||
            g.attrs.includes('ribbon') ||
            (bbox.width > 1200 && bbox.height > 120 && g.inner.includes('fill='))
        ) {
            ribbons.push({ id: `repo_ribbon_${idx}`, inner: g.inner, bbox });
        }
        // Ondas sinuosas longas
        else if (bbox.width > 1000) {
            waves.push({ id: `repo_wave_${idx}`, inner: g.inner, bbox });
        }
        // Partículas bokeh
        else if (bbox.width <= 14 && bbox.height <= 14) {
            particles.push({ id: `repo_pt_${idx}`, cx: bbox.cx, cy: bbox.cy });
        }
        // Símbolo musical / ícone (qualquer elemento discreto adicionado)
        else {
            const cleanInner = g.inner
                .replace(/fill="white"/gi, 'fill="currentColor"')
                .replace(/stroke="white"/gi, 'stroke="currentColor"');

            const idMatch = g.attrs.match(/id="([^"]+)"/i);
            const customId = idMatch ? idMatch[1] : `repo_sym_${symbols.length + 1}`;

            symbols.push({
                id: customId,
                inner: cleanInner,
                bbox,
                cx: bbox.cx,
                cy: bbox.cy,
                width: bbox.width,
                height: bbox.height
            });
        }
    });

    // Processa paths soltos
    rootPaths.forEach((rp, idx) => {
        const bbox = getBBoxFromPathData(rp.d);
        if (!bbox) return;

        if (rp.d.includes('V') && bbox.width <= 5 && bbox.height >= 25) {
            equalizerBars.push({ d: rp.d, bbox });
        } else if (bbox.width > 1000) {
            waves.push({ id: `repo_root_wave_${idx}`, d: rp.d, bbox });
        } else if (bbox.width <= 12 && bbox.height <= 12) {
            particles.push({ id: `repo_root_pt_${idx}`, cx: bbox.cx, cy: bbox.cy });
        }
    });

    return {
        defs: rawDefs,
        symbols,
        waves,
        ribbons,
        particles,
        equalizerBars,
        isLoaded: true
    };
}

/**
 * Hook para carregar e obter dinamicamente os elementos do SVG
 */
export function useVitrineSvgRepository(svgUrl = '/images/background-base-vitrine.svg') {
    const [repository, setRepository] = useState(() => cachedRepository);

    useEffect(() => {
        if (cachedRepository) {
            setRepository(cachedRepository);
            return;
        }

        if (!fetchPromise) {
            fetchPromise = fetch(`${svgUrl}?v=${Date.now()}`)
                .then(res => {
                    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
                    return res.text();
                })
                .then(svgText => {
                    const parsed = parseSvgRepositoryContent(svgText);
                    cachedRepository = parsed;
                    return parsed;
                })
                .catch(err => {
                    console.warn('[VitrineSvgRepository] Falha ao carregar SVG dinâmico:', err);
                    return null;
                });
        }

        fetchPromise.then(parsed => {
            if (parsed) {
                setRepository(parsed);
            }
        });
    }, [svgUrl]);

    return repository;
}

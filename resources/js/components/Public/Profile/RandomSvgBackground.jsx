import React, { useState, useMemo } from 'react';

/**
 * Catálogo de arquivos SVG autônomos por diretório em /images/vitrine/
 */
const LINHAS_LIST = [
    '/images/vitrine/linhas/background-vitrine-25.svg',
    '/images/vitrine/linhas/background-vitrine-26.svg',
    '/images/vitrine/linhas/background-vitrine-27.svg',
    '/images/vitrine/linhas/background-vitrine-28.svg',
    '/images/vitrine/linhas/background-vitrine-29.svg',
    '/images/vitrine/linhas/background-vitrine-30.svg',
    '/images/vitrine/linhas/background-vitrine-31.svg',
    '/images/vitrine/linhas/background-vitrine-32.svg',
];

const OUTROS_LIST = [
    '/images/vitrine/outros/background-vitrine-1.svg',
    '/images/vitrine/outros/background-vitrine-2.svg',
    '/images/vitrine/outros/background-vitrine-3.svg',
    '/images/vitrine/outros/background-vitrine-4.svg',
    '/images/vitrine/outros/background-vitrine-5.svg',
    '/images/vitrine/outros/background-vitrine-6.svg',
];

const SIMBOLOS_MUSICAIS_LIST = [
    '/images/vitrine/simbolos-musicais/background-vitrine-7.svg',
    '/images/vitrine/simbolos-musicais/background-vitrine-8.svg',
    '/images/vitrine/simbolos-musicais/background-vitrine-9.svg',
    '/images/vitrine/simbolos-musicais/background-vitrine-10.svg',
    '/images/vitrine/simbolos-musicais/background-vitrine-11.svg',
    '/images/vitrine/simbolos-musicais/background-vitrine-12.svg',
    '/images/vitrine/simbolos-musicais/background-vitrine-13.svg',
    '/images/vitrine/simbolos-musicais/background-vitrine-14.svg',
    '/images/vitrine/simbolos-musicais/background-vitrine-15.svg',
    '/images/vitrine/simbolos-musicais/background-vitrine-16.svg',
    '/images/vitrine/simbolos-musicais/background-vitrine-17.svg',
    '/images/vitrine/simbolos-musicais/background-vitrine-18.svg',
    '/images/vitrine/simbolos-musicais/background-vitrine-19.svg',
    '/images/vitrine/simbolos-musicais/background-vitrine-20.svg',
    '/images/vitrine/simbolos-musicais/background-vitrine-21.svg',
    '/images/vitrine/simbolos-musicais/background-vitrine-22.svg',
    '/images/vitrine/simbolos-musicais/background-vitrine-23.svg',
    '/images/vitrine/simbolos-musicais/background-vitrine-24.svg',
];

const COWBOYS_LIST = [
    '/images/vitrine/cowboys/cowboy_1.svg',
    '/images/vitrine/cowboys/cowboy_2.svg',
    '/images/vitrine/cowboys/cowboy_3.svg',
    '/images/vitrine/cowboys/cowboy_4.svg',
    '/images/vitrine/cowboys/cowboy_5.svg',
    '/images/vitrine/cowboys/cowboy_6.svg',
    '/images/vitrine/cowboys/cowboy_7.svg',
    '/images/vitrine/cowboys/cowboy_8.svg',
    '/images/vitrine/cowboys/cowboy_9.svg',
    '/images/vitrine/cowboys/cowgirl_1.svg',
    '/images/vitrine/cowboys/cowgirl_2.svg',
    '/images/vitrine/cowboys/cowgirl_3.svg',
    '/images/vitrine/cowboys/cowgirl_4.svg',
    '/images/vitrine/cowboys/cowgirl_5.svg',
    '/images/vitrine/cowboys/cowgirl_6.svg',
    '/images/vitrine/cowboys/cowgirl_7.svg',
    '/images/vitrine/cowboys/image 1 (Traced).svg',
    '/images/vitrine/cowboys/image 2 (Traced).svg',
    '/images/vitrine/cowboys/image 2 (Traced)-1.svg',
    '/images/vitrine/cowboys/image 2 (Traced)-2.svg',
    '/images/vitrine/cowboys/image 2 (Traced)-3.svg',
    '/images/vitrine/cowboys/image 2 (Traced)-4.svg',
    '/images/vitrine/cowboys/image 2 (Traced)-5.svg',
    '/images/vitrine/cowboys/image 2 (Traced)-6.svg',
    '/images/vitrine/cowboys/image 2 (Traced)-7.svg',
    '/images/vitrine/cowboys/image 2 (Traced)-8.svg',
    '/images/vitrine/cowboys/image 2 (Traced)-9.svg',
    '/images/vitrine/cowboys/image 2 (Traced)-10.svg',
    '/images/vitrine/cowboys/image 2 (Traced)-11.svg',
    '/images/vitrine/cowboys/image 2 (Traced)-12.svg',
    '/images/vitrine/cowboys/image 2 (Traced)-13.svg',
    '/images/vitrine/cowboys/image 2 (Traced)-14.svg',
    '/images/vitrine/cowboys/image 2 (Traced)-15.svg',
].map(p => encodeURI(p));

/**
 * Gerador pseudo-aleatório baseado em seed (Mulberry32)
 */
function createPRNG(seed) {
    let s = 0;
    if (typeof seed === 'number') {
        s = seed;
    } else if (typeof seed === 'string') {
        for (let i = 0; i < seed.length; i++) {
            s = (s * 31 + seed.charCodeAt(i)) >>> 0;
        }
    } else {
        s = 133742;
    }
    return function() {
        s |= 0;
        s = (s + 0x6D2B79F5) | 0;
        let t = Math.imul(s ^ (s >>> 15), 1 | s);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

/**
 * Filtro de brilho relativamente forte (Multi-tier glow):
 * - Camada 1 (core): brilho nítido e intenso rente ao traçado
 * - Camada 2 (halo): halo luminoso e encorpado de neon
 * - Camada 3 (ambient): difusão atmosférica ampla no espaço escuro
 */
const STRONG_GLOW_FILTER = 'brightness(1.15) drop-shadow(0 0 5px rgba(255, 255, 255, 1)) drop-shadow(0 0 14px rgba(255, 255, 255, 0.85)) drop-shadow(0 0 28px rgba(255, 255, 255, 0.6))';

/**
 * Componente RandomSvgBackground
 * Abordagem conservadora e robusta:
 * 1. Utiliza arquivos SVG autônomos das pastas linhas, outros, simbolos-musicais e cowboys.
 * 2. As linhas repetem horizontalmente (repeat-x) e se sobrepõem formando perspectivas combinadas.
 * 3. Elementos das pastas 'outros' e 'simbolos-musicais' variam em tamanho (15px a 70px para notas)
 *    e opacidade (0.1 a 0.7), com espaçamento arejado ("ar de espaço") e SEM NUNCA SE SOBREPOREM.
 * 4. Aplica brilho relativamente forte às linhas, outros e símbolos musicais.
 * 5. Elemento Cowboy: carregado randomicamente da pasta cowboys/, ocupa 60% da altura do contêiner,
 *    posicionado na parte inferior (esquerda, centro ou direita), preservando opacidade e filtros nativos.
 */
const RandomSvgBackground = ({
    amount = 14,
    seed,
    isLightTheme = false,
    className = '',
    style = {},
    opacity = 1,
    glow = true,
    glowFilter = STRONG_GLOW_FILTER,
    enableCowboy = true
}) => {
    const [mountSeed] = useState(() => Math.floor(Math.random() * 10000000) + 1);
    const effectiveSeed = seed !== undefined && seed !== null ? seed : mountSeed;

    const backgroundComposition = useMemo(() => {
        const rand = createPRNG(effectiveSeed);

        // ==========================================
        // 1. PADRÕES DE LINHAS (PERSPECTIVAS SOBREPOSTAS)
        // ==========================================
        // As linhas repetem horizontalmente e podem se sobrepor para criar perspectivas diferentes
        const lineLayers = [];

        // Sistema 1: Perspectiva superior (ondas combinadas)
        const topBaseY = 22 + (rand() - 0.5) * 8; // ~18% a 26%
        const numLinesTop = 2 + (rand() > 0.5 ? 1 : 0); // 2 a 3 linhas sobrepostas
        const shuffledLinhas1 = [...LINHAS_LIST].sort(() => rand() - 0.5);

        for (let i = 0; i < numLinesTop; i++) {
            const file = shuffledLinhas1[i % shuffledLinhas1.length];
            const height = Math.round(90 + rand() * 70); // 90px a 160px
            const offsetTop = topBaseY + (i * 2.8) + (rand() - 0.5) * 1.5; // leve sobreposição com perspectiva
            const offsetX = Math.round(rand() * 1000);
            const lineOpacity = Number((0.1 + rand() * 0.6).toFixed(2)); // Varia entre 0.1 e 0.7

            lineLayers.push({
                key: `line_top_${i}_${file}`,
                src: file,
                top: offsetTop,
                height,
                offsetX,
                opacity: lineOpacity,
                zIndex: i
            });
        }

        // Sistema 2: Perspectiva inferior (ondas combinadas)
        const botBaseY = 70 + (rand() - 0.5) * 8; // ~66% a 74%
        const numLinesBot = 2 + (rand() > 0.5 ? 1 : 0); // 2 a 3 linhas sobrepostas
        const shuffledLinhas2 = [...LINHAS_LIST].reverse().sort(() => rand() - 0.5);

        for (let i = 0; i < numLinesBot; i++) {
            const file = shuffledLinhas2[i % shuffledLinhas2.length];
            const height = Math.round(90 + rand() * 70);
            const offsetTop = botBaseY + (i * 2.8) + (rand() - 0.5) * 1.5;
            const offsetX = Math.round(rand() * 1000);
            const lineOpacity = Number((0.1 + rand() * 0.6).toFixed(2)); // Varia entre 0.1 e 0.7

            lineLayers.push({
                key: `line_bot_${i}_${file}`,
                src: file,
                top: offsetTop,
                height,
                offsetX,
                opacity: lineOpacity,
                zIndex: i
            });
        }

        // ==========================================
        // 2. ELEMENTOS DA PASTA 'OUTROS' E 'SIMBOLOS-MUSICAIS'
        // ==========================================
        // "todos os elementos devem variar em tamanho e opacidade mas nunca se sobreporem.
        // Sempre tente criar um ar de espaço"
        const placedElements = [];

        // Função de detecção de colisão euclidiana com raio de segurança (ar de espaço)
        const isColliding = (candX, candY, clearancePercent) => {
            return placedElements.some(placed => {
                const dx = (candX - placed.left) * 1.0;
                const dy = (candY - placed.top) * 1.1; // leve ponderação vertical
                const dist = Math.sqrt(dx * dx + dy * dy);
                return dist < (clearancePercent + placed.clearancePercent);
            });
        };

        // A) Adiciona 2 a 3 elementos da pasta 'OUTROS' (órbitas / vinis) em cantos periféricos
        const numOutros = 2 + (rand() > 0.4 ? 1 : 0);
        const shuffledOutros = [...OUTROS_LIST].sort(() => rand() - 0.5);
        const cornerQuadrants = [
            { minX: 6, maxX: 20, minY: 8, maxY: 24 },
            { minX: 80, maxX: 94, minY: 10, maxY: 28 },
            { minX: 6, maxX: 20, minY: 76, maxY: 92 },
            { minX: 80, maxX: 94, minY: 76, maxY: 92 }
        ].sort(() => rand() - 0.5);

        for (let o = 0; o < numOutros && o < cornerQuadrants.length; o++) {
            const quad = cornerQuadrants[o];
            const file = shuffledOutros[o % shuffledOutros.length];
            const width = Math.round(110 + rand() * 110); // 110px a 220px
            const candLeft = quad.minX + rand() * (quad.maxX - quad.minX);
            const candTop = quad.minY + rand() * (quad.maxY - quad.minY);
            const clearancePercent = (width / 16) + 4; // margem de exclusão proporcional ao tamanho

            if (!isColliding(candLeft, candTop, clearancePercent)) {
                placedElements.push({
                    key: `outro_${o}_${file}`,
                    src: file,
                    left: candLeft,
                    top: candTop,
                    width,
                    rotation: (rand() - 0.5) * 36,
                    opacity: Number((0.1 + rand() * 0.6).toFixed(2)), // Varia entre 0.1 e 0.7
                    clearancePercent,
                    zIndex: 2
                });
            }
        }

        // B) Adiciona símbolos musicais (pasta 'SIMBOLOS-MUSICAIS')
        // Tamanhos variam randomicamente entre 15px e 70px
        // Distribuição com ar de espaço sem NUNCA se sobrepor
        const targetNotes = Math.max(7, Math.min(12, amount - placedElements.length));
        const shuffledSimbolos = [...SIMBOLOS_MUSICAIS_LIST].sort(() => rand() - 0.5);

        let noteAttempts = 0;
        const maxNoteAttempts = 300;
        let noteIdx = 0;

        while (noteIdx < targetNotes && noteAttempts < maxNoteAttempts) {
            noteAttempts++;

            // Posições com margens seguras (4% a 96%)
            const candLeft = 5 + rand() * 90;
            const candTop = 5 + rand() * 90;

            // Variação randômica estrita entre 15px e 70px
            const noteSize = Math.round(15 + rand() * 55); // 15px a 70px
            // Folga de segurança proporcional ao tamanho para manter "ar de espaço"
            const clearancePercent = (noteSize / 8.5) + 3.5;

            if (!isColliding(candLeft, candTop, clearancePercent)) {
                const file = shuffledSimbolos[noteIdx % shuffledSimbolos.length];
                const rotation = (rand() - 0.5) * 44;
                const noteOpacity = Number((0.1 + rand() * 0.6).toFixed(2)); // Varia entre 0.1 e 0.7

                placedElements.push({
                    key: `sym_${noteIdx}_${file}`,
                    src: file,
                    left: candLeft,
                    top: candTop,
                    width: noteSize,
                    rotation,
                    opacity: noteOpacity,
                    clearancePercent,
                    zIndex: 3
                });

                noteIdx++;
            }
        }

        // ==========================================
        // 3. ELEMENTO COWBOY (60% DA ALTURA DO CONTAINER, POSIÇÃO INFERIOR)
        // ==========================================
        let cowboyData = null;
        if (enableCowboy && COWBOYS_LIST.length > 0) {
            const cowboyFile = COWBOYS_LIST[Math.floor(rand() * COWBOYS_LIST.length)];
            const alignments = ['left', 'center', 'right'];
            const alignment = alignments[Math.floor(rand() * alignments.length)];

            cowboyData = {
                key: `cowboy_${cowboyFile}`,
                src: cowboyFile,
                alignment
            };
        }

        return {
            lines: lineLayers,
            floatingElements: placedElements,
            cowboy: cowboyData
        };
    }, [effectiveSeed, amount, enableCowboy]);

    return (
        <div
            className={`random-svg-background absolute inset-0 overflow-hidden pointer-events-none select-none z-0 ${className}`}
            style={{
                opacity,
                filter: isLightTheme ? 'invert(0.92) brightness(0.2)' : undefined,
                ...style
            }}
            aria-hidden="true"
        >
            {/* 1. CAMADA DE LINHAS HORIZONTAIS COM PERSPECTIVAS SOBREPOSTAS */}
            {backgroundComposition.lines.map(line => (
                <div
                    key={line.key}
                    className="absolute left-0 w-full pointer-events-none"
                    style={{
                        top: `${line.top}%`,
                        height: `${line.height}px`,
                        transform: 'translateY(-50%) translateZ(0)',
                        backgroundImage: `url('${line.src}')`,
                        backgroundRepeat: 'repeat-x',
                        backgroundPosition: `${line.offsetX}px center`,
                        backgroundSize: `auto ${line.height}px`,
                        opacity: line.opacity,
                        filter: glow ? glowFilter : undefined,
                        zIndex: line.zIndex
                    }}
                    aria-hidden="true"
                />
            ))}

            {/* 2. SÍMBOLOS MUSICAIS E OUTROS (ESPAÇADOS, SEM SOBREPOSIÇÃO, TAMANHOS DE 15px A 70px) */}
            {backgroundComposition.floatingElements.map(el => (
                <img
                    key={el.key}
                    src={el.src}
                    alt=""
                    className="absolute pointer-events-none select-none"
                    style={{
                        position: 'absolute',
                        left: `${el.left}%`,
                        top: `${el.top}%`,
                        width: `${el.width}px`,
                        height: 'auto',
                        transform: `translate(-50%, -50%) rotate(${el.rotation.toFixed(1)}deg) translateZ(0)`,
                        opacity: el.opacity,
                        filter: glow ? glowFilter : undefined,
                        zIndex: el.zIndex
                    }}
                    aria-hidden="true"
                />
            ))}

            {/* 3. ELEMENTO COWBOY (OCUPA 60% DA ALTURA, COLADO DIRETAMENTE NA BASE DA VITRINE) */}
            {backgroundComposition.cowboy && (
                <img
                    key={backgroundComposition.cowboy.key}
                    src={backgroundComposition.cowboy.src}
                    alt=""
                    className="absolute pointer-events-none select-none"
                    style={{
                        position: 'absolute',
                        bottom: 0,
                        height: '60%',
                        width: 'auto',
                        display: 'block',
                        objectFit: 'contain',
                        objectPosition: 'bottom',
                        ...(backgroundComposition.cowboy.alignment === 'left' ? { left: 0 } : {}),
                        ...(backgroundComposition.cowboy.alignment === 'center' ? { left: '50%', transform: 'translateX(-50%)' } : {}),
                        ...(backgroundComposition.cowboy.alignment === 'right' ? { right: 0 } : {}),
                        zIndex: 1
                    }}
                    aria-hidden="true"
                />
            )}
        </div>
    );
};

export default React.memo(RandomSvgBackground);

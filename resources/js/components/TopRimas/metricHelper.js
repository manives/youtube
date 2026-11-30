/**
 * Utilitário de escansão poética em JavaScript (client-side) para contagem de sílabas em tempo real.
 * Aplica regras poéticas em Português: elisão de vogais átonas pós-tônica e sinalefas.
 */

const ZWSP = '\u200B';
const VOGAIS = 'aáàâãeéêiíoóôõuúü';
const VOGAIS_REGEX = new RegExp(`[${VOGAIS}]`, 'i');
const CONSOANTES = 'bcçdfghjklmnpqrstvwxyz';

const isVogalChar = (c) => c && VOGAIS.includes(c.toLowerCase());

/**
 * Restaura a grafia normal de um texto que contenha separação silábica, ligaduras ou marcas poéticas.
 */
export function restaurarGrafiaNormal(texto) {
    if (!texto) return '';
    const linhas = texto.split('\n');

    return linhas.map(linha => {
        if (!linha.includes('/') && !linha.includes('_') && !linha.includes(ZWSP)) {
            return linha
                .replace(/\(([\p{L}\p{M}]+)\)/gu, '$1')
                .replace(/‿/g, ' ')
                .replace(/·/g, '')
                .replace(/(?<=[\p{L}\p{M}])-(?=[\p{L}\p{M}])/gu, '');
        }

        let l = linha.replace(/\(([\p{L}\p{M}]+)\)/gu, '$1');
        l = l.replace(/‿/g, ' ');
        l = l.replace(/_/g, ' ');
        l = l.replace(/(?<=[\p{L}\p{M}])-(?=[\p{L}\p{M}])/gu, '');

        const words = l.split(new RegExp(`\\s*\\/\\s*${ZWSP}|${ZWSP}`, 'g'));
        const cleaned = words.map(w => w.replace(/\s*\/\s*/g, '').trim());
        return cleaned.filter(w => w !== '').join(' ');
    }).join('\n');
}

/**
 * Separa uma palavra em sílabas gramaticais com base nas regras fonéticas do Português.
 */
export function separarSilabasPalavra(palavra) {
    if (!palavra) return [];
    const len = palavra.length;
    if (len <= 2) return [palavra];

    const silabas = [];
    let atual = '';

    const isVogal = (c) => c && VOGAIS.includes(c.toLowerCase());
    const isCons = (c) => c && CONSOANTES.includes(c.toLowerCase());

    for (let i = 0; i < len; i++) {
        atual += palavra[i];
        const prox = palavra[i + 1];
        const depois = palavra[i + 2];
        const alem = palavra[i + 3];

        if (!prox) break;

        const c1 = palavra[i].toLowerCase();
        const c2 = prox.toLowerCase();
        const c3 = depois ? depois.toLowerCase() : '';
        const c4 = alem ? alem.toLowerCase() : '';

        const temVogal = [...atual].some(ch => isVogal(ch));
        if (!temVogal) continue;

        // 1. Dígrafos separáveis: rr, ss, sc, sç, xc
        if (['rr', 'ss', 'sc', 'sç', 'xc'].includes(c1 + c2)) {
            silabas.push(atual);
            atual = '';
            continue;
        }

        // 2. Hiatos:
        const abertas = 'aáàâeéêoóô';
        if (isVogal(c1) && isVogal(c2)) {
            const par = c1 + c2;
            if (!['ão', 'ãe', 'õe'].includes(par) && abertas.includes(c1) && abertas.includes(c2)) {
                silabas.push(atual);
                atual = '';
                continue;
            }
            if (['í', 'ú'].includes(c2)) {
                silabas.push(atual);
                atual = '';
                continue;
            }
            if (['i', 'u'].includes(c1) && ['a', 'e', 'o'].includes(c2) && c3 === 'r' && (!c4 || !isVogal(c4))) {
                silabas.push(atual);
                atual = '';
                continue;
            }
        }

        // 3. V-C-V: divide antes da consoante
        if (isVogal(c1) && isCons(c2) && isVogal(c3)) {
            silabas.push(atual);
            atual = '';
            continue;
        }

        // 4. Consoante de coda + consoante + vogal
        if (isCons(c1) && isCons(c2) && isVogal(c3)) {
            const comRL = ['b', 'c', 'd', 'f', 'g', 'p', 't', 'v'].includes(c2) && ['r', 'l'].includes(c3);
            const inseparavel = ['ch', 'lh', 'nh', 'qu', 'gu'].includes(c2 + c3);
            if (!comRL && !inseparavel) {
                silabas.push(atual);
                atual = '';
                continue;
            }
        }

        // 5. V-C-C-V onde segundo encontro é inseparável
        if (isVogal(c1) && isCons(c2) && isCons(c3) && isVogal(c4)) {
            const comRL = ['b', 'c', 'd', 'f', 'g', 'p', 't', 'v'].includes(c2) && ['r', 'l'].includes(c3);
            const inseparavel = ['ch', 'lh', 'nh', 'qu', 'gu'].includes(c2 + c3);
            if (comRL || inseparavel) {
                silabas.push(atual);
                atual = '';
                continue;
            }
        }
    }

    if (atual) silabas.push(atual);
    return silabas;
}

/**
 * Identifica o índice da sílaba tônica em um array de sílabas.
 */
export function identificarSilabaTonicaIdx(silabas, palavra) {
    if (!silabas || silabas.length <= 1) return 0;
    for (let i = 0; i < silabas.length; i++) {
        if (/[áàâãéêíóôõú]/i.test(silabas[i])) {
            return i;
        }
    }
    const p = palavra.toLowerCase();
    const isOxitona = /[rlzxiu]$/.test(p) || /(is|us|im|um|ins|uns)$/.test(p);
    if (isOxitona) return silabas.length - 1;
    return Math.max(0, silabas.length - 2);
}

/**
 * Converte um texto separando cada palavra em sílabas gramaticais com hífens.
 */
export function separarSilabasGramaticais(texto) {
    if (!texto) return '';
    const limpo = restaurarGrafiaNormal(texto);
    const linhas = limpo.split('\n');

    return linhas.map(linha => {
        return linha.replace(/[\p{L}\p{M}]+/gu, (word) => {
            const sils = separarSilabasPalavra(word);
            return sils.join('-');
        });
    }).join('\n');
}

/**
 * Converte um texto para sílabas poéticas no padrão clássico de escansão lírica:
 * - Delimitadas por ' / '
 * - Sinalefas (elisão intervocabular) ligadas com '_' (ex: la_a, a_a)
 * - Sílabas átonas pós-tônica finais entre parênteses: (co), (ta)
 * - Palavras oxítonas contadas até ao fim sem parênteses: mar
 * Exemplo canônico: 'ela aprende fácil a amar' -> 'E / la_a / pren / de / fá / cil / a_a / mar'
 */
export function separarSilabasPoeticas(texto) {
    if (!texto) return '';
    const limpo = restaurarGrafiaNormal(texto);
    const linhas = limpo.split('\n');

    return linhas.map(linha => {
        if (!linha.trim()) return linha;

        const tokenMatches = linha.match(/[\p{L}\p{M}]+|[^\p{L}\p{M}]+/gu) || [];
        const words = [];
        for (let i = 0; i < tokenMatches.length; i++) {
            const tok = tokenMatches[i];
            if (/^[\p{L}\p{M}]+$/u.test(tok)) {
                const sils = separarSilabasPalavra(tok);
                const tonicaIdx = identificarSilabaTonicaIdx(sils, tok);
                words.push({
                    tokenIdx: i,
                    word: tok,
                    origSils: [...sils],
                    sils: [...sils],
                    tonicaIdx,
                    isCapitalized: /^[\p{Lu}]/u.test(tok)
                });
            }
        }

        if (words.length === 0) return linha;

        // Se a primeira palavra do verso inicia minúscula, capitaliza para escansão lírica
        if (words[0].sils[0]) {
            const firstChar = words[0].sils[0].charAt(0).toUpperCase();
            words[0].sils[0] = firstChar + words[0].sils[0].slice(1);
        }

        const wordCount = words.length;
        const mergedWithNext = new Array(wordCount).fill(false);
        const mergedSyllables = {};

        for (let i = 0; i < wordCount - 1; i++) {
            const w1 = words[i];
            const w2 = words[i + 1];

            let entreTokens = '';
            for (let t = w1.tokenIdx + 1; t < w2.tokenIdx; t++) {
                entreTokens += tokenMatches[t];
            }

            // Pontuação forte impede sinalefa
            if (/[,;:.!?—–\-]/.test(entreTokens)) {
                continue;
            }

            const lastSil = w1.sils[w1.sils.length - 1];
            const firstSil = w2.sils[0];

            const endsInVowel = isVogalChar(lastSil[lastSil.length - 1]);
            const startsInVowel = isVogalChar(firstSil[0]) ||
                (firstSil.toLowerCase().startsWith('h') && isVogalChar(firstSil[1]));

            if (endsInVowel && startsInVowel) {
                mergedWithNext[i] = true;
                mergedSyllables[i] = lastSil + '_' + firstSil;
            }
        }

        const poeticSyllables = [];
        const lastWordIdx = wordCount - 1;

        for (let i = 0; i < wordCount; i++) {
            const w = words[i];
            const isLastWord = (i === lastWordIdx);
            const tonicaIdxOriginal = w.tonicaIdx;

            const firstSilMerged = (i > 0 && mergedWithNext[i - 1]);
            const lastSilMerged = mergedWithNext[i];

            const startSilIdx = firstSilMerged ? 1 : 0;
            const endSilIdx = lastSilMerged ? w.sils.length - 2 : w.sils.length - 1;

            if (firstSilMerged) {
                let mergedText = mergedSyllables[i - 1];
                const prevWord = words[i - 1];
                const prevWordMergedWithEarlier = (i - 1 > 0 && mergedWithNext[i - 2]);
                if (i - 1 > 0 && prevWord.origSils.length === 1 && !prevWordMergedWithEarlier) {
                    mergedText = ZWSP + mergedText;
                }
                poeticSyllables.push(mergedText);
            }

            for (let s = startSilIdx; s <= endSilIdx; s++) {
                let sil = w.sils[s];
                if (isLastWord && s > tonicaIdxOriginal) {
                    sil = '(' + sil + ')';
                }
                if (s === 0 && i > 0 && !firstSilMerged) {
                    sil = ZWSP + sil;
                }
                poeticSyllables.push(sil);
            }
        }

        return poeticSyllables.join(' / ');
    }).join('\n');
}

export function contarSilabasPalavra(palavra) {
    if (!palavra) return 0;
    const p = palavra.toLowerCase().trim();
    if (!p) return 0;

    // Regra simplificada rápida de núcleos vocálicos e ditongos
    const limpa = p.replace(/[^a-záàâãéêíóôõúüç]/g, '');
    if (!limpa) return 0;

    // Redução de ditongos e tritongos para estimativa precisa
    const ditongos = /(ai|ei|oi|ui|au|eu|iu|ou|ão|õe|ãe|ia|ie|io|ua|ue|uo)/gi;
    const matchDitongos = limpa.match(ditongos) || [];
    const vogaisIsoladas = limpa.replace(ditongos, 'X').match(new RegExp(`[${VOGAIS}X]`, 'gi')) || [];
    
    return Math.max(1, vogaisIsoladas.length);
}

/**
 * Escande um verso calculando as sílabas poéticas (até a última tônica e aplicando sinalefas).
 */
export function escandirVersoClient(verso) {
    if (!verso || typeof verso !== 'string') return 0;
    const v = verso.trim();
    if (!v) return 0;

    // Se a linha já estiver formatada em escansão poética com barras (' / ')
    if (v.includes(' / ')) {
        const parts = v.split(/\s*\/\s*/).filter(Boolean);
        // Desconsidera sílabas pós-tônica entre parênteses: (co), (sa)
        const counted = parts.filter(p => !/^\s*\([\p{L}\p{M}]+\)/u.test(p.trim())).length;
        return Math.max(1, counted);
    }

    const limpo = restaurarGrafiaNormal(verso).trim();
    if (!limpo) return 0;

    const palavras = limpo.split(/\s+/).filter(Boolean);
    if (palavras.length === 0) return 0;

    let totalSilabas = 0;
    for (let i = 0; i < palavras.length; i++) {
        const pal = palavras[i].replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?"'«»]/g, '');
        if (!pal) continue;
        totalSilabas += contarSilabasPalavra(pal);
    }

    // Desconto de sinalefas (quando uma palavra termina em vogal átona e a próxima começa com vogal)
    let sinalefas = 0;
    for (let i = 0; i < palavras.length - 1; i++) {
        const pAtual = palavras[i].replace(/[^a-záàâãéêíóôõúü]/gi, '').toLowerCase();
        const pProx = palavras[i + 1].replace(/[^a-záàâãéêíóôõúü]/gi, '').toLowerCase();
        if (pAtual.length > 0 && pProx.length > 0) {
            const ultChar = pAtual[pAtual.length - 1];
            const primChar = pProx[0];
            if (VOGAIS.includes(ultChar) && VOGAIS.includes(primChar)) {
                sinalefas++;
            }
        }
    }

    // Desconto da sílaba átona final (se a última palavra for paroxítona ou proparoxítona)
    const ultimaPalavra = palavras[palavras.length - 1].replace(/[^a-záàâãéêíóôõúü]/gi, '').toLowerCase();
    let descontoFinal = 0;
    if (ultimaPalavra.length > 1) {
        // Se terminar em vogal sem acento agudo/circunflexo, é paroxítona quase sempre
        if (/[aeo]s?$/i.test(ultimaPalavra) && !/[áéíóúâêô]/.test(ultimaPalavra)) {
            descontoFinal = 1;
        } else if (/[áéíóúâêô]/.test(ultimaPalavra)) {
            // Verificar onde está o acento
            if (/[áéíóúâêô][^áéíóúâêô]*[aeiou][^aeiou]*$/i.test(ultimaPalavra)) {
                descontoFinal = 1; // acento na penúltima
            }
        }
    }

    const metricas = Math.max(1, totalSilabas - sinalefas - descontoFinal);
    return metricas;
}

export const METRIC_NAMES = {
    1: 'Monossílabo (1)',
    2: 'Dissílabo (2)',
    3: 'Trissílabo (3)',
    4: 'Tetrassílabo (4)',
    5: 'Redondilha Menor (5)',
    6: 'Heroico Quebrado (6)',
    7: 'Redondilha Maior (7)',
    8: 'Octossílabo (8)',
    9: 'Eneassílabo (9)',
    10: 'Decassílabo (10)',
    11: 'Hendecassílabo (11)',
    12: 'Alexandrino (12)',
    13: 'Tridecassílabo (13)',
    14: 'Tetradecassílabo (14)',
    15: 'Pentadecassílabo (15)',
    16: 'Hexadecassílabo (16)',
};

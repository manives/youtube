import React, { useState, useEffect } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, usePage } from '@inertiajs/react';
import Swal from 'sweetalert2';

const presets = {
    acoustic: {
        name: 'Acoustic / Violão',
        icon: 'fa-guitar',
        style: 'Acoustic Brazilian sertanejo fusion reggae, very intimate and minimal, constant male duet harmony, tight two-part vocal harmony, vocal duo throughout, Close mic, mono vocals, centered voice, no stereo spread, Extremely dry vocals, zero reverb, zero ambience, studio dry recording, Soft and controlled dynamics, no explosive chorus, no anthem feel, Minimal arrangement: single acoustic guitar, light cajon, subtle bass and expressive accordion, No big arrangement, no build-up, raw vocal take, demo style, no post-processing, no effects',
        negative: 'Strictly no crowd noise, no audience, no applause, no cheering, no live concert feel, no bar ambience, no festival atmosphere, Organic imperfections, no autotune',
        intro: '[syncopated acoustic guitar strumming with percussive string slaps]',
        vocal: '[male baritone vocals, close mic, dry recording]',
        chorus: '[guitar strumming intensifies, intimate male duo harmony]',
        outro: '[guitar continues rhythmic pattern, then fades on a final chord]'
    },
    sertanejo_modao: {
        name: 'Sertanejo Modão (Raiz)',
        icon: 'fa-guitar',
        style: 'Authentic Brazilian Sertanejo Modão, traditional acoustic duo, deep male baritone lead with high tenor second voice, expressive acoustic viola caipira solo, emotional accordion fills, slow tempo 6/8 or 3/4 waltz rhythm, nostalgic atmosphere, organic studio acoustic recording, warm analog sound, clear storytelling vocals',
        negative: 'electric guitars, synthesizers, electronic drums, auto-tune, crowd noise, cheering, festival reverb, heavy brass, metal drums',
        intro: '[acoustic viola caipira solo intro with subtle accordion fills]',
        vocal: '[emotional male sertanejo duo, intimate acoustic recording]',
        chorus: '[two-part vocal harmony with rich accordion and viola caipira]',
        outro: '[viola caipira and accordion melody fade on a sustained final chord]'
    },
    sertanejo_universitario: {
        name: 'Sertanejo Universitário / Sofrência',
        icon: 'fa-heart-crack',
        style: 'Modern Brazilian Sertanejo Sofrência, emotional male or female lead vocal, catchy acoustic guitar riff, driving accordion groove, pop-country drum kit, subtle bassline, mid-tempo emotional ballad, radio-ready production, polished vocal mix with gentle reverb',
        negative: 'extreme heavy metal distortion, EDM drops, rap, crowd noise, lo-fi hiss, harsh autotune',
        intro: '[catchy accordion riff with upbeat acoustic guitar strumming]',
        vocal: '[passionate lead vocal, expressive and clear]',
        chorus: '[full band arrangement, powerful accordion and acoustic guitar rhythm]',
        outro: '[accordion melody hook fading out]'
    },
    agronejo: {
        name: 'Agronejo / Sertanejo Funk-Paredão',
        icon: 'fa-tractor',
        style: 'High-energy Agronejo, fusion of modern Sertanejo with heavy bass, electronic sub-bass, upbeat accordion hook, acoustic guitar, driving percussive beat, party vibe, male duo vocals, energetic delivery, club and festival sound',
        negative: 'slow sad waltz, acoustic solo, low energy, orchestral strings, classic opera',
        intro: '[heavy bass drop with fast accordion hook intro]',
        vocal: '[energetic male vocal duo, confident and rhythmic]',
        chorus: '[explosive chorus with heavy sub-bass and fast accordion rhythm]',
        outro: '[accordion riff with final bass beat drop]'
    },
    forro_piseiro: {
        name: 'Forró Piseiro / Pisadinha',
        icon: 'fa-drum',
        style: 'Modern Brazilian Piseiro / Pisadinha, fast 160 BPM electronic keyboard accordion hook, heavy electronic zabumba bass drum, percussive triangle, energetic male lead vocal, infectious dance groove, nordeste party vibe, dry upfront vocals',
        negative: 'rock guitar solo, orchestral violin, slow ballad tempo, metal drums, heavy reverb',
        intro: '[fast electronic accordion synth hook with heavy zabumba beat intro]',
        vocal: '[rhythmic male lead vocal with authentic nordestino cadence]',
        chorus: '[high energy piseiro beat with catchy accordion melody]',
        outro: '[accordion synth riff loop fading on the last zabumba hit]'
    },
    forro_pe_de_serra: {
        name: 'Forró Pé de Serra (Tradicional)',
        icon: 'fa-drum-steelpan',
        style: 'Traditional Brazilian Forró Pé de Serra, organic acoustic trio: button accordion (sanfona), zabumba drum, metallic triangle, authentic roots nordeste rhythm, warm male lead vocal, folk acoustic feel, raw and lively performance',
        negative: 'synthesizer keyboards, electric bass drop, auto-tune, heavy distortion, electronic drums',
        intro: '[lively acoustic sanfona groove with zabumba and triangle intro]',
        vocal: '[warm acoustic male vocal, natural nordestino accent]',
        chorus: '[fast zabumba beats with lively accordion counter-melody]',
        outro: '[sanfona solo fading out with rhythmic triangle accent]'
    },
    arrocha_sofrencia: {
        name: 'Arrocha / Sofrência',
        icon: 'fa-wine-glass-empty',
        style: 'Sensual Brazilian Arrocha Sofrência, slow romantic 80 BPM tempo, characteristic synth bass groove, rhythmic acoustic guitar, emotional keyboard arrangement, passionate male lead vocals with gentle vibrato, romantic heartbreak mood',
        negative: 'fast heavy metal, scream vocals, EDM beat drops, aggressive rap, crowd noise',
        intro: '[soft synth keyboard intro with romantic acoustic guitar chords]',
        vocal: '[heartfelt romantic male vocal, slow and emotional cadence]',
        chorus: '[full arrocha rhythm with rich keyboard pads and acoustic guitar strumming]',
        outro: '[soft keyboard chords fading with gentle acoustic guitar end note]'
    },
    pagode_baiano: {
        name: 'Pagode Baiano / Suingueira',
        icon: 'fa-compact-disc',
        style: 'High-energy Salvador Pagode Baiano (Suingueira), heavy percussive groove with cavaquinho, percussao baiana (repique, surdo, pandeiro), funky bassline, energetic male lead vocals with call-and-response backing vocals, carnival party vibe',
        negative: 'acoustic folk, slow country ballad, heavy metal, classical piano, opera',
        intro: '[explosive cavaquinho strumming with heavy Salvador percussion intro]',
        vocal: '[dynamic male vocals with infectious rhythmic phrasing]',
        chorus: '[full percussive groove with cavaquinho riff and vocal call-and-response]',
        outro: '[percussion breakdown fading with final cavaquinho slap]'
    },
    pagode_romantico: {
        name: 'Pagode 90 / Pagode Romântico',
        icon: 'fa-heart',
        style: 'Classic 90s Brazilian Pagode Romântico, smooth cavaquinho strumming, tantan, pandeiro, reco-reco, electric bass, smooth male lead vocal, lush backing harmonies, warm romantic atmosphere, mid-tempo groove',
        negative: 'hard rock guitar, electronic synth drops, aggressive rap, lo-fi noise, metal drums',
        intro: '[smooth cavaquinho strumming with soft tantan and pandeiro intro]',
        vocal: '[warm, velvety male lead vocal with romantic delivery]',
        chorus: '[rich group vocal harmonies with full pagode percussion groove]',
        outro: '[cavaquinho solo fading gently with light pandeiro accents]'
    },
    samba_de_raiz: {
        name: 'Samba de Raiz / Samba de Roda',
        icon: 'fa-drum-steelpan',
        style: 'Authentic Brazilian Samba de Raiz, acoustic cavaquinho, violão de 7 cordas (7-string guitar), pandeiro, surdo, agogô, traditional roda de samba atmosphere, warm collective chorus, organic acoustic recording',
        negative: 'electronic beats, synthesizers, electric guitars, auto-tune, pop effects',
        intro: '[cavaquinho intro with 7-string guitar counterpoint and pandeiro]',
        vocal: '[authentic samba male lead with organic backing vocal chorus]',
        chorus: '[lively roda de samba chorus with percussive agogô and surdo accents]',
        outro: '[7-string guitar melody line fading with pandeiro tap]'
    },
    axe_carnaval: {
        name: 'Axé Music / Carnaval de Salvador',
        icon: 'fa-sun',
        style: 'Vibrant Salvador Axé Music, trio elétrico vibe, powerful blocos de carnaval drums (surdos, caixa, repinique), brass section (trumpets, trombones), electric guitar, energetic male/female lead vocals, euphoric celebration',
        negative: 'sad quiet acoustic, lo-fi ambient, slow funeral tempo, heavy metal scream',
        intro: '[powerful percussive drum roll with brass section fanfare intro]',
        vocal: '[exuberant lead vocals with high-energy carnival delivery]',
        chorus: '[explosive brass and percussion arrangement with festive chorus]',
        outro: '[brass hook fading out over driving carnival drum beat]'
    },
    mpb_acustico: {
        name: 'MPB / Música Popular Brasileira',
        icon: 'fa-feather',
        style: 'Sophisticated Brazilian MPB (Música Popular Brasileira), rich bossa-jazz acoustic guitar chords, expressive nylon string guitar, subtle percussion, warm poetic male lead vocal, intimate atmosphere, acoustic acoustic recording',
        negative: 'heavy electronic beats, autotune, distortion, aggressive synth, loud brass',
        intro: '[poetic nylon guitar fingerpicking intro with subtle bass note]',
        vocal: '[expressive, intimate male vocals with delicate phrasing]',
        chorus: '[rich acoustic guitar harmony with light percussion accent]',
        outro: '[nylon guitar arpeggio fading gently on a major 7th chord]'
    },
    bossa_nova: {
        name: 'Bossa Nova Clássica',
        icon: 'fa-umbrella-beach',
        style: 'Classic 1960s Rio Bossa Nova, iconic João Gilberto syncopated nylon guitar strumming, soft jazz piano, minimal brush drum snare, whispered smooth male/female vocals, ultra-intimate, relaxed, beachside sunset mood',
        negative: 'loud drums, screaming vocals, heavy bass drops, electric rock guitar, autotune',
        intro: '[gentle syncopated bossa nova nylon guitar chords intro]',
        vocal: '[soft, smooth whispered male vocal, close-mic dry recording]',
        chorus: '[subtle jazz piano chords embellishing the bossa guitar groove]',
        outro: '[nylon guitar pattern fading softly on a jazz chord]'
    },
    pop_rock_nacional: {
        name: 'Pop Rock Nacional / Brazilian Rock',
        icon: 'fa-bolt',
        style: 'Classic Brazilian Pop Rock, energetic driving electric and acoustic guitars, punchy drum kit, solid melodic bassline, charismatic male lead vocal, radio-ready 80s/90s national rock feel, anthemic chorus',
        negative: 'electronic EDM drops, hip-hop trap beats, auto-tune, classical opera',
        intro: '[driving acoustic and electric guitar riff intro with drum count-in]',
        vocal: '[strong, charismatic male rock vocal with clear articulation]',
        chorus: '[full rock band power with driving drums and soaring guitars]',
        outro: '[guitar solo fading out over solid drum rhythm]'
    },
    funk_melody_pop: {
        name: 'Funk Pop / Funk Melody',
        icon: 'fa-radio',
        style: 'Modern Brazilian Funk Pop, 130 BPM tamborzão beat, catchy bassline, urban pop production, polished male/female vocals, danceable rhythm, modern studio sound',
        negative: 'country acoustic waltz, heavy metal, classical violins, lo-fi hiss',
        intro: '[catchy synth hook with 130 BPM funk tamborzão beat intro]',
        vocal: '[melodic, rhythmic pop vocals with modern urban style]',
        chorus: '[infectious funk beat drop with full synth and vocal hook]',
        outro: '[tamborzão beat loop fading out]'
    },
    reggae_nacional: {
        name: 'Reggae Roots Nacional',
        icon: 'fa-cannabis',
        style: 'Warm Brazilian Roots Reggae, offbeat skank acoustic/electric guitar, deep reggae bassline, one-drop drum beat, melodic brass fills, relaxed soulful male vocals, positive vibration vibe',
        negative: 'fast EDM, heavy metal distortion, aggressive trap beats, hyperpop',
        intro: '[reggae one-drop drum beat with offbeat guitar skank intro]',
        vocal: '[relaxed, soulful male lead vocal with positive delivery]',
        chorus: '[deep bassline groove with warm organ chords and brass fills]',
        outro: '[dub bass and guitar skank fading smoothly]'
    },
    gospel_nacional: {
        name: 'Gospel / Adoração',
        icon: 'fa-hands-praying',
        style: 'Contemporary Brazilian Gospel Worship, atmospheric ambient synth pads, swelling acoustic guitar, emotional piano, gradual building drum dynamics, passionate male/female worship lead vocal, choir backing',
        negative: 'profane lyrics, heavy club beat drops, aggressive rap, dark mood',
        intro: '[reverberant piano chords with ambient synth pad intro]',
        vocal: '[passionate, emotional worship vocal with dynamic range]',
        chorus: '[soaring worship chorus with full band and backing choir]',
        outro: '[piano chords fading softly with ambient pads]'
    },
    clean: {
        name: 'Somente Seções (Sem Instrumentos)',
        icon: 'fa-font',
        style: '',
        negative: '',
        intro: '',
        vocal: '',
        chorus: '',
        outro: ''
    }
};

const knownPresetTags = new Set(
    Object.values(presets)
        .flatMap(p => [p.intro, p.vocal, p.chorus, p.outro])
        .filter(Boolean)
        .map(tag => tag.trim().toLowerCase())
);

const defaultSampleLyrics = `Parte A
No silêncio da noite vejo a lua brilhar
Sua voz no telefone ainda faz lembrar
Das promessas que fizemos antes de partir
E da saudade que não quer mais sair

Parte B
Cada passo nessa estrada aumenta a emoção
Tento esquecer você mas bate o coração
Já tentei seguir em frente buscar outro lugar
Mas é a sua imagem que insiste em voltar

Refrão
A trava de segurança no meu peito é o freio de mão
Não deixo ninguém entrar pra não quebrar meu coração
Foi batida cem por hora o meu primeiro amor
Agora ninguém mais me faz chorar por essa dor

Parte C
Depois de tantas traições a gente aprende a viver
Fechei as portas pra saudade não voltar a doer
Hoje o coração é forte feito uma armadura
Aprendi a me cuidar e a curar essa loucura`;

export default function Formatar() {
    const { auth } = usePage().props;
    const user = auth?.user || {};
    const activeRole = auth?.activeRole || 'compositor';
    const isAdmin = ['admin', 'super-admin'].includes(activeRole) || user?.role === 'admin' || user?.role === 'super-admin';

    const [inputLyrics, setInputLyrics] = useState(defaultSampleLyrics);
    const [formattedOutput, setFormattedOutput] = useState('');
    const [selectedGenre, setSelectedGenre] = useState('acoustic');
    const [includeInstruments, setIncludeInstruments] = useState(true);
    const [includeVocals, setIncludeVocals] = useState(true);
    const [repeatChorus, setRepeatChorus] = useState(true);
    const [includeStylePrompts, setIncludeStylePrompts] = useState(false);
    const [customStyle, setCustomStyle] = useState(presets.acoustic.style);
    const [customNegative, setCustomNegative] = useState(presets.acoustic.negative);
    const [copiedKey, setCopiedKey] = useState(null);

    // Sync customStyle and customNegative when genre preset changes
    const handleSelectGenre = (key) => {
        setSelectedGenre(key);
        if (presets[key]) {
            setCustomStyle(presets[key].style || '');
            setCustomNegative(presets[key].negative || '');
        }
    };

    const activePreset = presets[selectedGenre] || presets.acoustic;

    // Core Formatter Engine
    const processFormatter = (rawText) => {
        if (!rawText || !rawText.trim()) return '';

        const lines = rawText.replace(/\r\n?/g, '\n').split('\n');

        const parseLine = (rawLine) => {
            const trimmed = rawLine.trim();
            if (!trimmed) {
                return { kind: 'blank' };
            }

            // Ignore [Style: ...] and [Exclude: ...] prompt headers if pasted back
            if (/^\[(style|exclude)\s*:/i.test(trimmed)) {
                return { kind: 'ignore' };
            }

            // Ignore document metadata lines like "Título: ..." or "Compositores: ..."
            if (/^(t[ií]tulo|compositor(?:es)?|autor(?:es)?)\s*:/i.test(trimmed)) {
                return { kind: 'ignore' };
            }

            // Ignore known preset instrumental/vocal tags so switching presets never duplicates them
            if (knownPresetTags.has(trimmed.toLowerCase())) {
                return { kind: 'ignore' };
            }

            const isBracketed = /^\[[^\[\]]+\]$/.test(trimmed);
            const isParenWrapped = /^\([^()]+\)$/.test(trimmed);

            // Unbracketed lines ending with ?, !, ,, ; are sung lyric lines, never section headers
            if (!isBracketed && /[?!,;]$/.test(trimmed)) {
                return { kind: 'lyric', text: trimmed };
            }

            const endsWithPeriod = /\.$/.test(trimmed.replace(/[\]\)*_]+$/, '').trim());

            let cleanText = trimmed
                .replace(/^\[+|\]+$/g, '')
                .replace(/^\*+|\*+$/g, '')
                .replace(/^_+|_+$/g, '')
                .replace(/^#+\s*/, '')
                .trim();

            if (isParenWrapped) {
                cleanText = cleanText.replace(/^\(+|\)+$/g, '').trim();
            }

            // Detect explicit repetition suffix such as (2x), 2x, [2x], (bis), bis
            let explicitRepeat = false;
            const repeatSuffixRegex = /\s*(?:\(\s*2x\s*\)|\[\s*2x\s*\]|\b2x|\(\s*bis\s*\)|\bbis)\s*:?$/i;
            if (repeatSuffixRegex.test(cleanText)) {
                explicitRepeat = true;
                cleanText = cleanText.replace(repeatSuffixRegex, '').trim();
            }

            // Strip trailing colon or dash (e.g. "Refrão:", "Parte A -")
            cleanText = cleanText.replace(/\s*[:\-–—]+$/, '').trim();

            // 1. Intro
            if (/^(?:intro|introdu[cç][aã]o)(?:\s+\d+)?$/i.test(cleanText)) {
                return { kind: 'header', type: 'intro' };
            }

            // 2. Pre-Chorus / Pré-Refrão
            if (/^(?:pr[eé][- ]?refr[aã]o|pr[eé][- ]?chorus|prepara[cç][aã]o)(?:\s+(?:\d+|[a-d]|[ivx]+))?$/i.test(cleanText)) {
                return { kind: 'header', type: 'pre-chorus', explicitRepeat };
            }

            // 3. Post-Chorus / Pós-Refrão
            if (/^(?:p[oó]s[- ]?refr[aã]o|post[- ]?chorus)(?:\s+(?:\d+|[a-d]|[ivx]+))?$/i.test(cleanText)) {
                return { kind: 'header', type: 'post-chorus', explicitRepeat };
            }

            // 4. Chorus / Refrão
            if (
                /^(?:(?:repete(?:\s+o)?|[uú]ltimo)\s+)?(?:refr[aã]o|ref[aã]o|chorus|coro|estribilho)(?:\s+(?:\d+|final|[a-d]|[ivx]+))?$/i.test(cleanText) ||
                (!endsWithPeriod && cleanText.toLowerCase() === 'bis')
            ) {
                return { kind: 'header', type: 'chorus', explicitRepeat };
            }

            // 5. Bridge / Ponte
            if (/^(?:ponte|bridge)(?:\s+(?:\d+|[a-d]|[ivx]+))?$/i.test(cleanText)) {
                return { kind: 'header', type: 'bridge', explicitRepeat };
            }

            // 6. Solo / Instrumental
            if (/^(?:solo|instrumental|interl[uú]dio|base\s+instrumental|pausa\s+instrumental|(?:guitar|acoustic|accordion|piano|sax)\s+solo|solo\s+(?:instrumental|final|de\s+(?:viol[aã]o|guitarra|viola|sanfona|acordeon|teclado|piano|sax(?:ofone)?|trompete|cavaquinho|baixo|bateria|gaita)))(?:\s+\d+)?$/i.test(cleanText)) {
                return { kind: 'header', type: 'solo' };
            }

            // 7. Outro / Final / Encerramento (strictly anchored so lyric lines like "Outro dia..." never match)
            if (isBracketed && /^(?:outro|final|fim|encerramento|fade\s*out|ending)$/i.test(cleanText)) {
                return { kind: 'header', type: 'outro' };
            }
            if (!isBracketed && !endsWithPeriod && /^(?:outro|final|encerramento|fade\s*out|parte\s+final)$/i.test(cleanText)) {
                return { kind: 'header', type: 'outro' };
            }

            // 8. Verse / Parte A, B, C / Verso 1, 2, 3 / Estrofe / Outra parte
            if (
                /^(?:primeira|segunda|terceira|quarta|quinta|[1-9][ªºa])\s+(?:parte|estrofe|verso)$/i.test(cleanText) ||
                /^(?:outra\s+(?:parte|estrofe)|outro\s+verso)$/i.test(cleanText) ||
                /^(?:parte|verso|verse|estrofe)\s*\d+$/i.test(cleanText) ||
                /^(?:parte|verso|verse|estrofe)\s+(?:[a-f]|[ivx]{1,4}|[uú]nica)$/i.test(cleanText) ||
                ((isBracketed || isParenWrapped) && /^(?:parte|verso|verse|estrofe)$/i.test(cleanText)) ||
                (!endsWithPeriod && /^(?:verso|verse|estrofe)$/i.test(cleanText))
            ) {
                return { kind: 'header', type: 'verse' };
            }

            return { kind: 'lyric', text: trimmed };
        };

        const splitIntoStanzas = (rawSectionLines) => {
            const stanzas = [];
            let currentStanza = [];
            for (const l of rawSectionLines) {
                if (l === '') {
                    if (currentStanza.length > 0) {
                        stanzas.push(currentStanza);
                        currentStanza = [];
                    }
                } else {
                    currentStanza.push(l);
                }
            }
            if (currentStanza.length > 0) {
                stanzas.push(currentStanza);
            }
            return stanzas;
        };

        const rawSections = [];
        let currentSec = { type: 'header_none', explicitRepeat: false, rawLines: [] };
        let hasExplicitHeaders = false;

        for (let i = 0; i < lines.length; i++) {
            const parsed = parseLine(lines[i]);
            if (parsed.kind === 'ignore') continue;

            if (parsed.kind === 'header') {
                hasExplicitHeaders = true;
                if (currentSec.type !== 'header_none' || currentSec.rawLines.some(l => l !== '')) {
                    rawSections.push(currentSec);
                }
                currentSec = {
                    type: parsed.type,
                    explicitRepeat: !!parsed.explicitRepeat,
                    rawLines: []
                };
            } else if (parsed.kind === 'blank') {
                currentSec.rawLines.push('');
            } else {
                currentSec.rawLines.push(parsed.text);
            }
        }
        if (currentSec.type !== 'header_none' || currentSec.rawLines.some(l => l !== '')) {
            rawSections.push(currentSec);
        }

        const normalizeStanzaKey = (stanza) =>
            stanza
                .map(l => l.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, '').replace(/\s+/g, ' ').trim())
                .join('\n');

        const normalizedSections = [];
        let lastChorusLines = [];

        for (const sec of rawSections) {
            if (sec.type === 'header_none') {
                const stanzas = splitIntoStanzas(sec.rawLines);
                if (!hasExplicitHeaders) {
                    // When lyrics have no section headers at all, detect identical repeated stanzas as Chorus
                    const freq = new Map();
                    for (const st of stanzas) {
                        const key = normalizeStanzaKey(st);
                        if (key) freq.set(key, (freq.get(key) || 0) + 1);
                    }
                    for (const st of stanzas) {
                        const key = normalizeStanzaKey(st);
                        if (st.length >= 2 && key && (freq.get(key) || 0) >= 2) {
                            lastChorusLines = st;
                            normalizedSections.push({ type: 'chorus', explicitRepeat: false, lines: st });
                        } else {
                            normalizedSections.push({ type: 'verse', explicitRepeat: false, lines: st });
                        }
                    }
                } else {
                    for (const st of stanzas) {
                        normalizedSections.push({ type: 'verse', explicitRepeat: false, lines: st });
                    }
                }
            } else if (sec.type === 'verse') {
                const stanzas = splitIntoStanzas(sec.rawLines);
                for (const st of stanzas) {
                    normalizedSections.push({ type: 'verse', explicitRepeat: false, lines: st });
                }
            } else if (sec.type === 'chorus') {
                const flatLines = sec.rawLines.filter(l => l !== '');
                if (flatLines.length > 0) {
                    lastChorusLines = flatLines;
                    normalizedSections.push({ type: 'chorus', explicitRepeat: sec.explicitRepeat, lines: flatLines });
                } else if (lastChorusLines.length > 0) {
                    normalizedSections.push({ type: 'chorus', explicitRepeat: sec.explicitRepeat, lines: [...lastChorusLines] });
                }
            } else if (sec.type === 'pre-chorus' || sec.type === 'post-chorus' || sec.type === 'bridge') {
                const flatLines = sec.rawLines.filter(l => l !== '');
                if (flatLines.length > 0) {
                    normalizedSections.push({ type: sec.type, explicitRepeat: sec.explicitRepeat, lines: flatLines });
                }
            } else if (sec.type === 'intro' || sec.type === 'solo' || sec.type === 'outro') {
                const flatLines = sec.rawLines.filter(l => l !== '');
                normalizedSections.push({ type: sec.type, explicitRepeat: false, lines: flatLines });
            }
        }

        if (normalizedSections.length === 0) return '';

        const hasIntro = normalizedSections.some(s => s.type === 'intro');
        const hasOutro = normalizedSections.some(s => s.type === 'outro');

        let verseCounter = 0;
        const sectionTagMap = {
            intro: '[Intro]',
            chorus: '[Chorus]',
            'pre-chorus': '[Pre-Chorus]',
            'post-chorus': '[Post-Chorus]',
            bridge: '[Bridge]',
            solo: '[Solo]',
            outro: '[Outro]'
        };

        for (const sec of normalizedSections) {
            if (sec.type === 'verse') {
                verseCounter++;
                sec.text = `[Verse ${verseCounter}]`;
            } else {
                sec.text = sectionTagMap[sec.type] || '[Verse]';
            }
        }

        const formattedBlocks = [];
        let isFirstVerse = true;

        for (let i = 0; i < normalizedSections.length; i++) {
            const sec = normalizedSections[i];
            const blockLines = [sec.text];

            if (includeInstruments) {
                if (sec.type === 'intro' && activePreset.intro) {
                    blockLines.push(activePreset.intro);
                } else if (sec.type === 'chorus' && activePreset.chorus) {
                    blockLines.push(activePreset.chorus);
                } else if (
                    sec.type === 'solo' &&
                    activePreset.outro &&
                    sec.lines.length === 0 &&
                    (i === normalizedSections.length - 1 || normalizedSections[i + 1]?.type === 'outro')
                ) {
                    blockLines.push(activePreset.outro);
                }
            }

            if (includeVocals && sec.type === 'verse' && isFirstVerse && activePreset.vocal) {
                blockLines.push(activePreset.vocal);
                isFirstVerse = false;
            }

            blockLines.push(...sec.lines);
            formattedBlocks.push(blockLines.join('\n'));

            // Auto-repeat Chorus if repeatChorus is ON (or header had 2x) and not already adjacent to another Chorus
            const shouldRepeat = repeatChorus || sec.explicitRepeat;
            const prevSec = normalizedSections[i - 1];
            const nextSec = normalizedSections[i + 1];
            const alreadyAdjacentChorus =
                (prevSec && prevSec.type === 'chorus') || (nextSec && nextSec.type === 'chorus');

            if (sec.type === 'chorus' && shouldRepeat && !alreadyAdjacentChorus) {
                const repeatLines = [sec.text];
                if (includeInstruments && activePreset.chorus) {
                    repeatLines.push(activePreset.chorus);
                }
                repeatLines.push(...sec.lines);
                formattedBlocks.push(repeatLines.join('\n'));
            }
        }

        let finalOutput = formattedBlocks.join('\n\n').replace(/\n{3,}/g, '\n\n');

        // Auto-insert Intro if not explicitly typed in input
        if (includeInstruments && !hasIntro && activePreset.intro) {
            finalOutput = `[Intro]\n${activePreset.intro}\n\n` + finalOutput;
        }

        // Auto-insert Solo and Outro at the bottom if not present
        if (includeInstruments && !hasOutro) {
            const lastSec = normalizedSections[normalizedSections.length - 1];
            if (lastSec?.type === 'solo') {
                finalOutput = finalOutput + `\n\n[Outro]`;
            } else if (activePreset.outro) {
                finalOutput = finalOutput + `\n\n[Solo]\n${activePreset.outro}\n\n[Outro]`;
            } else {
                finalOutput = finalOutput + `\n\n[Outro]`;
            }
        }

        // Prepend Style Prompt and Exclude Prompt if includeStylePrompts checkbox is active
        if (includeStylePrompts) {
            let headerPrompts = '';
            if (customStyle && customStyle.trim()) {
                headerPrompts += `[Style: ${customStyle.trim()}]\n`;
            }
            if (customNegative && customNegative.trim()) {
                headerPrompts += `[Exclude: ${customNegative.trim()}]\n`;
            }
            if (headerPrompts) {
                finalOutput = headerPrompts + '\n' + finalOutput;
            }
        }

        return finalOutput;
    };

    // Auto-update formatting whenever input or options change
    useEffect(() => {
        setFormattedOutput(processFormatter(inputLyrics));
    }, [inputLyrics, selectedGenre, includeInstruments, includeVocals, repeatChorus, includeStylePrompts, customStyle, customNegative]);

    const fallbackCopyText = (text) => {
        const textArea = document.createElement('textarea');
        textArea.value = text;
        textArea.style.position = 'fixed';
        textArea.style.top = '0';
        textArea.style.left = '0';
        textArea.style.width = '2em';
        textArea.style.height = '2em';
        textArea.style.padding = '0';
        textArea.style.border = 'none';
        textArea.style.outline = 'none';
        textArea.style.boxShadow = 'none';
        textArea.style.background = 'transparent';
        textArea.style.opacity = '0';
        textArea.style.pointerEvents = 'none';
        document.body.appendChild(textArea);

        textArea.focus({ preventScroll: true });
        textArea.select();
        textArea.setSelectionRange(0, text.length);

        let copied = false;
        try {
            copied = document.execCommand('copy');
        } catch (err) {
            copied = false;
        }

        document.body.removeChild(textArea);
        return copied;
    };

    const copyToClipboard = async (text, label, buttonKey = null) => {
        if (!text || !text.trim()) return;

        let copied = false;
        if (navigator.clipboard && window.isSecureContext) {
            try {
                await navigator.clipboard.writeText(text);
                copied = true;
            } catch (err) {
                copied = fallbackCopyText(text);
            }
        } else {
            copied = fallbackCopyText(text);
        }

        if (copied) {
            if (buttonKey) {
                setCopiedKey(buttonKey);
                setTimeout(() => {
                    setCopiedKey(prev => (prev === buttonKey ? null : prev));
                }, 2000);
            }
            Swal.fire({
                title: `${label} Copiado!`,
                text: 'Copiado para a área de transferência.',
                icon: 'success',
                timer: 1500,
                showConfirmButton: false,
                buttonsStyling: false,
                customClass: {
                    popup: 'rounded-[30px] p-6'
                }
            });
        } else {
            Swal.fire({
                title: 'Não foi possível copiar automaticamente',
                text: 'Selecione o texto manualmente e utilize Ctrl+C / Cmd+C.',
                icon: 'warning',
                confirmButtonText: 'Entendi'
            });
        }
    };

    const handleCopy = () => {
        if (!formattedOutput) return;
        copyToClipboard(formattedOutput, 'Letra Formatada', 'formatted');
    };

    const handleClear = () => {
        setInputLyrics('');
    };

    const handleLoadSample = () => {
        setInputLyrics(defaultSampleLyrics);
    };

    if (!isAdmin) {
        return (
            <AuthenticatedLayout user={user} header="Acesso Restrito">
                <Head title="Acesso Restrito" />
                <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-6">
                    <div className="w-16 h-16 bg-rose-50 text-rose-500 rounded-3xl flex items-center justify-center text-2xl mb-4">
                        <i className="fas fa-lock"></i>
                    </div>
                    <h2 className="text-2xl font-black text-slate-800">Ferramenta Restrita</h2>
                    <p className="text-slate-500 font-medium max-w-md mt-2">
                        Esta ferramenta de formatação de letras para IA é de uso exclusivo para Administradores e Super-Admins.
                    </p>
                </div>
            </AuthenticatedLayout>
        );
    }

    const wordCount = formattedOutput ? formattedOutput.trim().split(/\s+/).length : 0;
    const lineCount = formattedOutput ? formattedOutput.split('\n').length : 0;

    return (
        <AuthenticatedLayout user={user} header="Formatar">
            <Head title="Formatar Letra para IA - Administrador" />

            <div className="space-y-8">
                {/* Header Banner */}
                <div className="bg-gradient-to-r from-indigo-900 via-indigo-800 to-purple-900 rounded-[32px] p-8 text-white shadow-2xl relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-8 text-white/5 text-9xl pointer-events-none select-none">
                        <i className="fas fa-wand-magic-sparkles"></i>
                    </div>
                    
                    <div className="relative z-10 max-w-3xl space-y-3">
                        <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 backdrop-blur-md rounded-full text-indigo-200 text-[10px] font-black uppercase tracking-widest border border-white/10">
                            <i className="fas fa-crown text-amber-400"></i> Ferramenta Administrativa Exclusiva
                        </div>
                        <h1 className="text-3xl sm:text-4xl font-black tracking-tight leading-tight">
                            Formatar Letra para IA
                        </h1>
                        <p className="text-indigo-200 text-sm sm:text-base font-medium leading-relaxed">
                            Cole a letra em português com marcações simples (Parte A, Parte B, Refrão, etc.). O sistema converte automaticamente para as tags globais de composição ([Verse 1], [Verse 2], [Chorus], [Bridge], [Solo], [Outro]) prontas para geração em Suno/Udio.
                        </p>
                    </div>
                </div>

                {/* Opções e Presets de Estilo */}
                <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 space-y-4">
                    <div className="flex flex-col gap-3 border-b border-slate-100 pb-4">
                        <div>
                            <h3 className="text-base font-black text-slate-800 uppercase tracking-wider flex items-center gap-2">
                                <i className="fas fa-sliders-h text-indigo-600"></i> Configurações do Arranjo
                            </h3>
                            <p className="text-xs text-slate-400 font-medium mt-0.5">
                                Selecione o estilo musical para incluir marcações automáticas de instrumentos e vocais
                            </p>
                        </div>

                        <div className="flex items-center gap-3 flex-wrap justify-start">
                            <label className="inline-flex items-center gap-2 cursor-pointer bg-slate-50 hover:bg-slate-100 px-3.5 py-2 rounded-xl border border-slate-200/60 text-xs font-bold text-slate-700 transition-colors">
                                <input 
                                    type="checkbox"
                                    checked={repeatChorus}
                                    onChange={e => setRepeatChorus(e.target.checked)}
                                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                                />
                                Repetir Refrão (2x)
                            </label>

                            <label className="inline-flex items-center gap-2 cursor-pointer bg-slate-50 hover:bg-slate-100 px-3.5 py-2 rounded-xl border border-slate-200/60 text-xs font-bold text-slate-700 transition-colors">
                                <input 
                                    type="checkbox"
                                    checked={includeInstruments}
                                    onChange={e => setIncludeInstruments(e.target.checked)}
                                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                                />
                                Inserir Tags Instrumentais ([Intro], [Solo])
                            </label>

                            <label className="inline-flex items-center gap-2 cursor-pointer bg-slate-50 hover:bg-slate-100 px-3.5 py-2 rounded-xl border border-slate-200/60 text-xs font-bold text-slate-700 transition-colors">
                                <input 
                                    type="checkbox"
                                    checked={includeVocals}
                                    onChange={e => setIncludeVocals(e.target.checked)}
                                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                                />
                                Inserir Tag de Vocal no Verso 1
                            </label>

                            <label className="inline-flex items-center gap-2 cursor-pointer bg-slate-50 hover:bg-slate-100 px-3.5 py-2 rounded-xl border border-slate-200/60 text-xs font-bold text-slate-700 transition-colors">
                                <input 
                                    type="checkbox"
                                    checked={includeStylePrompts}
                                    onChange={e => setIncludeStylePrompts(e.target.checked)}
                                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                                />
                                Incluir Prompts ([Style] / [Exclude]) na Letra Formatada
                            </label>
                        </div>
                    </div>

                    {/* Prompt Style & Negative Prompt Controls */}
                    <div className="pt-4 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Campo Style Prompt */}
                        <div className="space-y-1.5">
                            <div className="text-xs font-black text-slate-700 uppercase tracking-wider flex items-center justify-between">
                                <span className="flex items-center gap-1.5">
                                    <i className="fas fa-sliders text-indigo-600"></i> Style Prompt (Estilo & Arranjo)
                                </span>
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => copyToClipboard(customStyle, 'Style Prompt', 'style')}
                                        disabled={!customStyle || !customStyle.trim()}
                                        className={`px-2.5 py-1 disabled:opacity-50 rounded-lg text-[10px] font-black uppercase tracking-wider transition-colors flex items-center gap-1 cursor-pointer ${
                                            copiedKey === 'style'
                                                ? 'bg-emerald-100 text-emerald-700'
                                                : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-600'
                                        }`}
                                        title="Copiar Style Prompt"
                                    >
                                        <i className={`fas ${copiedKey === 'style' ? 'fa-check' : 'fa-copy'} text-[10px]`}></i>
                                        {copiedKey === 'style' ? 'Copiado!' : 'Copiar Style'}
                                    </button>
                                    <span className="text-[10px] text-indigo-500 font-bold uppercase">Suno / Udio / IA</span>
                                </div>
                            </div>
                            <textarea
                                value={customStyle}
                                onChange={e => setCustomStyle(e.target.value)}
                                placeholder="Digite as tags de estilo da música (ex: Acoustic Brazilian sertanejo fusion reggae, intimate...)"
                                rows={3}
                                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono text-slate-800 leading-relaxed focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all resize-none"
                            ></textarea>
                        </div>

                        {/* Campo Exclude / Negative Prompt */}
                        <div className="space-y-1.5">
                            <div className="text-xs font-black text-slate-700 uppercase tracking-wider flex items-center justify-between">
                                <span className="flex items-center gap-1.5">
                                    <i className="fas fa-ban text-rose-500"></i> Exclude Prompt (O que excluir)
                                </span>
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => copyToClipboard(customNegative, 'Exclude Prompt', 'exclude')}
                                        disabled={!customNegative || !customNegative.trim()}
                                        className={`px-2.5 py-1 disabled:opacity-50 rounded-lg text-[10px] font-black uppercase tracking-wider transition-colors flex items-center gap-1 cursor-pointer ${
                                            copiedKey === 'exclude'
                                                ? 'bg-emerald-100 text-emerald-700'
                                                : 'bg-rose-50 hover:bg-rose-100 text-rose-600'
                                        }`}
                                        title="Copiar Exclude Prompt"
                                    >
                                        <i className={`fas ${copiedKey === 'exclude' ? 'fa-check' : 'fa-copy'} text-[10px]`}></i>
                                        {copiedKey === 'exclude' ? 'Copiado!' : 'Copiar Exclude'}
                                    </button>
                                    <span className="text-[10px] text-rose-500 font-bold uppercase">Elementos indesejados</span>
                                </div>
                            </div>
                            <textarea
                                value={customNegative}
                                onChange={e => setCustomNegative(e.target.value)}
                                placeholder="Elementos para proibir (ex: Strictly no crowd noise, no audience, no applause...)"
                                rows={3}
                                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono text-slate-800 leading-relaxed focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all resize-none"
                            ></textarea>
                        </div>
                    </div>

                    {/* Presets Grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                        {Object.entries(presets).map(([key, preset]) => {
                            const active = selectedGenre === key;
                            return (
                                <button
                                    key={key}
                                    type="button"
                                    onClick={() => handleSelectGenre(key)}
                                    className={`p-3.5 rounded-2xl border text-left transition-all flex flex-col justify-between gap-2 group ${
                                        active 
                                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-600/20' 
                                            : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200/60'
                                    }`}
                                >
                                    <div className="flex items-center justify-between">
                                        <i className={`fas ${preset.icon} text-sm ${active ? 'text-white' : 'text-indigo-600'}`}></i>
                                        {active && <i className="fas fa-check-circle text-xs"></i>}
                                    </div>
                                    <span className="text-xs font-black leading-snug">{preset.name}</span>
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Editor Duplo (Lado a Lado) */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    
                    {/* COLUNA 1: Entrada Original */}
                    <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 flex flex-col space-y-4">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2.5">
                                <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center font-black text-xs">
                                    1
                                </div>
                                <div>
                                    <h3 className="font-black text-slate-800 uppercase tracking-wider text-sm">Letra Original</h3>
                                    <p className="text-xs text-slate-400 font-medium">Cole o texto com marcações (Parte A, B, Refrão...)</p>
                                </div>
                            </div>

                            <div className="flex items-center gap-2">
                                <button 
                                    type="button"
                                    onClick={handleLoadSample}
                                    className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 rounded-xl text-[10px] font-black uppercase tracking-wider transition-colors"
                                    title="Carregar exemplo pré-preenchido"
                                >
                                    <i className="fas fa-file-import mr-1"></i> Carregar Exemplo
                                </button>
                                {inputLyrics && (
                                    <button 
                                        type="button"
                                        onClick={handleClear}
                                        className="px-3 py-1.5 bg-slate-100 hover:bg-rose-50 hover:text-rose-600 text-slate-500 rounded-xl text-[10px] font-black uppercase tracking-wider transition-colors"
                                        title="Limpar texto"
                                    >
                                        <i className="fas fa-trash-alt mr-1"></i> Limpar
                                    </button>
                                )}
                            </div>
                        </div>

                        <div className="flex-1 min-h-[420px]">
                            <textarea
                                value={inputLyrics}
                                onChange={e => setInputLyrics(e.target.value)}
                                placeholder={`Cole sua letra aqui...\nExemplo:\nParte A\nLetra da primeira parte...\n\nRefrão\nLetra do refrão...`}
                                className="w-full h-full min-h-[420px] p-5 bg-slate-50 border border-slate-200/80 rounded-2xl font-mono text-xs sm:text-sm text-slate-800 leading-relaxed focus:bg-white focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all resize-none"
                            ></textarea>
                        </div>
                    </div>

                    {/* COLUNA 2: Resultado Formatado para IA */}
                    <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 flex flex-col space-y-4">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2.5">
                                <div className="w-8 h-8 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center font-black text-xs">
                                    2
                                </div>
                                <div>
                                    <h3 className="font-black text-slate-800 uppercase tracking-wider text-sm flex items-center gap-2">
                                        Letra Formatada <span className="px-2 py-0.5 bg-emerald-50 text-emerald-600 border border-emerald-100 rounded-full text-[9px] font-black">Pronta para IA</span>
                                    </h3>
                                    <p className="text-xs text-slate-400 font-medium">Estruturada com seções globais ([Verse], [Chorus])</p>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={handleCopy}
                                disabled={!formattedOutput}
                                className={`px-4 py-2 disabled:opacity-50 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-md active:scale-95 flex items-center gap-2 cursor-pointer ${
                                    copiedKey === 'formatted'
                                        ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20'
                                        : 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-600/20'
                                }`}
                            >
                                <i className={`fas ${copiedKey === 'formatted' ? 'fa-check' : 'fa-copy'}`}></i>
                                {copiedKey === 'formatted' ? 'Copiado!' : 'Copiar Formatado'}
                            </button>
                        </div>

                        <div className="flex-1 min-h-[420px] relative">
                            <textarea
                                readOnly
                                value={formattedOutput}
                                placeholder="A letra formatada aparecerá aqui..."
                                className="w-full h-full min-h-[420px] p-5 bg-slate-900 border border-slate-800 rounded-2xl font-mono text-xs sm:text-sm text-indigo-300 leading-relaxed focus:outline-none resize-none shadow-inner select-all"
                            ></textarea>
                        </div>

                        {/* Stats Bar */}
                        <div className="flex items-center justify-between px-4 py-3 bg-slate-50 rounded-2xl border border-slate-100 text-xs font-bold text-slate-500">
                            <div className="flex items-center gap-4">
                                <span><i className="fas fa-align-left text-indigo-500 mr-1.5"></i> {lineCount} linhas</span>
                                <span><i className="fas fa-file-word text-purple-500 mr-1.5"></i> {wordCount} palavras</span>
                            </div>
                            <span className="text-[10px] uppercase font-black tracking-wider text-indigo-600">
                                Formatação Automática Ativa
                            </span>
                        </div>
                    </div>

                </div>
            </div>
        </AuthenticatedLayout>
    );
}

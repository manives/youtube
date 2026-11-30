/**
 * Definições e validações completas de todas as redes sociais suportadas pela Zernio.
 * Usado para cadastro de perfis de compositores, validação em tempo real e marcações automáticas em publicações.
 */

export const ZERNIO_SUPPORTED_PLATFORMS = [
    {
        id: 'instagram',
        name: 'Instagram',
        icon: 'fab fa-instagram',
        color: 'from-pink-500 via-purple-500 to-orange-400',
        textColor: 'text-pink-600',
        bgColor: 'bg-pink-50',
        borderColor: 'border-pink-200',
        badgeColor: 'bg-gradient-to-r from-pink-500 to-purple-600 text-white',
        prefix: '@',
        placeholder: '@seuperfil',
        desc: 'Reels, Feed e Stories oficiais com marcação do autor',
        urlTemplate: 'https://www.instagram.com/{handle}',
        rulesDesc: '1 a 30 caracteres (letras, números, pontos e _). Sem pontos consecutivos.',
        isPrimary: true,
        category: 'social',
    },
    {
        id: 'tiktok',
        name: 'TikTok',
        icon: 'fab fa-tiktok',
        color: 'from-neutral-900 to-neutral-700',
        textColor: 'text-neutral-900',
        bgColor: 'bg-neutral-100',
        borderColor: 'border-neutral-200',
        badgeColor: 'bg-neutral-900 text-white',
        prefix: '@',
        placeholder: '@seuperfil',
        desc: 'Vídeos curtos e áudios virais de suas obras',
        urlTemplate: 'https://www.tiktok.com/@{handle}',
        rulesDesc: '2 a 24 caracteres (letras, números, pontos e _). Não pode terminar em ponto.',
        isPrimary: true,
        category: 'social',
    },
    {
        id: 'youtube',
        name: 'YouTube',
        icon: 'fab fa-youtube',
        color: 'from-red-600 to-red-500',
        textColor: 'text-red-600',
        bgColor: 'bg-red-50',
        borderColor: 'border-red-200',
        badgeColor: 'bg-red-600 text-white',
        prefix: '@',
        placeholder: '@seucanal',
        desc: 'Shorts, clipes oficiais e descrição dos vídeos',
        urlTemplate: 'https://www.youtube.com/@{handle}',
        rulesDesc: '3 a 30 caracteres (letras, números, pontos, hífens e _).',
        isPrimary: true,
        category: 'video',
    },
    {
        id: 'twitter',
        aliases: ['x'],
        name: 'X (Twitter)',
        icon: 'fab fa-x-twitter',
        color: 'from-slate-900 to-slate-800',
        textColor: 'text-slate-900',
        bgColor: 'bg-slate-100',
        borderColor: 'border-slate-200',
        badgeColor: 'bg-slate-900 text-white',
        prefix: '@',
        placeholder: '@seuperfil',
        desc: 'Anúncios de lançamentos e novidades em tempo real',
        urlTemplate: 'https://x.com/{handle}',
        rulesDesc: '1 a 15 caracteres (apenas letras, números e underlines; sem pontos ou traços).',
        isPrimary: true,
        category: 'social',
    },
    {
        id: 'facebook',
        name: 'Facebook',
        icon: 'fab fa-facebook-f',
        color: 'from-blue-600 to-blue-500',
        textColor: 'text-blue-600',
        bgColor: 'bg-blue-50',
        borderColor: 'border-blue-200',
        badgeColor: 'bg-blue-600 text-white',
        prefix: '',
        placeholder: 'seuperfil ou @pagina',
        desc: 'Páginas e perfis oficiais com links diretos',
        urlTemplate: 'https://www.facebook.com/{handle}',
        rulesDesc: '5 a 50 caracteres (letras, números e pontos).',
        isPrimary: true,
        category: 'social',
    },
    {
        id: 'threads',
        name: 'Threads',
        icon: 'fab fa-threads',
        color: 'from-neutral-900 to-black',
        textColor: 'text-neutral-900',
        bgColor: 'bg-neutral-100',
        borderColor: 'border-neutral-200',
        badgeColor: 'bg-neutral-900 text-white',
        prefix: '@',
        placeholder: '@seuperfil',
        desc: 'Comunidade e conversas rápidas sobre lançamentos',
        urlTemplate: 'https://www.threads.net/@{handle}',
        rulesDesc: '1 a 30 caracteres (mesmo padrão do Instagram).',
        isPrimary: true,
        category: 'social',
    },
    {
        id: 'linkedin',
        name: 'LinkedIn',
        icon: 'fab fa-linkedin-in',
        color: 'from-blue-700 to-blue-600',
        textColor: 'text-blue-700',
        bgColor: 'bg-blue-50',
        borderColor: 'border-blue-200',
        badgeColor: 'bg-blue-700 text-white',
        prefix: '',
        placeholder: 'in/seuperfil ou seuperfil',
        desc: 'Perfil profissional para gravadoras e parcerias corporativas',
        urlTemplate: 'https://www.linkedin.com/in/{handle}',
        rulesDesc: '3 a 100 caracteres (letras, números, hífens).',
        isPrimary: false,
        category: 'professional',
    },
    {
        id: 'pinterest',
        name: 'Pinterest',
        icon: 'fab fa-pinterest-p',
        color: 'from-red-700 to-red-600',
        textColor: 'text-red-700',
        bgColor: 'bg-red-50',
        borderColor: 'border-red-200',
        badgeColor: 'bg-red-700 text-white',
        prefix: '@',
        placeholder: '@seuperfil',
        desc: 'Pins visuais com capas e identidades das composições',
        urlTemplate: 'https://www.pinterest.com/{handle}',
        rulesDesc: '3 a 30 caracteres (letras, números e _).',
        isPrimary: false,
        category: 'visual',
    },
    {
        id: 'bluesky',
        name: 'Bluesky',
        icon: 'fab fa-bluesky',
        color: 'from-sky-500 to-blue-500',
        textColor: 'text-sky-600',
        bgColor: 'bg-sky-50',
        borderColor: 'border-sky-200',
        badgeColor: 'bg-sky-500 text-white',
        prefix: '@',
        placeholder: '@seuperfil.bsky.social',
        desc: 'Rede social descentralizada com alcance aos fãs',
        urlTemplate: 'https://bsky.app/profile/{handle}',
        rulesDesc: 'Handle no formato usuario.bsky.social ou domínio próprio.',
        isPrimary: false,
        category: 'social',
    },
    {
        id: 'reddit',
        name: 'Reddit',
        icon: 'fab fa-reddit-alien',
        color: 'from-orange-600 to-red-600',
        textColor: 'text-orange-600',
        bgColor: 'bg-orange-50',
        borderColor: 'border-orange-200',
        badgeColor: 'bg-orange-600 text-white',
        prefix: 'u/',
        placeholder: 'u/seuperfil',
        desc: 'Subreddits e comunidades de música e debate autoral',
        urlTemplate: 'https://www.reddit.com/user/{handle}',
        rulesDesc: '3 a 20 caracteres (letras, números, hífens e _).',
        isPrimary: false,
        category: 'community',
    },
    {
        id: 'snapchat',
        name: 'Snapchat',
        icon: 'fab fa-snapchat',
        color: 'from-yellow-400 to-amber-500',
        textColor: 'text-amber-600',
        bgColor: 'bg-amber-50',
        borderColor: 'border-amber-200',
        badgeColor: 'bg-yellow-400 text-slate-900',
        prefix: '@',
        placeholder: '@seuperfil',
        desc: 'Stories e Spotlight de trechos musicais',
        urlTemplate: 'https://www.snapchat.com/add/{handle}',
        rulesDesc: '3 a 15 caracteres (começa com letra; letras, números, pontos e hífens).',
        isPrimary: false,
        category: 'social',
    },
    {
        id: 'googlebusiness',
        name: 'Google Business Profile',
        icon: 'fab fa-google',
        color: 'from-blue-600 to-emerald-600',
        textColor: 'text-blue-600',
        bgColor: 'bg-blue-50',
        borderColor: 'border-blue-200',
        badgeColor: 'bg-blue-600 text-white',
        prefix: '',
        placeholder: 'Nome do Artista ou Estúdio no Google',
        desc: 'Ficha do artista ou estúdio no Google Maps e Pesquisa',
        urlTemplate: 'https://www.google.com/search?q={handle}',
        rulesDesc: 'Nome comercial ou link da empresa no Google (mínimo 3 caracteres).',
        isPrimary: false,
        category: 'business',
    },
    {
        id: 'telegram',
        name: 'Telegram',
        icon: 'fab fa-telegram-plane',
        color: 'from-sky-400 to-blue-500',
        textColor: 'text-sky-500',
        bgColor: 'bg-sky-50',
        borderColor: 'border-sky-200',
        badgeColor: 'bg-sky-500 text-white',
        prefix: '@',
        placeholder: '@seucanal ou @seuperfil',
        desc: 'Canal ou grupo de lançamentos e audições exclusivas',
        urlTemplate: 'https://t.me/{handle}',
        rulesDesc: '5 a 32 caracteres (começa com letra; letras, números e _).',
        isPrimary: false,
        category: 'messaging',
    },
    {
        id: 'discord',
        name: 'Discord',
        icon: 'fab fa-discord',
        color: 'from-indigo-600 to-indigo-500',
        textColor: 'text-indigo-600',
        bgColor: 'bg-indigo-50',
        borderColor: 'border-indigo-200',
        badgeColor: 'bg-indigo-600 text-white',
        prefix: '@',
        placeholder: '@seuperfil ou servidor',
        desc: 'Servidor comunitário de produtores e parceiros',
        urlTemplate: 'https://discord.com/users/{handle}',
        rulesDesc: '2 a 32 caracteres (minúsculas, números, pontos e _).',
        isPrimary: false,
        category: 'messaging',
    },
];

export const PLATFORM_MAP = ZERNIO_SUPPORTED_PLATFORMS.reduce((acc, p) => {
    acc[p.id] = p;
    if (p.aliases) {
        p.aliases.forEach(alias => { acc[alias] = p; });
    }
    return acc;
}, {});

/**
 * Normaliza a chave da plataforma (ex: 'x' -> 'twitter').
 */
export function normalizePlatformKey(key) {
    if (!key) return 'instagram';
    const k = String(key).toLowerCase().trim();
    if (k === 'x') return 'twitter';
    if (k === 'google_business' || k === 'google-business' || k === 'gmb') return 'googlebusiness';
    return k;
}

/**
 * Limpa o texto informado e extrai o identificador limpo,
 * tratando casos onde o usuário colou a URL completa da rede social.
 */
export function extractCleanSocialHandle(platform, rawInput) {
    if (!rawInput) return '';
    let str = String(rawInput).trim();
    if (!str) return '';

    // Se usuário colou URL completa
    if (/^https?:\/\//i.test(str) || /^(www\.)?(instagram|tiktok|facebook|twitter|x|youtube|threads|linkedin|pinterest|bsky|reddit|snapchat|t\.me|discord)\.(com|net|app|org|me)/i.test(str)) {
        try {
            // Se não tiver protocolo, adiciona para poder usar URL API
            const urlObj = new URL(str.startsWith('http') ? str : `https://${str}`);
            const pathname = urlObj.pathname.replace(/^\/+|\/+$/g, '');
            const segments = pathname.split('/').filter(Boolean);

            if (segments.length > 0) {
                if (segments[0] === 'in' && segments.length >= 2) {
                    str = segments[1];
                } else if (['user', 'add', 'profile', 'channel'].includes(segments[0]) && segments.length >= 2) {
                    str = segments[segments.length - 1];
                } else {
                    str = segments[segments.length - 1];
                }
            }
        } catch {
            // Fallback: regex manual
            str = str.replace(/^https?:\/\/[^/]+\//i, '').replace(/[/?#].*$/, '');
        }
    }

    const platformKey = normalizePlatformKey(platform);
    if (platformKey === 'reddit') {
        str = str.replace(/^u\//i, '');
    } else if (platformKey === 'linkedin') {
        str = str.replace(/^in\//i, '');
    }

    // Remove @ inicial para validação
    str = str.replace(/^@+/, '');
    return str.trim();
}

/**
 * Valida o nome de perfil / @handle de acordo com as regras exatas da rede social informada.
 */
export function validateSocialHandle(platform, rawInput) {
    const platformKey = normalizePlatformKey(platform);
    const meta = PLATFORM_MAP[platformKey];

    if (!meta) {
        return {
            valid: false,
            empty: false,
            platform: platformKey,
            handle: rawInput,
            cleanHandle: '',
            url: null,
            error: `Rede social "${platform}" não é homologada pela Zernio.`,
        };
    }

    const clean = extractCleanSocialHandle(platformKey, rawInput);

    // Campo vazio é válido (opcional)
    if (!clean) {
        return {
            valid: true,
            empty: true,
            platform: platformKey,
            handle: '',
            cleanHandle: '',
            url: null,
            error: null,
        };
    }

    let valid = true;
    let error = null;
    let formattedHandle = `@${clean}`;
    let url = meta.urlTemplate.replace('{handle}', clean);

    switch (platformKey) {
        case 'instagram':
        case 'threads':
            if (clean.length < 1 || clean.length > 30) {
                valid = false;
                error = 'O usuário deve ter entre 1 e 30 caracteres.';
            } else if (!/^[a-zA-Z0-9._]+$/.test(clean)) {
                valid = false;
                error = 'Contém caracteres inválidos. Use apenas letras, números, ponto e underline.';
            } else if (clean.startsWith('.') || clean.endsWith('.')) {
                valid = false;
                error = 'Não pode começar nem terminar com ponto final.';
            } else if (clean.includes('..')) {
                valid = false;
                error = 'Não pode conter pontos consecutivos (..).';
            }
            formattedHandle = `@${clean}`;
            break;

        case 'tiktok':
            if (clean.length < 2 || clean.length > 24) {
                valid = false;
                error = 'O usuário do TikTok deve ter entre 2 e 24 caracteres.';
            } else if (!/^[a-zA-Z0-9._]+$/.test(clean)) {
                valid = false;
                error = 'Use apenas letras, números, ponto e underline.';
            } else if (clean.endsWith('.')) {
                valid = false;
                error = 'O nome de usuário não pode terminar com ponto.';
            } else if (clean.includes('..')) {
                valid = false;
                error = 'Não pode conter pontos consecutivos (..).';
            }
            formattedHandle = `@${clean}`;
            break;

        case 'twitter':
            if (clean.length < 1 || clean.length > 15) {
                valid = false;
                error = 'O @ do X (Twitter) só pode ter entre 1 e 15 caracteres.';
            } else if (!/^[a-zA-Z0-9_]+$/.test(clean)) {
                valid = false;
                error = 'O X não permite pontos, traços ou espaços no @ (apenas letras, números e underlines).';
            }
            formattedHandle = `@${clean}`;
            break;

        case 'youtube':
            if (clean.length < 3 || clean.length > 30) {
                valid = false;
                error = 'O identificador do YouTube deve ter entre 3 e 30 caracteres.';
            } else if (!/^[a-zA-Z0-9._-]+$/.test(clean)) {
                valid = false;
                error = 'Use apenas letras, números, pontos, hífens ou underlines.';
            }
            formattedHandle = `@${clean}`;
            break;

        case 'facebook':
            if (clean.length < 5 || clean.length > 50) {
                valid = false;
                error = 'O nome da página ou perfil deve ter entre 5 e 50 caracteres.';
            } else if (!/^[a-zA-Z0-9.]+$/.test(clean)) {
                valid = false;
                error = 'Use apenas letras, números e pontos.';
            } else if (clean.includes('..')) {
                valid = false;
                error = 'Não pode conter pontos consecutivos.';
            }
            formattedHandle = clean;
            break;

        case 'linkedin':
            if (clean.length < 3 || clean.length > 100) {
                valid = false;
                error = 'O identificador do LinkedIn deve ter entre 3 e 100 caracteres.';
            } else if (!/^[a-zA-Z0-9-_]+$/.test(clean)) {
                valid = false;
                error = 'Use apenas letras, números, hífens e underlines.';
            }
            formattedHandle = `in/${clean}`;
            break;

        case 'pinterest':
            if (clean.length < 3 || clean.length > 30) {
                valid = false;
                error = 'O usuário do Pinterest deve ter entre 3 e 30 caracteres.';
            } else if (!/^[a-zA-Z0-9_]+$/.test(clean)) {
                valid = false;
                error = 'Use apenas letras, números e underlines.';
            }
            formattedHandle = `@${clean}`;
            break;

        case 'bluesky':
            if (clean.length < 3 || clean.length > 100) {
                valid = false;
                error = 'O handle do Bluesky deve ter no mínimo 3 caracteres.';
            } else if (!/^[a-zA-Z0-9._-]+$/.test(clean)) {
                valid = false;
                error = 'Contém caracteres inválidos para o Bluesky.';
            }
            const bskyHandle = clean.includes('.') ? clean : `${clean}.bsky.social`;
            formattedHandle = `@${bskyHandle}`;
            url = meta.urlTemplate.replace('{handle}', bskyHandle);
            break;

        case 'reddit':
            if (clean.length < 3 || clean.length > 20) {
                valid = false;
                error = 'O usuário do Reddit deve ter entre 3 e 20 caracteres.';
            } else if (!/^[a-zA-Z0-9_-]+$/.test(clean)) {
                valid = false;
                error = 'Use apenas letras, números, hífens ou underlines.';
            }
            formattedHandle = `u/${clean}`;
            break;

        case 'snapchat':
            if (clean.length < 3 || clean.length > 15) {
                valid = false;
                error = 'O usuário do Snapchat deve ter entre 3 e 15 caracteres.';
            } else if (!/^[a-zA-Z][a-zA-Z0-9._-]+[a-zA-Z0-9]$/.test(clean)) {
                valid = false;
                error = 'Deve começar com letra e conter apenas letras, números, pontos e traços.';
            }
            formattedHandle = `@${clean}`;
            break;

        case 'googlebusiness':
            if (clean.length < 3) {
                valid = false;
                error = 'Informe o nome comercial ou identificador com pelo menos 3 caracteres.';
            }
            formattedHandle = clean;
            url = meta.urlTemplate.replace('{handle}', encodeURIComponent(clean));
            break;

        case 'telegram':
            if (clean.length < 5 || clean.length > 32) {
                valid = false;
                error = 'O usuário do Telegram deve ter entre 5 e 32 caracteres.';
            } else if (!/^[a-zA-Z][a-zA-Z0-9_]{4,31}$/.test(clean)) {
                valid = false;
                error = 'Deve começar com letra e conter apenas letras, números e underlines.';
            }
            formattedHandle = `@${clean}`;
            break;

        case 'discord':
            if (clean.length < 2 || clean.length > 32) {
                valid = false;
                error = 'O usuário do Discord deve ter entre 2 e 32 caracteres.';
            } else if (!/^[a-zA-Z0-9._]+$/.test(clean)) {
                valid = false;
                error = 'Contém caracteres inválidos para o Discord.';
            }
            formattedHandle = `@${clean}`;
            break;

        default:
            formattedHandle = `@${clean}`;
            break;
    }

    return {
        valid,
        empty: false,
        platform: platformKey,
        handle: formattedHandle,
        cleanHandle: clean,
        url,
        error,
    };
}

/**
 * Converte qualquer entrada de redes sociais (JSON, objeto ou string legada)
 * em um mapa normalizado { instagram: '@handle', tiktok: '@handle', ... }
 */
export function parseSocialNetworks(rawInput) {
    if (!rawInput) return {};

    if (typeof rawInput === 'object' && !Array.isArray(rawInput)) {
        return { ...rawInput };
    }

    if (typeof rawInput === 'string') {
        const trimmed = rawInput.trim();
        if (!trimmed) return {};

        if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
            try {
                const parsed = JSON.parse(trimmed);
                if (parsed && typeof parsed === 'object') {
                    return parsed;
                }
            } catch {
                // ignorar erro e tratar como string avulsa
            }
        }

        // Formato legado: string única do Instagram
        const handle = trimmed.startsWith('@') ? trimmed : `@${trimmed}`;
        return { instagram: handle };
    }

    return {};
}

/**
 * Constrói a URL direta para o perfil na rede social.
 */
export function buildSocialProfileUrl(platform, rawInput) {
    const res = validateSocialHandle(platform, rawInput);
    return res.url || null;
}

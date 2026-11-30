/**
 * Utilitário de pré-carregamento e cache em memória de imagens
 * (ilustrações do wizard TopAgendas e avatares de compositores/usuários).
 */

export const TOP_AGENDA_WIZARD_TOPBAR_IMAGE = '/images/rodas/topbar.png';

export const TOP_AGENDA_WIZARD_STEPS = [
    { num: 1, label: 'Quando?', navImage: '/images/rodas/nav1.png', faseImage: '/images/rodas/fase1.png' },
    { num: 2, label: 'Quanto?', navImage: '/images/rodas/nav2.png', faseImage: '/images/rodas/fase2.png' },
    { num: 3, label: 'Projeto', navImage: '/images/rodas/nav5.png', faseImage: '/images/rodas/fase5.png' },
    { num: 4, label: 'Com quem?', navImage: '/images/rodas/nav3.png', faseImage: '/images/rodas/fase3.png' },
    { num: 5, label: 'Detalhes', navImage: '/images/rodas/nav4.png', faseImage: '/images/rodas/fase4.png' },
    { num: 6, label: 'Recorrência', navImage: '/images/rodas/nav6.png', faseImage: '/images/rodas/fase6.png' },
];

export const TOP_AGENDA_WIZARD_IMAGES = [
    TOP_AGENDA_WIZARD_TOPBAR_IMAGE,
    ...TOP_AGENDA_WIZARD_STEPS.map((s) => s.navImage),
    ...TOP_AGENDA_WIZARD_STEPS.map((s) => s.faseImage),
];

const MAX_CACHED_IMAGES = 500;
const pinnedUrls = new Set(TOP_AGENDA_WIZARD_IMAGES);
const decodedImageCache = new Map();
const inflightRequests = new Map();
const injectedPreloadLinks = new Set();

/**
 * Resolve a melhor URL de avatar para um usuário/compositor,
 * priorizando a miniatura WebP 200px quando disponível.
 */
export const getComposerPhotoUrl = (user) => {
    if (!user) return null;

    const photo =
        user.photo_thumb_url ||
        user.profile_photo_thumbnails?.['200'] ||
        user.photo_thumbnails?.['200'] ||
        user.photo_url ||
        user.profile_photo_url ||
        user.photo ||
        user.profile_photo;

    if (!photo || typeof photo !== 'string') return null;

    if (
        photo.startsWith('http://') ||
        photo.startsWith('https://') ||
        photo.startsWith('blob:') ||
        photo.startsWith('data:')
    ) {
        return photo;
    }

    const cleanPath = photo.replace(/^(\/|storage\/|public\/)+/, '');
    return `/storage/${cleanPath}`;
};

const pruneCacheIfNeeded = () => {
    if (decodedImageCache.size <= MAX_CACHED_IMAGES) return;
    for (const key of decodedImageCache.keys()) {
        if (decodedImageCache.size <= MAX_CACHED_IMAGES) break;
        if (!pinnedUrls.has(key)) {
            decodedImageCache.delete(key);
        }
    }
};

/**
 * Injeta <link rel="preload" as="image"> no <head> para imagens críticas (sem duplicação).
 */
export const injectImagePreloadLinks = (urls = []) => {
    if (typeof document === 'undefined' || !document.head) return;

    urls.forEach((url) => {
        if (!url || typeof url !== 'string' || injectedPreloadLinks.has(url)) return;
        injectedPreloadLinks.add(url);

        const existing = document.head.querySelector(`link[rel="preload"][as="image"][href="${CSS.escape ? CSS.escape(url) : url}"]`);
        if (existing) return;

        const link = document.createElement('link');
        link.rel = 'preload';
        link.as = 'image';
        link.href = url;
        document.head.appendChild(link);
    });
};

/**
 * Pré-carrega e decodifica uma única imagem mantendo a referência em memória.
 */
export const preloadImage = (url, { priority = 'auto' } = {}) => {
    if (typeof window === 'undefined' || !url || typeof url !== 'string') {
        return Promise.resolve(false);
    }

    if (decodedImageCache.has(url)) {
        return Promise.resolve(true);
    }

    if (inflightRequests.has(url)) {
        return inflightRequests.get(url);
    }

    const promise = new Promise((resolve) => {
        const img = new window.Image();
        img.decoding = 'async';
        if ('fetchPriority' in img) {
            img.fetchPriority = priority;
        }

        const finish = (ok) => {
            inflightRequests.delete(url);
            if (ok) {
                decodedImageCache.set(url, img);
                pruneCacheIfNeeded();
            }
            resolve(ok);
        };

        img.onload = () => {
            if (typeof img.decode === 'function') {
                img.decode().then(() => finish(true)).catch(() => finish(true));
            } else {
                finish(true);
            }
        };

        img.onerror = () => finish(false);
        img.src = url;
    });

    inflightRequests.set(url, promise);
    return promise;
};

/**
 * Pré-carrega uma lista de URLs com concorrência controlada e deduplicação.
 */
export const preloadImages = (urls = [], { concurrency = 6, priority = 'auto' } = {}) => {
    if (typeof window === 'undefined' || !Array.isArray(urls) || urls.length === 0) {
        return Promise.resolve([]);
    }

    const uniquePending = [];
    const seen = new Set();

    for (const url of urls) {
        if (!url || typeof url !== 'string' || seen.has(url) || decodedImageCache.has(url)) {
            continue;
        }
        seen.add(url);
        uniquePending.push(url);
    }

    if (uniquePending.length === 0) {
        return Promise.resolve([]);
    }

    let index = 0;
    const workerCount = Math.min(Math.max(1, concurrency), uniquePending.length);

    const workers = Array.from({ length: workerCount }, async () => {
        while (index < uniquePending.length) {
            const currentUrl = uniquePending[index++];
            await preloadImage(currentUrl, { priority });
        }
    });

    return Promise.all(workers);
};

/**
 * Pré-carrega todas as 13 imagens do wizard de Nova Roda de Composição.
 */
export const preloadTopAgendaWizardImages = () => {
    injectImagePreloadLinks(TOP_AGENDA_WIZARD_IMAGES);
    return preloadImages(TOP_AGENDA_WIZARD_IMAGES, { concurrency: 6, priority: 'high' });
};

/**
 * Extrai e pré-carrega os avatares únicos de uma lista de usuários/compositores.
 */
export const preloadUserAvatars = (users = [], { concurrency = 6, priority = 'low' } = {}) => {
    if (!Array.isArray(users) || users.length === 0) {
        return Promise.resolve([]);
    }

    const urls = users
        .map((u) => getComposerPhotoUrl(u))
        .filter(Boolean);

    return preloadImages(urls, { concurrency, priority });
};

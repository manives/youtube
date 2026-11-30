/**
 * Browser Session UUID
 *
 * Gera um UUID único por visitante, persistido no localStorage.
 * Usado para correlacionar buscas em /explorar com audições em /p/{slug}.
 * Chave: ct_browser_session
 */

function generateUUID() {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
        return crypto.randomUUID();
    }
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
        const r = Math.random() * 16 | 0;
        const v = c === 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
    });
}

const STORAGE_KEY = 'ct_browser_session';

/**
 * Retorna o Browser Session UUID deste visitante.
 * Se ainda não existir, gera e persiste no localStorage.
 */
export function getBrowserSessionId() {
    try {
        let id = localStorage.getItem(STORAGE_KEY);
        if (!id) {
            id = generateUUID();
            localStorage.setItem(STORAGE_KEY, id);
        }
        return id;
    } catch {
        // Fallback para ambientes sem localStorage (ex: SSR)
        return generateUUID();
    }
}

/**
 * Audio Math & Utilities for Audio DSP
 */

export const MIN_DB = -140;

/**
 * Converte valor linear (amplitude) para dBFS
 * @param {number} linear - Amplitude entre 0 e 1+
 * @returns {number} Nível em dBFS
 */
export function linearToDb(linear) {
    const abs = Math.abs(linear);
    if (abs < 1e-7) return MIN_DB;
    return 20 * Math.log10(abs);
}

/**
 * Converte dBFS para amplitude linear
 * @param {number} db - Nível em dBFS
 * @returns {number} Amplitude linear
 */
export function dbToLinear(db) {
    if (db <= MIN_DB) return 0;
    return Math.pow(10, db / 20);
}

/**
 * Formata segundos para MM:SS.mmm
 * @param {number} seconds 
 * @returns {string} Ex: "01:08.231"
 */
export function formatTimeWithMs(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) return '00:00.000';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 1000);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(ms).padStart(3, '0')}`;
}

/**
 * Formata segundos para MM:SS
 * @param {number} seconds 
 * @returns {string} Ex: "01:08"
 */
export function formatTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Formata dB com sinal e 1 casa decimal
 * @param {number} db 
 * @param {string} unit - 'dBFS' ou 'dBTP'
 * @returns {string} Ex: "0.0 dBFS", "-0.3 dBTP"
 */
export function formatDb(db, unit = 'dBFS') {
    if (!Number.isFinite(db) || db <= MIN_DB) return `-∞ ${unit}`;
    const sign = db > 0 ? '+' : '';
    return `${sign}${db.toFixed(1)} ${unit}`;
}

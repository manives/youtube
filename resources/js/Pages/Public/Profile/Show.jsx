import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { Head, Link, usePage, useForm, router } from '@inertiajs/react';
import axios from 'axios';
import { getBrowserSessionId } from '@/utils/browserSession';
import ProColorPicker from '@/Components/ProColorPicker';
import PhoneInput from '@/Components/DashboardV2/Form/PhoneInput';
import Cropper from 'react-easy-crop';
import Swal from 'sweetalert2';
import LoginForm from '@/Components/Auth/LoginForm';
import RegisterForm from '@/Components/Auth/RegisterForm';
import AuthCard from '@/Components/Auth/AuthCard';
import ForgotForm from '@/Components/Auth/ForgotForm';
import PhotoMandatoryView from '@/Components/Auth/PhotoMandatoryView';
import ImageCropModal from '@/components/DashboardV2/Modals/ImageCropModal';
import Checkout from '@/Components/Checkout';
import LuckyWheelModal from '@/Components/LuckyWheelModal';
import ConsentBlocker from '@/Components/ConsentBlocker';
import { customLoaderHtml } from '@/utils/paymentAnimations';
import UnlockPreviewModal from '@/Components/Public/Profile/UnlockPreviewModal';
import { IconVinil, IconAudicao, IconSacolaHits, IconUser, IconLupa, IconTema } from '@/components/Public/Profile/VitrineIcons';
import FullAnimatedLogo from '@/Components/DashboardV2/FullAnimatedLogo';
import VitrineMusicBackground from '@/components/Public/Profile/VitrineMusicBackground';
import MusicCoverImage from '@/Components/Common/MusicCoverImage';
import UserProfileImage from '@/Components/Common/UserProfileImage';
import { audioPitchEngine } from '@/Audio/AudioPitchEngine';
import PitchBpmControlModal from '@/components/Player/PitchBpmControlModal';
import { karaokeEffects } from '@/Audio/KaraokeEffectsEngine';
import { usePwaInstall, openExternalOrApp } from '@/hooks/usePwaInstall';
import PwaInstallModal from '@/Components/PwaInstallModal';

// Persistent Audio Cache Storage: armazena os arquivos de áudio no cache persistente do navegador (disco),
// evitando downloads repetidos a cada reload e garantindo reprodução e seek instantâneos no refrão via Blob URLs.
const AUDIO_CACHE_NAME = 'compositortop-audio-v2';

const getCachedAudioBlobUrl = async (audioUrl) => {
    if (!audioUrl || typeof window === 'undefined' || !('caches' in window)) return null;
    try {
        const cache = await caches.open(AUDIO_CACHE_NAME);
        const match = await cache.match(audioUrl);
        if (match) {
            const blob = await match.blob();
            if (blob && blob.size > 1000) {
                return URL.createObjectURL(blob);
            }
        }
    } catch (e) {}
    return null;
};

const cacheAudioBlob = async (audioUrl) => {
    if (!audioUrl || typeof window === 'undefined') return null;
    try {
        if ('caches' in window) {
            try {
                const cache = await caches.open(AUDIO_CACHE_NAME);
                const match = await cache.match(audioUrl);
                if (match) {
                    const blob = await match.blob();
                    if (blob && blob.size > 1000) {
                        return URL.createObjectURL(blob);
                    }
                }
            } catch (_) {}
        }

        const res = await fetch(audioUrl);
        if (!res.ok) return null;

        if ('caches' in window) {
            try {
                const cache = await caches.open(AUDIO_CACHE_NAME);
                await cache.put(audioUrl, res.clone());
            } catch (_) {}
        }

        const blob = await res.blob();
        if (blob && blob.size > 1000) {
            return URL.createObjectURL(blob);
        }
    } catch (e) {}
    return null;
};

// Helper universal e seguro para extrair o ponto inicial do refrão em segundos
const getChorusStart = (track, mode = 'prod') => {
    if (!track) return 0;
    let settings = track.chorus_settings;
    if (typeof settings === 'string') {
        try { settings = JSON.parse(settings); } catch (_) {}
    }
    const val = (mode === 'prod' || mode === 'playback')
        ? settings?.prod?.start
        : settings?.pre?.start;
    const num = Number(val);
    return isFinite(num) && num > 0 ? num : 0;
};


// Injeção de Animações CSS Customizadas para a Wishlist
const GlobalAppStyles = () => (
    <style>{`
        @keyframes heart-pulse {
            0% { transform: scale(1); }
            50% { transform: scale(1.15); }
            100% { transform: scale(1); }
        }
        @keyframes radar-wave {
            0% { transform: scale(1); opacity: 0.8; border-width: 2px; }
            100% { transform: scale(3.5); opacity: 0; border-width: 1px; }
        }
        .animate-heart-pulse {
            animation: heart-pulse 0.8s ease-in-out infinite;
        }
        .animate-radar {
            position: absolute;
            border: 2px solid white;
            border-radius: 50%;
            pointer-events: none;
            animation: radar-wave 1.5s cubic-bezier(0.21, 0.53, 0.56, 0.8) infinite;
        }
        @keyframes spin-slow {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
        }
        .animate-spin-slow {
            animation: spin-slow 4s linear infinite;
        }
        @keyframes vitrola-pan-x {
            0% {
                transform: translate3d(-8%, 0, 0);
            }
            100% {
                transform: translate3d(8%, 0, 0);
            }
        }
        @keyframes vitrola-pan-y {
            0% {
                transform: translate3d(0, -7%, 0) scale(1.0);
            }
            100% {
                transform: translate3d(0, 7%, 0) scale(1.06);
            }
        }
        .animate-vitrola-pan-x {
            animation: vitrola-pan-x 44s ease-in-out infinite alternate;
            will-change: transform;
            backface-visibility: hidden;
            transform-style: preserve-3d;
        }
        .animate-vitrola-pan-y {
            animation: vitrola-pan-y 59s ease-in-out infinite alternate;
            will-change: transform;
            backface-visibility: hidden;
            transform-style: preserve-3d;
        }
        @keyframes vitrine-fade-in {
            0% { opacity: 0; }
            100% { opacity: 1; }
        }
        @keyframes vitrine-fade-out {
            0% { opacity: 1; }
            100% { opacity: 0; }
        }
        .vitrine-cover-fade-in {
            animation: vitrine-fade-in 2000ms ease-in-out forwards;
            -webkit-animation: vitrine-fade-in 2000ms ease-in-out forwards;
            will-change: opacity;
            -webkit-backface-visibility: hidden;
            backface-visibility: hidden;
        }
        .vitrine-cover-fade-out {
            animation: vitrine-fade-out 2000ms ease-in-out forwards;
            -webkit-animation: vitrine-fade-out 2000ms ease-in-out forwards;
            will-change: opacity;
            -webkit-backface-visibility: hidden;
            backface-visibility: hidden;
        }
        .animate-vitrola-ocean-wave {
            animation: vitrola-pan-x 44s ease-in-out infinite alternate;
            will-change: transform;
        }
        .vinyl-cover-container {
            perspective: 1000px;
        }
        .vinyl-disc {
            transition: transform 0.6s cubic-bezier(0.4, 0, 0.2, 1), left 0.6s ease;
        }
        .vinyl-cover-container:hover .vinyl-disc {
            transform: translateX(40px) rotate(45deg);
        }

        /* FLYING ANIMATION */
        @keyframes fly-to-nav {
            0% { transform: translate(0, 0) scale(1.5) rotate(0deg); opacity: 0; }
            10% { opacity: 1; }
            40% { transform: translate(var(--mid-x), var(--mid-y)) scale(2) rotate(180deg); opacity: 1; }
            100% { transform: translate(var(--end-x), var(--end-y)) scale(0) rotate(360deg); opacity: 0; }
        }
        .flying-item {
            position: fixed;
            pointer-events: none;
            z-index: 9999;
            animation: fly-to-nav 0.8s cubic-bezier(0.165, 0.84, 0.44, 1) forwards;
        }
        @keyframes sway {
            0% { transform: rotate(-1deg) scale(1.02); }
            50% { transform: rotate(1deg) scale(1.03); }
            100% { transform: rotate(-1deg) scale(1.02); }
        }
        .animate-sway {
            animation: sway 6s ease-in-out infinite;
        }
        @keyframes radar-pulse {
            0% { transform: scale(0.8); opacity: 1; }
            100% { transform: scale(2.5); opacity: 0; }
        }
        @keyframes hand-touch {
            0%, 100% { transform: translate(0, 0) scale(1); }
            50% { transform: translate(-30px, 30px) scale(0.9) rotate(-10deg); }
        }
        @keyframes wheel-shake {
            0%, 100% { transform: rotate(0deg) scale(1); }
            25% { transform: rotate(1deg) scale(0.99); }
            50% { transform: rotate(-1deg) scale(1.01); }
            75% { transform: rotate(1deg) scale(0.99); }
        }
        .animate-radar-slow {
            animation: radar-pulse 3s infinite;
        }
        .animate-radar-fast {
            animation: radar-pulse 2s infinite;
        }
        .animate-hand-touch {
            animation: hand-touch 2s infinite ease-in-out;
        }
        .animate-wheel-shake {
            animation: wheel-shake 0.15s infinite;
        }
        @keyframes musicBar1 {
            0%, 100% { height: 30%; }
            50% { height: 80%; }
        }
        @keyframes musicBar2 {
            0%, 100% { height: 100%; }
            50% { height: 30%; }
        }
        @keyframes musicBar3 {
            0%, 100% { height: 50%; }
            50% { height: 100%; }
        }
        @keyframes waveFlow {
            0% { transform: translateY(0); }
            100% { transform: translateY(-50%); }
        }
        @keyframes slideUpModal {
            0%   { transform: translateY(100%); opacity: 0; }
            100% { transform: translateY(0);    opacity: 1; }
        }
        .search-modal-panel {
            animation: slideUpModal 0.35s cubic-bezier(0.32, 0.72, 0, 1) forwards;
        }
        .search-filter-row {
            display: flex;
            align-items: center;
            gap: 12px;
            padding: 11px 0;
            border-bottom: 1px solid #e5e7eb;
        }
        .search-filter-row:last-child {
            border-bottom: none;
        }
        .search-icon-wrap {
            width: 32px;
            height: 32px;
            border-radius: 50%;
            background: #f3f4f6;
            display: flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
        }
        .search-field-label {
            width: 110px;
            font-size: 13px;
            font-weight: 600;
            color: #374151;
            flex-shrink: 0;
        }
        .search-field-input {
            flex: 1;
            font-size: 12px;
            background-color: #f9fafb;
            border: 1px solid #e5e7eb;
            border-radius: 8px;
            padding: 6px 12px;
            outline: none;
            color: #374151;
            transition: all 0.2s ease;
        }
        .search-field-input:focus {
            border-color: #6366f1;
            background-color: #ffffff;
            outline: none;
        }
        .search-field-input::placeholder {
            color: #9ca3af;
        }
        .search-field-select {
            flex: 1;
            font-size: 12px;
            background-color: #f9fafb;
            border: 1px solid #e5e7eb;
            border-radius: 8px;
            padding: 6px 12px;
            outline: none;
            color: #374151;
            cursor: pointer;
            transition: all 0.2s ease;
        }
        .search-field-select:focus {
            border-color: #6366f1;
            background-color: #ffffff;
            outline: none;
        }
        .toolbar-btn {
            background-color: white;
            transition: all 0.3s ease;
        }
        .toolbar-btn:hover {
            background-color: var(--nav-hover-bg) !important;
            border-color: var(--nav-hover-bg) !important;
        }
        .toolbar-btn:hover .toolbar-icon-svg {
            background-color: white !important;
            opacity: 1 !important;
        }
        .toolbar-btn:hover .toolbar-icon-font {
            color: white !important;
            opacity: 1 !important;
        }
        .nav-tooltip {
            border-color: var(--nav-hover-bg) !important;
            border-width: 1px;
            border-style: solid;
        }
        .nav-tooltip::after {
            content: '';
            position: absolute;
            top: 100%;
            left: 50%;
            transform: translateX(-50%);
            border-width: 5px;
            border-style: solid;
            border-color: var(--nav-hover-bg) transparent transparent transparent;
        }
    `}</style>
);

/**
 * Converte o campo 'composers' em uma string legível.
 */
function formatComposers(composers, music = null) {
    try {
        // Tenta extrair de todas as variantes possíveis do banco de dados
        let data = composers;
        if (!data && music) {
            data = music.composer_names || 
                   music.composers_names || 
                   music.composer_name || 
                   music.composers || 
                   music.composer ||
                   music.authors;
        }

        if (!data) return '—';
        if (typeof data === 'string') return data || '—';
        if (Array.isArray(data)) {
            if (data.length === 0) return '—';
            return data
                .map(c => {
                    if (typeof c === 'string') return c;
                    if (c && typeof c === 'object') return c.name || '?';
                    return '?';
                })
                .filter(Boolean)
                .join(', ') || '—';
        }
        if (typeof data === 'object' && data.name) return data.name;
        return '—';
    } catch (e) {
        return '—';
    }
}

/**
 * Formata segundos para MM:SS (ou retorna string formatada se legada)
 */
function formatTime(val) {
    if (!val) return '--:--';
    if (typeof val === 'string' && val.includes(':')) return val;
    const seconds = parseInt(val);
    if (isNaN(seconds)) return '--:--';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

/**
 * Normaliza letras transcritas colocando o texto em linha única e quebrando
 * a partir das ocorrências de caracteres maiúsculos precedidos de espaço (normatização padrão do sistema).
 */
function formatLyricsClean(rawLyrics) {
    if (!rawLyrics || typeof rawLyrics !== 'string') return '';

    // 1. Remove tags HTML e timestamps de sincronia
    let cleaned = String(rawLyrics)
        .replace(/<[^>]+>/g, ' ')
        .replace(/\[\d{2}:\d{2}(?:\.\d{1,3})?\]/g, ' ');

    // 2. Coloca toda a letra em linha única com espaços simples normalizados
    cleaned = cleaned.replace(/\s+/g, ' ').trim();

    // 3. Quebra o texto a partir de cada caractere maiúsculo precedido de espaço
    cleaned = cleaned.replace(/ ([A-ZÁÉÍÓÚÂÊÎÔÛÃÕÇ])/g, '\n$1');

    return cleaned.trim();
}

/**
 * Faz parse das letras para o player sincronizado / legenda
 */
function parseLyrics(text, duration = 0) {
    if (!text) return [];
    
    const formatted = formatLyricsClean(text);
    const lines = formatted.split('\n').map(l => l.trim()).filter(Boolean);
    
    if (lines.length === 0) return [];

    const timePerLine = duration > 0 ? duration / lines.length : 0;
    return lines.map((line, i) => ({
        time: i * timePerLine,
        text: line
    }));
}

/**
 * Gera e baixa um arquivo TXT com todas as letras da audição perfeitamente formatadas em poesia
 */
const downloadAuditionTxt = (audition) => {
    if (!audition || !audition.items) return;
    
    let content = `AUDIÇÃO: ${audition.name?.toUpperCase()}\n`;
    content += `DATA: ${new Date().toLocaleDateString('pt-BR')}\n`;
    content += `COMPOSITOR.TOP\n`;
    content += `==========================================\n\n`;

    audition.items.forEach((item, index) => {
        const music = item.music;
        const lyrics = formatLyricsClean(music?.lyrics);
        const composersStr = formatComposers(null, music);
        
        content += `${index + 1}. TÍTULO: ${music?.title?.toUpperCase()}\n`;
        if (composersStr) {
            content += `COMPOSITORES: ${composersStr}\n`;
        }
        content += `\nLETRA:\n${lyrics || 'Sem letra cadastrada.'}\n`;
        content += `\n------------------------------------------\n\n`;
    });

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Letras_${audition.name?.replace(/\s+/g, '_')}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
};

const getCardBrand = (number) => {
    if (!number) return null;
    const brands = {
        visa: /^4/,
        mastercard: /^(5[1-5]|222[1-9]|22[3-9]|2[3-6]|27[0-1]|2720)/,
        amex: /^3[47]/,
        elo: /^(4011(78|79)|43(1274|8935)|45(1416|7393|763(1|2))|50(4175|6699|67[0-7][0-9]|90[0-7][0-9]|9280)|627780|63(6297|6368)|650(03[1-3]|03[5-9]|04[0-9]|05[0-1]|40[5-9]|4[1-3][0-9]|48[5-9]|49[0-9]|50[0-9]|51[0-1]|52[0-9]|53[0-8]))/,
        hipercard: /^606282/,
        hiper: /^(637095|637612|637599|637609|637568)/,
        diners: /^3(?:0[0-5]|[68])/,
        discover: /^6(?:011|5)/
    };
    for (const [brand, regex] of Object.entries(brands)) {
        if (regex.test(number)) return brand;
    }
    return null;
};

/**
 * Logo Animada com pontos que surgem em loop (do menor para o maior) ou Logo Customizada do Projeto
 */
const AnimatedLogo = ({ customLogo = null, className = "w-14 h-14", noBorder = false }) => (
    <div className={`rounded-full overflow-hidden flex items-center justify-center cursor-pointer active:scale-95 transition-all ${noBorder ? '' : 'shadow-lg border-2 border-slate-50'} bg-black ${className}`}>
        {customLogo ? (
            <img src={customLogo} alt="Logo" className="w-full h-full object-cover" />
        ) : (
            <svg viewBox="0 0 458 458" className="w-full h-full">
                <circle cx="228.673" cy="228.673" r="228.673" fill="black"/>
                <circle cx="62.7225" cy="251.35" r="39.327" fill="#24A719" className="animate-dot-large" style={{ transformOrigin: '62px 251px' }} />
                <circle cx="107.113" cy="320.803" r="24.2197" fill="#24A719" className="animate-dot-medium-large" style={{ transformOrigin: '107px 320px' }} />
                <circle cx="173.356" cy="345.023" r="16.0874" fill="#24A719" className="animate-dot-medium-small" style={{ transformOrigin: '173px 345px' }} />
                <circle cx="231.8" cy="333.203" r="11.8204" fill="#24A719" className="animate-dot-small" style={{ transformOrigin: '231px 333px' }} />
                <path d="M162.545 279.993C148.932 279.993 138.832 276.773 132.245 270.332C125.804 263.891 122.584 254.011 122.584 240.69V195.02H116.875C106.921 195.02 101.944 190.555 101.944 181.626C101.944 172.843 106.921 168.452 116.875 168.452H122.584V144.738C122.584 139.908 124.047 135.955 126.975 132.881C130.049 129.808 134.001 128.271 138.832 128.271C143.516 128.271 147.249 129.734 150.03 132.662C152.811 135.443 154.202 139.322 154.202 144.299V155.058C154.202 160.474 153.323 164.939 151.567 168.452H172.426C182.38 168.452 187.357 172.843 187.357 181.626C187.357 190.555 182.38 195.02 172.426 195.02H154.202V241.349C154.202 245.74 154.714 248.887 155.739 250.79C156.763 252.547 158.447 253.425 160.789 253.425C163.863 253.425 166.132 253.205 167.595 252.766C169.206 252.181 171.182 251.888 173.524 251.888C177.476 251.888 180.623 252.62 182.965 254.084C185.307 255.401 186.478 258.182 186.478 262.427C186.478 268.429 184.575 272.893 180.77 275.821C176.964 278.602 170.889 279.993 162.545 279.993ZM252.275 279.993C236.613 279.993 224.244 275.528 215.168 266.599C206.093 257.67 201.555 243.252 201.555 223.344C201.555 203.29 206.093 188.872 215.168 180.089C224.244 171.16 236.613 166.695 252.275 166.695C267.938 166.695 280.307 171.16 289.383 180.089C298.458 188.872 302.996 203.29 302.996 223.344C302.996 243.252 298.458 257.67 289.383 266.599C280.307 275.528 267.938 279.993 252.275 279.993ZM252.275 253.645C256.374 253.645 259.814 252.839 262.595 251.229C265.376 249.473 267.499 246.399 268.963 242.007C270.573 237.616 271.378 231.395 271.378 223.344C271.378 215.293 270.573 209.072 268.963 204.681C267.499 200.289 265.376 197.288 262.595 195.678C259.814 193.922 256.374 193.043 252.275 193.043C248.323 193.043 244.883 193.922 241.956 195.678C239.174 197.288 236.979 200.289 235.369 204.681C233.905 209.072 233.173 215.293 233.173 223.344C233.173 231.395 233.905 237.616 235.369 242.007C236.979 246.399 239.174 249.473 241.956 251.229C244.883 252.839 248.323 253.645 252.275 253.645ZM339.944 328.737C329.258 328.737 323.915 323.028 323.915 311.611V225.101C323.915 205.193 328.306 190.335 337.089 180.528C345.872 170.721 358.168 165.817 373.977 165.817C390.079 165.817 402.74 170.94 411.962 181.187C421.331 191.433 426.015 206.437 426.015 226.198C426.015 239.373 424.112 249.912 420.306 257.816C416.5 265.575 411.23 271.21 404.497 274.723C397.763 278.236 390.005 279.993 381.223 279.993C373.611 279.993 367.317 278.895 362.34 276.699C357.509 274.504 353.703 271.137 350.922 266.599C351.947 269.527 352.679 272.381 353.118 275.162C353.703 277.944 354.069 281.164 354.216 284.823C354.508 288.483 354.655 293.167 354.655 298.876V311.611C354.655 323.028 349.751 328.737 339.944 328.737ZM375.514 254.303C381.662 254.303 386.419 252.181 389.786 247.936C393.299 243.544 395.055 235.347 395.055 223.344C395.055 211.341 393.299 203.217 389.786 198.972C386.419 194.58 381.662 192.385 375.514 192.385C369.366 192.385 364.535 194.58 361.022 198.972C357.655 203.217 355.972 211.341 355.972 223.344C355.972 235.347 357.655 243.544 361.022 247.936C364.535 252.181 369.366 254.303 375.514 254.303Z" fill="white"/>
            </svg>
        )}
    </div>
);

// ─── Scarcity Mini Timer Component ───────────────────────────────────────────
const LuckyMiniTimer = ({ expiry, onExpire }) => {
    const [timeLeft, setTimeLeft] = useState(() => Math.max(0, expiry - Date.now()));
    
    useEffect(() => {
        const interval = setInterval(() => {
            const remaining = expiry - Date.now();
            if (remaining <= 0) {
                setTimeLeft(0);
                clearInterval(interval);
                onExpire?.();
                return;
            }
            setTimeLeft(remaining);
        }, 30);
        return () => clearInterval(interval);
    }, [expiry, onExpire]);

    const format = (ms) => {
        const totalSec = Math.floor(ms / 1000);
        const m = Math.floor(totalSec / 60);
        const s = totalSec % 60;
        const c = Math.floor((ms % 1000) / 10);
        return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(c).padStart(2, '0')}`;
    };

    if (timeLeft <= 0) return null;

    return (
        <span className="font-mono font-black tracking-tighter text-red-600 animate-pulse">
            {format(timeLeft)}
        </span>
    );
};


const MOOD_CATEGORIES = [
    {
        name: 'Positivos',
        moods: [
            { key: 'alegre', label: 'Alegre', icon: '😄' },
            { key: 'animado', label: 'Animado', icon: '🎉' },
            { key: 'inspirador', label: 'Inspirador', icon: '✨' },
            { key: 'motivacional', label: 'Motivacional', icon: '💪' },
            { key: 'festivo', label: 'Festivo', icon: '🎊' }
        ]
    },
    {
        name: 'Emocionais',
        moods: [
            { key: 'romantico', label: 'Romântico', icon: '❤️' },
            { key: 'emocional', label: 'Emocional', icon: '🥺' },
            { key: 'nostalgico', label: 'Nostálgico', icon: '🕰️' },
            { key: 'reflexivo', label: 'Reflexivo', icon: '🤔' }
        ]
    },
    {
        name: 'Negativos',
        moods: [
            { key: 'triste', label: 'Triste', icon: '😢' },
            { key: 'melancolico', label: 'Melancólico', icon: '🌧️' },
            { key: 'sombrio', label: 'Sombrio', icon: '🌑' },
            { key: 'raivoso', label: 'Raivoso', icon: '🔥' }
        ]
    },
    {
        name: 'Espirituais',
        moods: [
            { key: 'adorador', label: 'Adorador', icon: '🙌' },
            { key: 'contemplativo', label: 'Contemplativo', icon: '🙏' },
            { key: 'reverente', label: 'Reverente', icon: '⛪' }
        ]
    },
    {
        name: 'Intensos',
        moods: [
            { key: 'epico', label: 'Épico', icon: '🦅' },
            { key: 'dramatico', label: 'Dramático', icon: '🎭' },
            { key: 'poderoso', label: 'Poderoso', icon: '⚡' },
            { key: 'misterioso', label: 'Misterioso', icon: '🕵️' }
        ]
    },
    {
        name: 'Relaxantes',
        moods: [
            { key: 'calmo', label: 'Calmo', icon: '😌' },
            { key: 'sereno', label: 'Sereno', icon: '🕊️' },
            { key: 'relaxante', label: 'Relaxante', icon: '🍃' }
        ]
    },
    {
        name: 'Urbanos',
        moods: [
            { key: 'confiante', label: 'Confiante', icon: '😎' },
            { key: 'rebelde', label: 'Rebelde', icon: '🎸' },
            { key: 'sensual', label: 'Sensual', icon: '💋' }
        ]
    }
];

const INITIAL_MOODS = MOOD_CATEGORIES.flatMap(c => c.moods).reduce((acc, m) => { acc[m.key] = 0; return acc; }, {});

// ─────────────────────────────────────────────────────────────────────────────
// Algoritmo de Pitch / Autocorrelação & Notas Musicais para Avaliação Vocal
// ─────────────────────────────────────────────────────────────────────────────
const KARAOKE_NOTE_STRINGS = ["Dó", "Dó#", "Ré", "Ré#", "Mi", "Fá", "Fá#", "Sol", "Sol#", "Lá", "Lá#", "Si"];

const autoCorrelate = (buf, sampleRate) => {
    let SIZE = buf.length;
    let rms = 0;
    for (let i = 0; i < SIZE; i++) {
        const val = buf[i];
        rms += val * val;
    }
    rms = Math.sqrt(rms / SIZE);
    if (rms < 0.02) return -1; // Volume muito baixo / ruído de fundo ou silêncio

    let r1 = 0, r2 = SIZE - 1, thres = 0.2;
    for (let i = 0; i < SIZE / 2; i++) {
        if (Math.abs(buf[i]) < thres) { r1 = i; break; }
    }
    for (let i = 1; i < SIZE / 2; i++) {
        if (Math.abs(buf[SIZE - i]) < thres) { r2 = SIZE - i; break; }
    }

    buf = buf.slice(r1, r2);
    SIZE = buf.length;

    const c = new Array(SIZE).fill(0);
    for (let i = 0; i < SIZE; i++) {
        for (let j = 0; j < SIZE - i; j++) {
            c[i] = c[i] + buf[j] * buf[j + i];
        }
    }

    let d = 0;
    while (c[d] > c[d + 1]) d++;
    let maxval = -1, maxpos = -1;
    for (let i = d; i < SIZE; i++) {
        if (c[i] > maxval) {
            maxval = c[i];
            maxpos = i;
        }
    }
    let T0 = maxpos;
    if (T0 <= 0 || T0 >= SIZE) return -1;

    return sampleRate / T0;
};

const noteFromPitch = (frequency) => {
    if (frequency <= 0) return null;
    const noteNum = 12 * (Math.log(frequency / 440) / Math.log(2));
    const midi = Math.round(noteNum) + 69;
    const noteName = KARAOKE_NOTE_STRINGS[midi % 12];
    const octave = Math.floor(midi / 12) - 1;
    return `${noteName}${octave}`;
};

const ensureArray = (val) => {
    if (!val) return [];
    if (Array.isArray(val)) return val;
    if (typeof val === 'object') return Object.values(val);
    return [];
};

// ─────────────────────────────────────────────────────────────────────────────
// GlobalKaraokeBall — Bolinha saltitante do Karaokê em salto arqueado com ANTECIPAÇÃO (+1 Palavra)
// ─────────────────────────────────────────────────────────────────────────────
const GlobalKaraokeBall = ({ linesData, currentPlaybackTime, isAnyAudioPlaying, innerContainerRef, isActive = true }) => {
    const dataList = ensureArray(linesData);
    const [ballState, setBallState] = useState(null);
    const prevPosRef = useRef({ sIdx: -1, wIdx: -1 });
    const hasPlaybackStarted = isActive && ((currentPlaybackTime > 0) || isAnyAudioPlaying);

    useEffect(() => {
        if (!isActive || !hasPlaybackStarted || !dataList || dataList.length === 0 || !innerContainerRef.current) {
            setBallState(null);
            prevPosRef.current = { sIdx: -1, wIdx: -1 };
            return;
        }

        let currentActiveSIdx = -1;
        let currentActiveWIdx = -1;

        // 1. Localiza qual palavra/frase está tocando no tempo exato atual
        for (let s = 0; s < dataList.length; s++) {
            const item = dataList[s];
            if (item.isEmpty) continue;

            if (item.words && item.words.length > 0) {
                const wIndex = item.words.findIndex((w, idx) => {
                    const start = Number(w.start || 0);
                    const end = Number(w.end || 0);
                    const nextW = item.words[idx + 1];
                    const wEnd = nextW ? Number(nextW.start || end) : end;
                    return currentPlaybackTime >= (start - 0.05) && currentPlaybackTime < (wEnd + 0.05);
                });

                if (wIndex !== -1) {
                    currentActiveSIdx = s;
                    currentActiveWIdx = wIndex;
                    break;
                }
            } else {
                const nextSegment = dataList.slice(s + 1).find(l => !l.isEmpty);
                const segEnd = nextSegment ? Number(nextSegment.startTime || item.endTime) : Number(item.endTime || 0);
                if (currentPlaybackTime >= (item.startTime - 0.05) && currentPlaybackTime < (segEnd + 0.05)) {
                    currentActiveSIdx = s;
                    currentActiveWIdx = 0;
                    break;
                }
            }
        }

        // 2. Se nenhuma estiver ativa, verifica antes do início ou após o término
        if (currentActiveSIdx === -1) {
            const validItems = dataList.filter(l => !l.isEmpty);
            if (validItems.length > 0) {
                const firstItem = validItems[0];
                const lastItem = validItems[validItems.length - 1];
                if (currentPlaybackTime < (firstItem.startTime || 0)) {
                    currentActiveSIdx = dataList.indexOf(firstItem);
                    currentActiveWIdx = 0;
                } else if (currentPlaybackTime >= (lastItem.endTime || 0)) {
                    currentActiveSIdx = dataList.indexOf(lastItem);
                    currentActiveWIdx = (lastItem.words?.length || 1) - 1;
                }
            }
        }

        // 3. ANTECIPAÇÃO DA BOLINHA: Avança sempre +1 posição à frente da posição real
        let targetSIdx = currentActiveSIdx;
        let targetWIdx = currentActiveWIdx;

        if (currentActiveSIdx !== -1 && currentActiveWIdx !== -1) {
            const currentLine = dataList[currentActiveSIdx];
            if (currentLine && currentLine.words && currentLine.words.length > 0) {
                if (currentActiveWIdx + 1 < currentLine.words.length) {
                    // Avança para a próxima palavra da mesma linha
                    targetWIdx = currentActiveWIdx + 1;
                } else {
                    // Está na última palavra da linha atual -> Avança para a 1ª palavra da próxima linha com letra
                    const nextLineIdx = dataList.slice(currentActiveSIdx + 1).findIndex(l => !l.isEmpty && l.words && l.words.length > 0);
                    if (nextLineIdx !== -1) {
                        targetSIdx = currentActiveSIdx + 1 + nextLineIdx;
                        targetWIdx = 0;
                    }
                }
            }
        }

        if (targetSIdx !== -1 && targetWIdx !== -1) {
            const wordEl = document.getElementById(`karaoke-fs-word-${targetSIdx}-${targetWIdx}`);
            const innerEl = innerContainerRef.current;

            if (wordEl && innerEl) {
                const iRect = innerEl.getBoundingClientRect();
                const wRect = wordEl.getBoundingClientRect();

                const targetX = (wRect.left - iRect.left) + (wRect.width / 2);
                const targetY = (wRect.top - iRect.top) - 18;

                const isLineJump = prevPosRef.current.sIdx !== -1 && prevPosRef.current.sIdx !== targetSIdx;
                const isWordJump = prevPosRef.current.wIdx !== -1 && prevPosRef.current.wIdx !== targetWIdx;
                const isJump = isLineJump || isWordJump;

                prevPosRef.current = { sIdx: targetSIdx, wIdx: targetWIdx };

                setBallState({
                    x: targetX,
                    y: targetY,
                    key: `${targetSIdx}-${targetWIdx}`,
                    isJump,
                    isLineJump
                });
            }
        }
    }, [currentPlaybackTime, isAnyAudioPlaying, dataList, innerContainerRef, hasPlaybackStarted, isActive]);

    if (!isActive || !hasPlaybackStarted || !ballState) return null;

    return (
        <div
            className="pointer-events-none absolute z-40 transform -translate-x-1/2 -translate-y-1/2"
            style={{
                left: `${ballState.x}px`,
                top: `${ballState.y}px`,
                transition: ballState.isLineJump
                    ? 'left 0.38s cubic-bezier(0.25, 1, 0.5, 1), top 0.42s cubic-bezier(0.25, 1, 0.5, 1)'
                    : 'left 0.28s cubic-bezier(0.25, 1, 0.5, 1), top 0.25s ease-out'
            }}
        >
            <div className="relative flex items-center justify-center">
                <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-full bg-gradient-to-tr from-amber-400 via-orange-500 to-yellow-300 shadow-[0_0_25px_rgba(249,115,22,1)] ring-2 ring-white flex items-center justify-center animate-pulse">
                    <div className="w-2.5 h-2.5 rounded-full bg-white opacity-95"></div>
                </div>
            </div>
        </div>
    );
};

// ─────────────────────────────────────────────────────────────────────────────
// Extração cronológica de todas as palavras sincronizadas do modo "Por Palavra"
// ─────────────────────────────────────────────────────────────────────────────
const extractAllSyncedWords = (transcriptionData) => {
    if (!transcriptionData) return [];
    let list = transcriptionData;
    if (typeof list === 'string') {
        try { list = JSON.parse(list); } catch (_) { return []; }
    }
    if (!Array.isArray(list)) return [];

    const wordsList = [];
    list.forEach(segment => {
        if (segment.words && Array.isArray(segment.words) && segment.words.length > 0) {
            segment.words.forEach(w => {
                const text = (w.text || w.word || '').trim();
                if (text) {
                    wordsList.push({
                        text,
                        start: Number(w.start || 0),
                        end: Number(w.end || 0),
                        confidence: w.confidence ?? 1.0
                    });
                }
            });
        } else if (segment.text && String(segment.text).trim().length > 0) {
            const segWords = String(segment.text).trim().split(/\s+/).filter(Boolean);
            const segStart = Number(segment.startTime || 0);
            const segEnd = Number(segment.endTime || (segStart + 2));
            const segDur = Math.max(0.1, segEnd - segStart);
            const step = segDur / Math.max(1, segWords.length);
            segWords.forEach((wordText, idx) => {
                wordsList.push({
                    text: wordText,
                    start: Number((segStart + idx * step).toFixed(2)),
                    end: Number((segStart + (idx + 1) * step).toFixed(2)),
                    confidence: segment.confidence ?? 1.0
                });
            });
        }
    });
    return wordsList;
};

// ─────────────────────────────────────────────────────────────────────────────
// Helper para construir a Letra Completa corrigida sincronizada com o modo Por Palavra
// ─────────────────────────────────────────────────────────────────────────────
const buildKaraokeLyrics = (music, trackDuration = 180) => {
    if (!music) return [];

    const rawTranscription = music?.metadata?.transcription || music?.transcription || null;
    const allSyncedWords = extractAllSyncedWords(rawTranscription);

    // Texto da aba Letra Completa (prioridade absoluta para a letra corrigida)
    let lyricsText = (typeof music?.lyrics === 'string' && music.lyrics.trim()) ? music.lyrics.trim() : '';

    // Fallback se não houver lyrics salvo
    if (!lyricsText && Array.isArray(rawTranscription) && rawTranscription.length > 0) {
        lyricsText = rawTranscription.map(s => (s.text || '').trim()).filter(Boolean).join('\n');
    }

    const dur = (trackDuration && isFinite(trackDuration) && trackDuration > 0) ? trackDuration : (music?.duration || 180);

    if (!lyricsText) return [];

    const rawLines = lyricsText.split(/\r?\n/);
    let wordIndexCursor = 0;
    const result = [];

    rawLines.forEach((rawLine, lineIdx) => {
        const trimmed = rawLine.trim();
        if (!trimmed) {
            result.push({
                id: `line-${lineIdx}`,
                isEmpty: true,
                text: '',
                words: [],
                startTime: 0,
                endTime: 0
            });
            return;
        }

        const tokens = trimmed.split(/\s+/).filter(Boolean);
        const lineWords = [];

        tokens.forEach((token) => {
            let synced = null;
            if (allSyncedWords.length > 0 && wordIndexCursor < allSyncedWords.length) {
                synced = allSyncedWords[wordIndexCursor];
                wordIndexCursor++;
            }

            lineWords.push({
                text: token,
                start: synced ? Number(synced.start || 0) : 0,
                end: synced ? Number(synced.end || 0) : 0,
                confidence: synced ? (synced.confidence ?? 1.0) : 1.0,
                syncedIdx: wordIndexCursor - 1
            });
        });

        const lineStart = lineWords.length > 0 ? lineWords[0].start : 0;
        const lineEnd = lineWords.length > 0 ? lineWords[lineWords.length - 1].end : 0;

        result.push({
            id: `line-${lineIdx}`,
            isEmpty: false,
            text: trimmed,
            words: lineWords,
            startTime: lineStart,
            endTime: lineEnd
        });
    });

    // Fallback: Se não houver allSyncedWords (música sem transcrição prévia), interpola uniformemente pela duração
    if (allSyncedWords.length === 0 && result.length > 0) {
        const nonEmptyLines = result.filter(l => !l.isEmpty);
        if (nonEmptyLines.length > 0) {
            const lineDur = dur / nonEmptyLines.length;
            let currentSec = 0;
            result.forEach(l => {
                if (l.isEmpty) {
                    l.startTime = currentSec;
                    l.endTime = currentSec;
                    return;
                }
                const lStart = currentSec;
                const lEnd = currentSec + lineDur;
                currentSec = lEnd;
                l.startTime = lStart;
                l.endTime = lEnd;

                if (l.words.length > 0) {
                    const wDur = lineDur / l.words.length;
                    l.words.forEach((w, wIdx) => {
                        w.start = lStart + (wIdx * wDur);
                        w.end = lStart + ((wIdx + 1) * wDur);
                    });
                }
            });
        }
    } else if (allSyncedWords.length > 0) {
        // Ajuste fino para preencher palavras excedentes sem tempo zerado
        let lastKnownEnd = 0;
        result.forEach(l => {
            if (l.isEmpty) return;
            l.words.forEach(w => {
                if (w.start === 0 && w.end === 0 && lastKnownEnd > 0) {
                    w.start = lastKnownEnd;
                    w.end = lastKnownEnd + 0.35;
                    lastKnownEnd = w.end;
                } else if (w.end > 0) {
                    lastKnownEnd = Math.max(lastKnownEnd, w.end);
                }
            });
            if (l.words.length > 0) {
                l.startTime = l.words[0].start;
                l.endTime = l.words[l.words.length - 1].end;
            }
        });
    }

    return result;
};

// ─────────────────────────────────────────────────────────────────────────────
// Helper para categorizar o nível vocal baseado na pontuação real (0 a 100)
// ─────────────────────────────────────────────────────────────────────────────
const getKaraokeVocalLevel = (scoreVal) => {
    if (!scoreVal || scoreVal <= 0) return { level: 'SEM SCORE', badge: 'Nenhuma pontuação registrada' };
    if (scoreVal >= 97) return { level: 'DIAMANTE PRO', badge: 'Interpretação Impecável' };
    if (scoreVal >= 90) return { level: 'DIAMANTE', badge: 'Interpretação Hitmaker' };
    if (scoreVal >= 80) return { level: 'OURO MASTER', badge: 'Expressão & Timbre Superior' };
    if (scoreVal >= 70) return { level: 'PROFISSIONAL', badge: 'Performance Vocal Superior' };
    if (scoreVal >= 50) return { level: 'AFINADO', badge: 'Performance Rítmica Boa' };
    return { level: 'EM EVOLUÇÃO', badge: 'Treinando Canto' };
};

// ─────────────────────────────────────────────────────────────────────────────
// Componente de Fundo Dinâmico com Fade In (2s) e Fade Out (3s) idêntico ao áudio
// ─────────────────────────────────────────────────────────────────────────────
function VitrineAnimatedCoverBackground({ coverUrl, isPlaying, isFadingOut, isLightTheme, isLoadingAudio = false }) {
    const [currentCover, setCurrentCover] = useState(coverUrl);
    const [prevCover, setPrevCover] = useState(null);
    const [isCrossfading, setIsCrossfading] = useState(false);

    useEffect(() => {
        if (coverUrl && coverUrl !== currentCover) {
            setPrevCover(currentCover);
            setCurrentCover(coverUrl);
            setIsCrossfading(true);

            const timer = setTimeout(() => {
                setPrevCover(null);
                setIsCrossfading(false);
            }, 2000);

            return () => clearTimeout(timer);
        }
    }, [coverUrl, currentCover]);

    const isVisible = Boolean((isPlaying || isLoadingAudio) && !isFadingOut && currentCover);

    return (
        <div 
            className="absolute inset-0 pointer-events-none overflow-hidden z-0 select-none"
            style={{
                opacity: isVisible ? 1 : 0,
                transition: isVisible ? 'opacity 2000ms ease-in-out' : 'opacity 3000ms ease-in-out',
                WebkitTransition: isVisible ? 'opacity 2000ms ease-in-out' : 'opacity 3000ms ease-in-out',
                WebkitBackfaceVisibility: 'hidden',
                backfaceVisibility: 'hidden',
                willChange: 'opacity',
            }}
        >
            {/* Contêiner de Sangria (156%) */}
            <div className="absolute -inset-[18%] w-[136%] h-[136%] pointer-events-none select-none">
                {prevCover && isCrossfading && (
                    <div 
                        key={`prev-${prevCover}`}
                        className="absolute inset-0 w-full h-full vitrine-cover-fade-out"
                        style={{
                            WebkitBackfaceVisibility: 'hidden',
                            backfaceVisibility: 'hidden',
                            transform: 'translateZ(0)',
                            WebkitTransform: 'translateZ(0)',
                        }}
                    >
                        <div className="w-full h-full animate-vitrola-pan-x">
                            <div 
                                className="w-full h-full animate-vitrola-pan-y"
                                style={{
                                    backgroundImage: `url(${prevCover})`,
                                    backgroundPosition: 'center center',
                                    backgroundSize: 'cover',
                                    backgroundRepeat: 'no-repeat',
                                    transformOrigin: 'center center',
                                    WebkitBackfaceVisibility: 'hidden',
                                    backfaceVisibility: 'hidden',
                                }}
                            />
                        </div>
                    </div>
                )}
                {currentCover && (
                    <div 
                        key={`curr-${currentCover}`}
                        className={`w-full h-full ${isCrossfading ? 'vitrine-cover-fade-in' : ''}`}
                        style={{
                            WebkitBackfaceVisibility: 'hidden',
                            backfaceVisibility: 'hidden',
                            transform: 'translateZ(0)',
                            WebkitTransform: 'translateZ(0)',
                        }}
                    >
                        <div className="w-full h-full animate-vitrola-pan-x">
                            <div 
                                className="w-full h-full animate-vitrola-pan-y"
                                style={{
                                    backgroundImage: `url(${currentCover})`,
                                    backgroundPosition: 'center center',
                                    backgroundSize: 'cover',
                                    backgroundRepeat: 'no-repeat',
                                    transformOrigin: 'center center',
                                    WebkitBackfaceVisibility: 'hidden',
                                    backfaceVisibility: 'hidden',
                                }}
                            />
                        </div>
                    </div>
                )}
            </div>
            {/* Overlay escuro suave para contraste e legibilidade impecável */}
            <div 
                className="absolute inset-0"
                style={{
                    background: isLightTheme 
                        ? 'radial-gradient(circle at center, rgba(255,255,255,0.38) 0%, rgba(241,245,249,0.78) 60%, rgba(241,245,249,0.95) 100%)' 
                        : 'radial-gradient(circle at center, rgba(0,0,0,0.45) 0%, rgba(15,23,42,0.78) 60%, rgba(15,23,42,0.94) 100%)'
                }}
            />
        </div>
    );
}

export default function Show({ landpage, user, musicsPaginator, globalGenres, globalEmotions, topMusics, isGuest, isOwner, isProject = false, project = null, viewerRoles = [], composerMusicIds = [], isAuthPromoter = false, isAuthComposer = false, canUserLicense = true, isProfilePromoter = false, luckyWheelSettings = { duration: 10, maxSpins: 3, minBonus: 2.5, maxBonus: 15.0, cooldownDays: 10 }, isLuckyWheelLocked = false, luckyWheelNextPlayAt = null, maxSacolaItems = 4, userKaraokeScores: initialUserKaraokeScores = {}, activeCampaignBanner = null, activeCampaign = null, initialFilters = null, defaultViewMode = 'grid', vitrineSeed = null, totalVitrineMusics = null }) {
    // Total de músicas na vitrine e badge de compositor na top bar
    const vitrineMusicsCount = user?.vitrine_musics_count ?? totalVitrineMusics ?? musicsPaginator?.total ?? 0;
    const isComposerProfile = !isProject && !isProfilePromoter && (user?.is_composer !== false);
    const shouldShowComposerBadge = isOwner && isComposerProfile;

    // 📱 PWA Vitrine Virtual - Vinculada diretamente a esta vitrine pública (/p/{slug})
    const composerSlug = landpage?.slug || '';
    const composerDisplayName = user?.nome_artistico || user?.name || 'Compositor';
    const { isStandalone, canInstall, isIOS, hasNativePrompt, promptInstall } = usePwaInstall('vitrine', composerSlug);
    const [isPwaModalOpen, setIsPwaModalOpen] = useState(false);

    // Modo de visualização do catálogo na vitrine ('list' ou 'grid') com fallback do banco de dados/settings (padrão: grid)
    const [catalogLayout, setCatalogLayout] = useState(() => {
        if (typeof window !== 'undefined') {
            const stored = localStorage.getItem('vitrine_catalog_layout_v2');
            if (stored === 'list' || stored === 'grid') return stored;
        }
        return defaultViewMode || 'grid';
    });

    const handleCatalogLayoutChange = (mode) => {
        setCatalogLayout(mode);
        if (typeof window !== 'undefined') {
            localStorage.setItem('vitrine_catalog_layout_v2', mode);
        }
    };

    // Tamanho das capas na grade (max-width do card, entre 140px e 320px)
    const [gridCoverSize, setGridCoverSize] = useState(() => {
        if (typeof window !== 'undefined') {
            const stored = parseInt(localStorage.getItem('vitrine_grid_cover_size'), 10);
            if (!isNaN(stored) && stored >= 140 && stored <= 320) return stored;
        }
        return 220;
    });

    const handleGridCoverSizeChange = (size) => {
        setGridCoverSize(size);
        if (typeof window !== 'undefined') {
            localStorage.setItem('vitrine_grid_cover_size', String(size));
        }
    };

    // As funcionalidades de transação e licenciamento na vitrine ficam ocultas no próprio perfil e para compositores e promoters navegando em outros perfis.
    const canTransact = !isOwner && canUserLicense;
    const projectData = project || landpage?.project || null;
    const projectLogoIcon = projectData?.logo_icon || projectData?.logo || null;
    const projectLogoHorizontal = projectData?.logo_horizontal || projectData?.logo || null;

    const projectBanners = React.useMemo(() => {
        if (!projectData) return [];
        if (Array.isArray(projectData.banner_images) && projectData.banner_images.length > 0) {
            return projectData.banner_images;
        }
        if (projectData.banner) {
            return [projectData.banner.startsWith('/') ? projectData.banner : `/storage/${projectData.banner}`];
        }
        return [];
    }, [projectData]);

    const [projectSlideIndex, setProjectSlideIndex] = useState(0);

    useEffect(() => {
        if (projectBanners.length <= 1) return;
        const interval = setInterval(() => {
            setProjectSlideIndex(prev => (prev + 1) % projectBanners.length);
        }, 5000);
        return () => clearInterval(interval);
    }, [projectBanners.length]);

    const [activeFilter, setActiveFilter] = useState('all');
    const [searchTerm, setSearchTerm] = useState('');
    const [musics, setMusics] = useState(() => ensureArray(musicsPaginator?.data));
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(musicsPaginator ? musicsPaginator.current_page < musicsPaginator.last_page : false);
    const [isLoadingMore, setIsLoadingMore] = useState(false);
    const [showReceiptModalUrl, setShowReceiptModalUrl] = useState(null);
    const [pdfUrl, setPdfUrl] = useState(null);

    const handleViewReceipt = (receiptUrl) => {
        const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
        if (isMobile) {
            window.location.href = receiptUrl;
            return;
        }

        window.dispatchEvent(new CustomEvent('showGlobalLoader'));
        fetch(receiptUrl)
            .then(res => {
                if (!res.ok) throw new Error('Falha ao carregar PDF');
                return res.blob();
            })
            .then(blob => {
                const localUrl = URL.createObjectURL(blob);
                setPdfUrl(localUrl);
                setShowReceiptModalUrl(receiptUrl);
                window.dispatchEvent(new CustomEvent('hideGlobalLoader'));
            })
            .catch(() => {
                window.open(receiptUrl, '_blank');
                window.dispatchEvent(new CustomEvent('hideGlobalLoader'));
            });
    };

    const handleCloseReceiptModal = () => {
        setShowReceiptModalUrl(null);
        if (pdfUrl && pdfUrl.startsWith('blob:')) {
            URL.revokeObjectURL(pdfUrl);
        }
        setPdfUrl(null);
    };
    
    // Sincroniza o estado de músicas caso o musicsPaginator venha atualizado pelo servidor (ex: ao pesquisar)
    useEffect(() => {
        setMusics(ensureArray(musicsPaginator?.data));
        setHasMore(musicsPaginator ? musicsPaginator.current_page < musicsPaginator.last_page : false);
        setPage(musicsPaginator?.current_page || 1);
    }, [musicsPaginator]);

    const isFirstMount = useRef(true);
    const [playingId, setPlayingId] = useState(null);
    const [playSource, setPlaySource] = useState('vitrine'); // 'vitrine' | 'audition'
    const playSourceRef = useRef('vitrine'); // always-current ref, avoids closure staleness
    const [repeatTrackId, setRepeatTrackId] = useState(null);
    const [isAudioPlaying, setIsAudioPlaying] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const [isDraggingSeek, setIsDraggingSeek] = useState(false);
    const isDraggingSeekRef = useRef(false);
    const seekTargetContainerRef = useRef(null);
    const wasPlayingBeforeSeekRef = useRef(false);
    const seekTargetTimeRef = useRef(0);
    const seekCardRef = useRef(null);
    const mainScrollRef = useRef(null);
    const musicItemRefs = useRef({});
    const gridItemRefs = useRef({});
    const stickyPlayerRef = useRef(null);
    const [isLoadingAudio, setIsLoadingAudio] = useState(false);
    const [uiVolume, setUiVolume] = useState(1);
    const userVolumeRef = useRef(1);

    const setAppVolume = useCallback((vol) => {
        const validVol = Math.max(0, Math.min(1, Number(vol) ?? 1.0));
        const audio = audioRef.current;
        if (audio) {
            try { audio.volume = validVol; } catch (_) {}
        }
        try {
            audioPitchEngine.setVolume(validVol);
        } catch (_) {}
        return validVol;
    }, []);
    
    const { auth, flash, app_url, maxSacolaItems: sharedMaxItems } = usePage().props;
    const authUser = auth?.user;
    const maxItems = maxSacolaItems || sharedMaxItems || 4;

    // Mobile Player State
    const [isMobile, setIsMobile] = useState(false);
    const [viewMode, setViewMode] = useState('standard'); // 'standard' | 'retro'
    const [enableAnimatedBg, setEnableAnimatedBg] = useState(() => {
        if (typeof window !== 'undefined') {
            const saved = localStorage.getItem('vitrine_enable_animated_bg');
            return saved !== null ? saved === 'true' : true;
        }
        return true;
    });
    // Fade Out sincronizado do áudio com o background
    const [isAudioFadingOut, setIsAudioFadingOut] = useState(false);
    const isAudioFadingOutRef = useRef(false);
    const [currentPlaylist, setCurrentPlaylist] = useState(() => ensureArray(musicsPaginator?.data).slice(0, 20));
    const [queueIndex, setQueueIndex] = useState(-1);
    const [showBioModal, setShowBioModal] = useState(false);
    const [showLogoModal, setShowLogoModal] = useState(false);
    const [isLocallyLocked, setIsLocallyLocked] = useState(() => {
        if (typeof window !== 'undefined') {
            return localStorage.getItem(`lucky_locked_${landpage.slug}`) === 'true';
        }
        return false;
    });
    const [showLuckyUnlockModal, setShowLuckyUnlockModal] = useState(false);

    // Seed randômica do background da vitrine: estável durante a navegação na mesma vitrine, gerada no carregamento inicial
    const [bgPageSeed, setBgPageSeed] = useState(() => Math.floor(Math.random() * 10000000) + 1);
    const lastVitrineSlugRef = useRef(landpage?.slug);

    // Apenas gera nova seed se o usuário navegar para uma vitrine diferente (outro slug)
    useEffect(() => {
        if (landpage?.slug && lastVitrineSlugRef.current !== landpage?.slug) {
            lastVitrineSlugRef.current = landpage?.slug;
            setBgPageSeed(Math.floor(Math.random() * 10000000) + 1);
        }
    }, [landpage?.slug]);

    // Sync local lock with server state
    useEffect(() => {
        setIsLocallyLocked(isLuckyWheelLocked);
        if (isLuckyWheelLocked) {
            localStorage.setItem(`lucky_locked_${landpage.slug}`, 'true');
        } else {
            localStorage.removeItem(`lucky_locked_${landpage.slug}`);
        }
    }, [isLuckyWheelLocked, landpage.slug]);
    const [showGenresModal, setShowGenresModal] = useState(false);
    const [showThemePicker, setShowThemePicker] = useState(false);
    const [showPlayerModal, setShowPlayerModal] = useState(false);
    const [showLoginModal, setShowLoginModal] = useState(false);
    const [showWishlistModal, setShowWishlistModal] = useState(false);
    const [showAmplifiedPhoto, setShowAmplifiedPhoto] = useState(false);
    const [isChorusMode, setIsChorusMode] = useState(true);

    // ✅ MODO KARAOKÊ FULLSCREEN & AVALIAÇÃO VOCAL
    const [showKaraokeFullscreen, setShowKaraokeFullscreen] = useState(false);
    const [karaokeSelectedMusicId, setKaraokeSelectedMusicId] = useState(null);

    // Fullscreen state & handler
    const [isFullscreen, setIsFullscreen] = useState(false);

    useEffect(() => {
        const handleFullscreenChange = () => {
            setIsFullscreen(Boolean(document.fullscreenElement || document.webkitFullscreenElement));
        };
        document.addEventListener('fullscreenchange', handleFullscreenChange);
        document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
        return () => {
            document.removeEventListener('fullscreenchange', handleFullscreenChange);
            document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
        };
    }, []);

    const toggleFullscreen = () => {
        if (!document.fullscreenElement && !document.webkitFullscreenElement) {
            const elem = document.documentElement;
            if (elem.requestFullscreen) {
                elem.requestFullscreen().catch(() => {});
            } else if (elem.webkitRequestFullscreen) {
                elem.webkitRequestFullscreen();
            }
        } else {
            if (document.exitFullscreen) {
                document.exitFullscreen().catch(() => {});
            } else if (document.webkitExitFullscreen) {
                document.webkitExitFullscreen();
            }
        }
    };
    const [karaokeAudioMode, setKaraokeAudioMode] = useState('playback'); // 'playback' (instrumental) | 'guide' (com voz)
    const [isVocalEvalActive, setIsVocalEvalActive] = useState(false);
    const [isMicBlockedByBrowser, setIsMicBlockedByBrowser] = useState(false);
    const [vocalLiveFeedback, setVocalLiveFeedback] = useState(null);
    const [vocalScoreSummary, setVocalScoreSummary] = useState(null);
    const [karaokeStage, setKaraokeStage] = useState('idle'); // 'idle' | 'loading' | 'countdown' | 'singing' | 'finished'
    const karaokeStageRef = useRef('idle');
    const [karaokeCountdown, setKaraokeCountdown] = useState(5);
    const karaokeCountdownIntervalRef = useRef(null);
    const [liveVocalScore, setLiveVocalScore] = useState({
        score: 0,
        rhythmScore: 0,
        pitchScore: 0,
        level: 'ENSAIANDO',
        isSaving: false,
        saved: false
    });
    const [isVocalScoreModalOpen, setIsVocalScoreModalOpen] = useState(false);
    const vocalEvalMicStreamRef = useRef(null);
    const vocalEvalAudioCtxRef = useRef(null);
    const vocalEvalAnalyserRef = useRef(null);
    const vocalEvalAnimFrameRef = useRef(null);
    const vocalEvalSamplesRef = useRef([]);
    const vocalEvalMetricsRef = useRef({ totalTicks: 0, rhythmHits: 0, pitchHits: 0 });
    const [userKaraokeScores, setUserKaraokeScores] = useState(() => initialUserKaraokeScores || {});
    const showKaraokeFullscreenRef = useRef(false);
    const handleFinishKaraokeSongRef = useRef(null);

    useEffect(() => {
        showKaraokeFullscreenRef.current = showKaraokeFullscreen;
    }, [showKaraokeFullscreen]);

    useEffect(() => {
        karaokeStageRef.current = karaokeStage;
    }, [karaokeStage]);

    const karaokeScrollRef = useRef(null);
    const karaokeInnerRef = useRef(null);
    const karaokeCarouselRef = useRef(null);

    // ✅ MOTOR DE BUSCA INLINE
    const [showSearchModal, setShowSearchModal] = useState(false);
    const EMPTY_SEARCH_FILTERS = { q: '', title: '', lyrics: '', genre: [], duration: '', mood: INITIAL_MOODS, energy: '', vocal: [], complexity: '', chorus: '', licensing: '' };

    const computeInitialFilters = () => {
        const base = { ...EMPTY_SEARCH_FILTERS };
        if (initialFilters) {
            return {
                ...base,
                ...initialFilters,
                genre: Array.isArray(initialFilters.genre) ? initialFilters.genre : [],
                vocal: Array.isArray(initialFilters.vocal) ? initialFilters.vocal : [],
                mood: initialFilters.mood || INITIAL_MOODS,
            };
        }
        if (activeCampaign?.type === 'genres' && Array.isArray(activeCampaign?.genre_names) && activeCampaign.genre_names.length > 0) {
            return {
                ...base,
                genre: activeCampaign.genre_names,
            };
        }
        return base;
    };

    const [pendingFilters, setPendingFilters] = useState(computeInitialFilters);  // filtros editando no modal
    const [appliedFilters, setAppliedFilters] = useState(computeInitialFilters); // filtros confirmados


    useEffect(() => {
        if (initialFilters) {
            const next = {
                ...EMPTY_SEARCH_FILTERS,
                ...initialFilters,
                genre: Array.isArray(initialFilters.genre) ? initialFilters.genre : [],
                vocal: Array.isArray(initialFilters.vocal) ? initialFilters.vocal : [],
                mood: initialFilters.mood || INITIAL_MOODS,
            };

            // Verifica se o servidor retornou filtros ativos
            const hasServerFilters = !!(
                next.q || next.title || next.lyrics ||
                (next.genre && next.genre.length > 0) ||
                next.duration || next.energy || next.licensing ||
                (next.vocal && next.vocal.length > 0) ||
                next.complexity || next.chorus ||
                (next.mood && typeof next.mood === 'object' && Object.values(next.mood).some(v => v > 0))
            );

            // Verifica se a URL está limpa (sem parâmetros de busca) — significa que o usuário limpou
            const urlParams = new URLSearchParams(window.location.search);
            const isCleanUrl = !urlParams.has('q') && !urlParams.has('genre_id') &&
                !urlParams.has('duration') && !urlParams.has('energy') &&
                !urlParams.has('vocal_gender') && !urlParams.has('licensing') &&
                !urlParams.has('complexity') && !urlParams.has('chorus') &&
                !urlParams.has('is_search');

            // Só atualiza se há filtros vindos do servidor OU se URL está limpa (busca foi limpa)
            if (hasServerFilters || isCleanUrl) {
                setAppliedFilters(next);
                setPendingFilters(next);
            }
        } else if (activeCampaign?.type === 'genres' && Array.isArray(activeCampaign?.genre_names) && activeCampaign.genre_names.length > 0) {
            const next = {
                ...EMPTY_SEARCH_FILTERS,
                genre: activeCampaign.genre_names,
            };
            setAppliedFilters(next);
            setPendingFilters(next);
        }
    }, [initialFilters, activeCampaign]);
    const [searchResultMusics, setSearchResultMusics] = useState(null); // null = sem busca ativa
    const [showMoodAccordion, setShowMoodAccordion] = useState(false);
    const [showGenreAccordion, setShowGenreAccordion] = useState(false);
    const [genreFilterSearch, setGenreFilterSearch] = useState('');
    const [showVocalAccordion, setShowVocalAccordion] = useState(false);
    const [wishlists, setWishlists] = useState(() => {
        if (typeof window !== 'undefined' && authUser) {
            const saved = localStorage.getItem(`wishlists_${landpage.slug}_${authUser.id}`);
            if (saved) return JSON.parse(saved);
        }
        return [];
    });
    const [activeWishlistId, setActiveWishlistId] = useState(() => {
        if (typeof window !== 'undefined' && authUser) {
            const saved = localStorage.getItem(`active_wishlist_${landpage.slug}_${authUser.id}`);
            return saved || null;
        }
        return null;
    });

    // ✅ AUDITION SYSTEM (Sacola de Hits)
    const [auditions, setAuditions] = useState([]);
    const [showAuditionModal, setShowAuditionModal] = useState(false);
    const [pricePerHit, setPricePerHit] = useState(10);
    const [isConvertingList, setIsConvertingList] = useState(false);
    const [viewingWishlistId, setViewingWishlistId] = useState(null);

    // ✅ DYNAMIC PRICING SYSTEM
    const [calculatedPricing, setCalculatedPricing] = useState(null);
    const [isPricingLoading, setIsPricingLoading] = useState(false);

    const fetchAuditions = useCallback(async () => {
        if (!authUser) return;
        try {
            const response = await axios.get('/api/audition');
            setAuditions(response.data.auditions);
            setPricePerHit(response.data.price_per_hit);
        } catch (error) {
            console.error('Erro ao buscar audições:', error);
        }
    }, [authUser]);

    useEffect(() => {
        if (authUser) {
            fetchAuditions();
        } else {
            // Limpa dados de audição ao deslogar para evitar persistência de acesso integral
            setAuditions([]);
            setActiveAuditionId(null);
            setViewingAuditionId(null);
        }
    }, [authUser, fetchAuditions]);

    const [activeAuditionId, setActiveAuditionId] = useState(null);
    const [viewingAuditionId, setViewingAuditionId] = useState(null);
    const viewingAuditionIdRef = useRef(null); // always-current ref to avoid closure staleness
    const showAuditionModalRef2 = useRef(false); // tracks showAuditionModal without stale closure
    
    // Player States for Auditions
    const [playerAudioType, setPlayerAudioType] = useState('prod');
    const [playerLyricsMode, setPlayerLyricsMode] = useState('phrase'); // 'word' | 'phrase'
    const [showFullLyrics, setShowFullLyrics] = useState(false);
    const [lyricsFontScale, setLyricsFontScale] = useState(1); // 1.0x to 2.0x
    const [playerRepeatMode, setPlayerRepeatMode] = useState('none'); // 'none' | 'one' | 'all'
    const [currentFolderIndex, setCurrentFolderIndex] = useState(0);
    const [showTracklistModal, setShowTracklistModal] = useState(false);
    const [isDeepLinkLoading, setIsDeepLinkLoading] = useState(false);
    const [isCurrentTrackPreview, setIsCurrentTrackPreview] = useState(false);
    const isCurrentTrackPreviewRef = useRef(false);

    // Ajuste TOM / BPM States & Configurações de Efeitos Vocais e Mixagem
    const [pitchSemitones, setPitchSemitones] = useState(0);
    const [playbackSpeed, setPlaybackSpeed] = useState(1.00);
    const [isPitchBpmModalOpen, setIsPitchBpmModalOpen] = useState(false);
    const isPitchBpmModalOpenRef = useRef(false);
    useEffect(() => { isPitchBpmModalOpenRef.current = isPitchBpmModalOpen; }, [isPitchBpmModalOpen]);
    const [pitchBpmInitialTab, setPitchBpmInitialTab] = useState('settings');
    const [mixPreviewCurrentTime, setMixPreviewCurrentTime] = useState(0);
    const mixPreviewCurrentTimeRef = useRef(0);
    const [mixPreviewDuration, setMixPreviewDuration] = useState(0);
    const [voicePreset, setVoicePreset] = useState('estudio');
    const [reverbLevel, setReverbLevel] = useState(20);
    const [delayLevel, setDelayLevel] = useState(15);
    const [voiceVolume, setVoiceVolume] = useState(80);
    const [playbackVolume, setPlaybackVolume] = useState(70);
    const [monitorVoice, setMonitorVoice] = useState(false);
    const [isRecordingVoiceEnabled, setIsRecordingVoiceEnabled] = useState(false);
    const isRecordingVoiceEnabledRef = useRef(false);
    useEffect(() => { isRecordingVoiceEnabledRef.current = isRecordingVoiceEnabled; }, [isRecordingVoiceEnabled]);
    const [currentKaraokeVoiceBlob, setCurrentKaraokeVoiceBlob] = useState(null);
    const [currentKaraokeVoiceUrl, setCurrentKaraokeVoiceUrl] = useState(null);
    const [savedKaraokeRecordings, setSavedKaraokeRecordings] = useState([]);
    const [isDownloadingMix, setIsDownloadingMix] = useState(false);
    const [isSavingKaraokeSettings, setIsSavingKaraokeSettings] = useState(false);
    const [voiceSyncOffsetMs, setVoiceSyncOffsetMs] = useState(0);
    const voiceSyncOffsetMsRef = useRef(0);
    useEffect(() => { voiceSyncOffsetMsRef.current = voiceSyncOffsetMs; }, [voiceSyncOffsetMs]);
    const voicePreviewAudioRef = useRef(null);
    const [isMixPreviewPlaying, setIsMixPreviewPlaying] = useState(false);
    const isMixPreviewPlayingRef = useRef(false);
    useEffect(() => { isMixPreviewPlayingRef.current = isMixPreviewPlaying; }, [isMixPreviewPlaying]);

    useEffect(() => {
        karaokeEffects.updateSettings({
            voicePreset,
            reverb: reverbLevel,
            delay: delayLevel,
            voiceVolume,
            playbackVolume,
            monitorVoice,
        });

        // Atualizar volume do playback em tempo real na mixagem corrente
        const playVol = Math.max(0, Math.min(1, (playbackVolume ?? 70) / 100));
        userVolumeRef.current = playVol;
        if (audioRef.current) {
            audioRef.current.volume = playVol;
        }
        audioPitchEngine.setVolume(playVol);

        // Se a voz gravada não estiver conectada ao Web Audio FX, atualiza o volume nativo
        if (voicePreviewAudioRef.current && !voicePreviewAudioRef.current._voiceFxSourceNode) {
            const vVol = Math.max(0, Math.min(1, ((voiceVolume ?? 80) / 100) * 1.25));
            voicePreviewAudioRef.current.volume = vVol;
        }
    }, [voicePreset, reverbLevel, delayLevel, voiceVolume, playbackVolume, monitorVoice]);

    const pitchSemitonesRef = useRef(0);
    useEffect(() => { pitchSemitonesRef.current = pitchSemitones; }, [pitchSemitones]);
    const karaokeAudioModeRef = useRef('playback');
    useEffect(() => { karaokeAudioModeRef.current = karaokeAudioMode; }, [karaokeAudioMode]);
    const playerAudioTypeRef = useRef(playerAudioType);
    useEffect(() => { playerAudioTypeRef.current = playerAudioType; }, [playerAudioType]);

    // Audio Sync Logic: Preserva o tempo exato e o estado de reprodução ao alternar entre Pré-guia / Guia Produzida / Playback
    const handleAudioTypeChange = (newType) => {
        if (newType === playerAudioType) return;
        const audio = audioRef.current;
        const currentTimeBefore = audio ? audio.currentTime : currentTime;
        const isPlayingBefore = audio ? !audio.paused : isAudioPlaying;

        setPlayerAudioType(newType);
        playerAudioTypeRef.current = newType;

        const isAud = playSourceRef.current === 'audition' || showAuditionModalRef2.current || viewingAuditionIdRef.current !== null || viewingAuditionId !== null;

        if (audio) {
            audioPitchEngine.connect(audio);
            audioPitchEngine.resume();
            if (newType === 'playback') {
                audioPitchEngine.setPitch(pitchSemitonesRef.current);
            } else {
                audioPitchEngine.setPitch(0);
            }
            if (isAud) {
                const targetVol = (userVolumeRef.current > 0) ? userVolumeRef.current : 1.0;
                audio.muted = false;
                audio.volume = targetVol;
                audioPitchEngine.setVolume(targetVol);
            }
        }

        if (playingId) {
            const currentTrack = isAud
                ? (viewingAudition?.items?.[currentFolderIndex]?.music || [...musics, ...topMusics, ...(filteredMusics || [])].find(m => m.id === playingId))
                : ([...musics, ...topMusics, ...(filteredMusics || [])].find(m => m.id === playingId));

            if (currentTrack) {
                handlePlayToggle(currentTrack, true, null, newType, isAud ? 'audition' : 'vitrine', currentTimeBefore, isPlayingBefore);
            }
        }
    };

    useEffect(() => {
        if (audioRef.current && showKaraokeFullscreen) {
            const playVol = Math.max(0, Math.min(1, playbackVolume / 100));
            audioRef.current.volume = playVol;
            userVolumeRef.current = playVol;
            audioPitchEngine.setVolume(playVol);
        }
    }, [playbackVolume, showKaraokeFullscreen]);

    // Scroll to change music logic
    const handleCoverScroll = (e) => {
        if (viewingAudition?.status !== 'paid') return;
        if (Math.abs(e.deltaY) > 50) {
            if (e.deltaY > 0) {
                // Scroll down -> Next
                setCurrentFolderIndex(prev => Math.min(viewingAudition.items.length - 1, prev + 1));
            } else {
                // Scroll up -> Previous
                setCurrentFolderIndex(prev => Math.max(0, prev - 1));
            }
        }
    };
    
    const activeAudition = useMemo(() => {
        if (activeAuditionId) {
            const found = auditions.find(a => a.id === activeAuditionId);
            if (found) return found;
        }
        return auditions.find(a => a.status === 'open') || auditions[0];
    }, [auditions, activeAuditionId]);

    const activeOpenAudition = useMemo(() => {
        if (activeAuditionId) {
            const found = auditions.find(a => a.id === activeAuditionId);
            if (found && found.status === 'open') return found;
        }
        return auditions.find(a => a.status === 'open') || null;
    }, [auditions, activeAuditionId]);

    const viewingAudition = useMemo(() => {
        return auditions.find(a => a.id === viewingAuditionId);
    }, [auditions, viewingAuditionId]);

    const setActiveAudition = (val) => {
        if (!val) {
            setActiveAuditionId(null);
            setViewingAuditionId(null);
            return;
        }
        const id = typeof val === 'object' ? val.id : val;
        setActiveAuditionId(id);
        setViewingAuditionId(id);
    };

    const paidMusicsIds = useMemo(() => {
        const ids = auditions
            .filter(a => a.status === 'paid')
            .flatMap(a => a.items.map(i => i.music_id));
        return [...new Set([...ids, ...composerMusicIds])];
    }, [auditions, composerMusicIds]);

    const handleConvertWishlist = async (wishlistId, targetAuditionId = null) => {
        setIsConvertingList(true);
        try {
            const res = await axios.post('/api/audition/convert-wishlist', { 
                wishlist_id: wishlistId,
                audition_id: targetAuditionId
            });
            
            // Sync auditions
            const updatedAudition = res.data.audition;
            setAuditions(prev => {
                const exists = prev.find(a => a.id === updatedAudition.id);
                if (exists) {
                    return prev.map(a => a.id === updatedAudition.id ? updatedAudition : a);
                }
                return [updatedAudition, ...prev];
            });

            setShowWishlistModal(false);
            setShowAuditionModal(true);
            setViewingAuditionId(updatedAudition.id); // Go directly to the audition folder
            
            Swal.fire({
                title: 'Sucesso!',
                text: res.data.message,
                icon: 'success',
                timer: 2000,
                showConfirmButton: false
            });
        } catch (error) {
            Swal.fire('Erro', 'Não foi possível converter a lista.', 'error');
        } finally {
            setIsConvertingList(false);
        }
    };

    const toggleAudition = async (music) => {
        if (!canUserLicense) return;
        if (!authUser) {
            Swal.fire({
                title: '<span class="music-name-font uppercase tracking-tighter">Login Necessário</span>',
                html: '<p class="text-sm text-slate-400 font-bold uppercase tracking-tight">Efetue login agora para iniciar sua audição personalizada e avaliar o potencial de mercado dos seus próximos hits.</p>',
                icon: 'info',
                showCancelButton: true,
                confirmButtonText: 'FAZER LOGIN',
                cancelButtonText: 'CONTINUAR OUVINDO',
                confirmButtonColor: '#ef4444',
                cancelButtonColor: '#475569',
                background: '#0f172a',
                color: '#fff',
                customClass: {
                    popup: 'rounded-[30px] border border-white/10 shadow-2xl',
                    confirmButton: 'rounded-xl font-black px-6 py-3',
                    cancelButton: 'rounded-xl font-black px-6 py-3'
                }
            }).then((result) => {
                if (result.isConfirmed) {
                    setAuthModalView('login');
                    setShowLoginModal(true);
                }
            });
            return;
        }

        let targetAudition = activeAudition;
        
        if (!targetAudition || targetAudition.status === 'paid') {
            try {
                const res = await axios.post('/api/audition', { name: `Minha Audição ${auditions.length + 1}` });
                targetAudition = res.data.audition;
                setAuditions(prev => [targetAudition, ...prev]);
                setActiveAuditionId(targetAudition.id);
                setViewingAuditionId(targetAudition.id);
            } catch (error) {
                Swal.fire('Erro', 'Não foi possível iniciar uma nova audição.', 'error');
                return;
            }
        }

        const isInAudition = targetAudition.items?.some(item => String(item.music_id) === String(music.id));

        const previousAuditions = [...auditions];

        try {
            if (isInAudition) {
                // Optimistic UI for remove
                setAuditions(prev => prev.map(a => 
                    String(a.id) === String(targetAudition.id) 
                    ? { ...a, items: a.items.filter(i => String(i.music_id) !== String(music.id)), total_credits: (a.total_credits || 0) - pricePerHit }
                    : a
                ));
                await axios.post('/api/audition/remove', { music_id: music.id, audition_id: targetAudition.id });
            } else {
                // Optimistic UI for add
                const isFirstItem = (targetAudition.items || []).length === 0;
                setAuditions(prev => prev.map(a => 
                    a.id === targetAudition.id 
                    ? { ...a, items: [...(a.items || []), { id: Date.now(), music_id: music.id, credits: pricePerHit, music: music }], total_credits: (a.total_credits || 0) + pricePerHit }
                    : a
                ));
                if (window._lastClickPos) {
                    triggerFlyingAnimation(window._lastClickPos.x, window._lastClickPos.y, 'audition', music);
                }
                await axios.post('/api/audition/add', { music_id: music.id, audition_id: targetAudition.id });
            }
        } catch (error) {
            setAuditions(previousAuditions);
            Swal.fire('Erro', error.response?.data?.error || 'Não foi possível atualizar a sacola.', 'error');
        }
    };
    
    // ✅ SACOLA SYSTEM (Licenciamento)
    const [sacola, setSacola] = useState(() => {
        if (typeof window !== 'undefined' && authUser) {
            const saved = localStorage.getItem(`sacola_${landpage.slug}_${authUser.id}`);
            if (saved) return JSON.parse(saved);
        }
        return [];
    });

    // ✅ BANNER DE CAMPANHA / DESCONTO (Exibido ao adicionar 1 música)
    const [showDiscountBannerModal, setShowDiscountBannerModal] = useState(false);
    const [isBannerImgLoaded, setIsBannerImgLoaded] = useState(false);
    const [currentCampaignBanner, setCurrentCampaignBanner] = useState(activeCampaignBanner);

    // Sincronizar caso o activeCampaignBanner inicial mude nos props
    useEffect(() => {
        if (activeCampaignBanner) {
            setCurrentCampaignBanner(activeCampaignBanner);
        }
    }, [activeCampaignBanner]);

    // Atualizar banner com base na regra de preço vigente retornada no cálculo
    useEffect(() => {
        if (calculatedPricing?.campaign_image) {
            setCurrentCampaignBanner(calculatedPricing.campaign_image);
        }
    }, [calculatedPricing]);

    // Pré-carregamento imediato em background da imagem da campanha para abertura instantânea
    useEffect(() => {
        if (typeof window !== 'undefined') {
            const preloads = [
                currentCampaignBanner?.mobile_url,
                currentCampaignBanner?.desktop_url,
                '/images/banners/desconto-progressivo.webp',
                '/images/banners/desconto-progressivo-mobile.webp',
                '/images/banners/desconto-progressivo.png',
                '/images/banners/desconto-progressivo-mobile.png',
            ].filter(Boolean);

            preloads.forEach(src => {
                const img = new Image();
                img.src = src;
                if (img.complete) {
                    setIsBannerImgLoaded(true);
                } else {
                    img.onload = () => setIsBannerImgLoaded(true);
                }
            });
        }
    }, [currentCampaignBanner]);

    // ✅ SYNC SACOLA WITH AUTH STATE

    useEffect(() => {
        if (typeof window !== 'undefined') {
            if (authUser) {
                const saved = localStorage.getItem(`sacola_${landpage.slug}_${authUser.id}`);
                setSacola(saved ? JSON.parse(saved) : []);
            } else {
                setSacola([]);
            }
        }
    }, [authUser?.id, landpage.slug]);

    // ✅ AUTO-SAVE SACOLA TO LOCALSTORAGE
    useEffect(() => {
        if (typeof window !== 'undefined' && authUser) {
            localStorage.setItem(`sacola_${landpage.slug}_${authUser.id}`, JSON.stringify(sacola));
        }
    }, [sacola, authUser?.id, landpage.slug]);
    const [showSacolaModal, setShowSacolaModal] = useState(false);
    const [termsAccepted, setTermsAccepted] = useState(false);
    const [auditionTermsAccepted, setAuditionTermsAccepted] = useState(false);

    const toggleSacola = async (music) => {
        if (!canUserLicense) {
            Swal.fire({
                title: '<span class="music-name-font uppercase tracking-tighter">Acesso Restrito</span>',
                html: '<p class="text-sm text-slate-400 font-bold uppercase tracking-tight">Compositores e promoters navegam na vitrine em modo de audição e não realizam licenciamento de músicas.</p>',
                icon: 'info',
                confirmButtonText: 'ENTENDI',
                confirmButtonColor: '#ef4444',
                background: '#0f172a',
                color: '#fff',
                customClass: {
                    popup: 'rounded-[30px] border border-white/10 shadow-2xl',
                    confirmButton: 'rounded-xl font-black px-6 py-3'
                }
            });
            return;
        }
        if (!authUser) {
            Swal.fire({
                title: '<span class="music-name-font uppercase tracking-tighter">Login Necessário</span>',
                html: '<p class="text-sm text-slate-400 font-bold uppercase tracking-tight">Efetue login agora para adicionar músicas à sua sacola de hits e garantir o licenciamento exclusivo dos seus próximos sucessos.</p>',
                icon: 'info',
                showCancelButton: true,
                confirmButtonText: 'FAZER LOGIN',
                cancelButtonText: 'CONTINUAR OUVINDO',
                confirmButtonColor: '#ef4444',
                cancelButtonColor: '#475569',
                background: '#0f172a',
                color: '#fff',
                customClass: {
                    popup: 'rounded-[30px] border border-white/10 shadow-2xl',
                    confirmButton: 'rounded-xl font-black px-6 py-3',
                    cancelButton: 'rounded-xl font-black px-6 py-3'
                }
            }).then((result) => {
                if (result.isConfirmed) {
                    setAuthModalView('login');
                    setShowLoginModal(true);
                }
            });
            return;
        }

        const isInSacola = sacola.find(m => String(m.id) === String(music.id));
        let updated;
        if (isInSacola) {
            updated = sacola.filter(m => String(m.id) !== String(music.id));
            if (updated.length === 0) {
                setShowSacolaModal(false);
                setPaymentView('summary');
                setPaymentData(null);
                setTermsAccepted(false);
                setAuditionTermsAccepted(false);
            }
        } else {
            if (sacola.length >= maxItems) {
                Swal.fire({
                    title: '<span class="music-name-font uppercase tracking-tighter">Limite Atingido</span>',
                    html: `<p class="text-sm text-slate-400 font-bold uppercase tracking-tight">A sacola de hits pode conter no máximo <strong>${maxItems} músicas</strong> por pacote.<br/><span class="text-xs text-slate-500 mt-2 block">Remova uma música da sacola para adicionar outra.</span></p>`,
                    icon: 'warning',
                    confirmButtonText: 'ENTENDI',
                    confirmButtonColor: '#ef4444',
                    background: '#0f172a',
                    color: '#fff',
                    customClass: {
                        popup: 'rounded-[30px] border border-white/10 shadow-2xl',
                        confirmButton: 'rounded-xl font-black px-6 py-3'
                    }
                });
                return;
            }
            updated = [...sacola, music];
            if (window._lastClickPos) {
                triggerFlyingAnimation(window._lastClickPos.x, window._lastClickPos.y, 'sacola', music);
            }
            if (updated.length === 1) {
                setShowDiscountBannerModal(true);
            }
        }
        setSacola(updated);
    };

    const [isWishlistLoading, setIsWishlistLoading] = useState(false);
    const [showNewListModal, setShowNewListModal] = useState(false);
    const [newListName, setNewListName] = useState('');

    // ✅ PAYMENT SYSTEM
    const [paymentView, setPaymentView] = useState('summary'); // 'summary' | 'options' | 'pix' | 'card' | 'success'
    const [paymentProcessing, setPaymentProcessing] = useState(false);
    const [pixLoading, setPixLoading] = useState(false);
    const [paymentData, setPaymentData] = useState(null);
    const [cardData, setCardData] = useState({
        number: '',
        name: '',
        expiry: '',
        cvv: '',
        installments: 1
    });

    // ✅ PIX Status Polling
    useEffect(() => {
        let pollInterval;
        let isPaidHandled = false;
        if (paymentView === 'pix' && paymentData?.order_id) {
            pollInterval = setInterval(async () => {
                if (isPaidHandled) return;
                try {
                    const res = await axios.get(`/pagbank/status?order_id=${paymentData.order_id}`);
                    if (res.data.success && res.data.status === 'PAID') {
                        if (isPaidHandled) return;
                        isPaidHandled = true;
                        clearInterval(pollInterval);
                        
                        // Loader dramático
                        setPaymentProcessing(true);
                        Swal.fire({
                            title: 'Processando Pagamento...',
                            html: customLoaderHtml('Confirmando transação com o banco...'),
                            showConfirmButton: false,
                            allowOutsideClick: false
                        });
                        
                        // Pequena pausa para animação carregar visualmente
                        await new Promise(r => setTimeout(r, 1500));
                        
                        setPaymentProcessing(false);
                        
                        if (showLuckyUnlockModal) {
                            // 1. Notificar o servidor que a roleta foi desbloqueada via pagamento
                            await axios.post(`/api/v2/lucky-wheel/unlock/${landpage.slug}`).catch(err => {
                                console.error("Lucky Wheel Unlock Error:", err.response || err);
                            });

                            // ✅ REFRESH: Sincronizar estado bloqueado do servidor
                            router.reload({ only: ['isLuckyWheelLocked'] });

                            // 2. Limpar bônus antigo (se houver) para dar lugar ao novo giro
                            setIsLocallyLocked(false);
                            localStorage.removeItem(`lucky_locked_${landpage.slug}`);
                            setLuckyDiscount(0);
                            setLuckyExpiry(0);
                            localStorage.removeItem('lucky_discount');
                            localStorage.removeItem('lucky_expiry');

                            // 3. Modal Única: Roleta Desbloqueada
                            await Swal.fire({
                                title: '✅ Roleta Desbloqueada!',
                                html: `
                                    <div style="text-align:center;">
                                        <p style="color:#64748b;font-size:14px;margin:0 0 12px;">Seu PIX foi confirmado e sua chance de ganhar bônus foi restaurada!</p>
                                        <p style="color:#1e293b;font-size:13px;font-weight:900;margin:0;text-transform:uppercase;letter-spacing:1px;">Gire a roleta agora para garantir seu novo desconto.</p>
                                    </div>
                                `,
                                icon: 'success',
                                confirmButtonText: 'GIRAR A ROLETA AGORA!',
                                confirmButtonColor: '#1ed760',
                                customClass: {
                                    popup: 'rounded-[32px]',
                                    title: 'font-black text-slate-800',
                                    confirmButton: 'rounded-full px-8 py-3 uppercase tracking-widest text-[11px] font-black'
                                },
                                allowOutsideClick: false
                            });

                            // 4. Resetar estados e ABRIR A ROLETA automaticamente
                            setShowLuckyUnlockModal(false);
                            setPaymentView('summary');
                            setPaymentData(null);
                            setShowSacolaModal(false); // Fecha a sacola para não poluir
                            setShowLuckyWheel(true);  // Abre a roleta!
                            return;
                        }

                        const isAuditionCheckout = viewingAuditionId !== null;

                        // ✅ Fechar checkout e limpar estados ANTES do modal para visualização limpa
                        setPixLoading(false);
                        setPaymentProcessing(false);
                        setSacola([]);
                        setPaymentView('summary');
                        setTermsAccepted(false);
                        setAuditionTermsAccepted(false);
                        setShowSacolaModal(false);
                        setLuckyDiscount(0);
                        setLuckyExpiry(0);
                        localStorage.removeItem('lucky_discount');
                        localStorage.removeItem('lucky_expiry');
                        
                        const paidPaymentId = res.data?.payment_id;
                        const orderIdToView = res.data?.order_id || res.data?.payment_id || paymentData?.order_id || paymentData?.payment_id || paidPaymentId;
                        setPaymentData(null);
                        const result = await Swal.fire({
                            title: 'PAGAMENTO CONFIRMADO!',
                            html: `
                                <div style="text-align:center;">
                                    <div style="font-size: 50px; color: #27AE60; margin-bottom: 20px;">
                                        <i class="fas fa-check-circle"></i>
                                    </div>
                                    <p style="color:#64748b;font-size:14px;margin:0 0 20px;">${isAuditionCheckout ? 'Seu licenciamento de audição foi processado com sucesso. Divirta-se!' : 'Seu PIX foi processado com sucesso. Suas obras já estão licenciadas!'}</p>
                                    <button class="btn-comprovante" 
                                       style="display: inline-block; background: #27AE60; color: white; padding: 12px 24px; border-radius: 50px; text-decoration: none; font-weight: 900; font-size: 11px; letter-spacing: 1px; text-transform: uppercase; box-shadow: 0 4px 12px rgba(39, 174, 96, 0.3); border: none; cursor: pointer;"
                                    >
                                        <i class="fas fa-file-download" style="margin-right: 8px;"></i>
                                        BAIXAR COMPROVANTE
                                    </button>
                                </div>
                            `,
                            didOpen: (popup) => {
                                const btn = popup.querySelector('.btn-comprovante');
                                if (btn) {
                                    btn.addEventListener('click', (e) => {
                                        e.preventDefault();
                                        if (orderIdToView) {
                                            Swal.close();
                                            handleViewReceipt(`/comprovante-licenciamento/${orderIdToView}`);
                                        } else {
                                            Swal.close();
                                        }
                                    });
                                }
                            },
                            showConfirmButton: true,
                            confirmButtonText: isAuditionCheckout ? '<i class="fas fa-headphones mr-2"></i> IR PARA O AMBIENTE DE AUDIÇÃO' : '<i class="fas fa-briefcase mr-2"></i> IR PARA O ESCRITÓRIO VIRTUAL',
                            confirmButtonColor: '#55BAAE',
                            showCancelButton: true,
                            cancelButtonText: '<i class="fas fa-user-circle mr-2"></i> CONTINUAR NO PERFIL',
                            cancelButtonColor: '#94a3b8',
                            customClass: {
                                popup: 'rounded-[32px]',
                                title: 'font-black text-slate-800',
                                confirmButton: 'rounded-full px-8 py-3 uppercase tracking-widest text-[11px] font-black',
                                cancelButton: 'rounded-full px-8 py-3 uppercase tracking-widest text-[11px] font-black'
                            }
                        });

                        console.log("PIX Polling Success - Redirecting to:", paidPaymentId ? `/escritorio-virtual/licenciamentos/${paidPaymentId}` : 'List');

                        if (result.isDismissed) {
                            setPaymentView('summary');
                            if (isAuditionCheckout) {
                                setShowAuditionModal(false);
                                fetchAuditions();
                            }
                            return;
                        }

                        if (isAuditionCheckout) {
                            // ✅ Audition success path: Keep them on page, open Audition environment!
                            Swal.fire({
                                title: 'Aguarde...',
                                text: 'Preparando ambiente de audição...',
                                allowOutsideClick: false,
                                didOpen: () => {
                                    Swal.showLoading();
                                }
                            });
                            setPaymentView('summary');
                            await fetchAuditions();
                            Swal.close();
                            setShowAuditionModal(true);
                        } else {
                            // ✅ Redirecionamento Pós-Pagamento (PIX Polling) - Standard Licensing
                            if (!auth.user?.todos_dados_completos) {
                                await Swal.fire({
                                    title: 'Perfil Incompleto',
                                    html: `
                                        <div style="text-align:center;">
                                            <p style="color:#64748b;font-size:14px;margin:0 0 12px;">Você precisa finalizar o preenchimento do seu perfil.</p>
                                            <p style="color:#94a3b8;font-size:12px;margin:0;">Somente após o preenchimento os contratos de licenciamento poderão ser emitidos.</p>
                                        </div>
                                    `,
                                    icon: 'warning',
                                    confirmButtonText: 'ATUALIZAR PERFIL',
                                    confirmButtonColor: '#6366f1',
                                    customClass: {
                                        popup: 'rounded-[32px]',
                                        title: 'font-black text-slate-800',
                                        confirmButton: 'rounded-full px-8 py-3 uppercase tracking-widest text-[11px] font-black'
                                    },
                                    allowOutsideClick: false
                                }).then((result) => {
                                    if (result.isConfirmed) {
                                        setShowSacolaModal(false);
                                        Swal.fire({
                                            title: 'Aguarde...',
                                            text: 'Inicializando escritório virtual...',
                                            allowOutsideClick: false,
                                            didOpen: () => {
                                                Swal.showLoading();
                                            }
                                        });
                                        router.visit('/escritorio-virtual?openProfile=1', {
                                            onFinish: () => Swal.close()
                                        });
                                    }
                                });
                            } else if (paidPaymentId) {
                                // ✅ Redirecionar direto para o licenciamento
                                console.log("Redirecting to specific liberation:", paidPaymentId);
                                // Usar window.location.href como teste de robustez se o router.visit falhar
                                window.location.href = `/escritorio-virtual/licenciamentos/${paidPaymentId}`;
                            } else {
                                console.warn("No payment_id found in PIX status response, falling back to list.");
                                router.visit('/escritorio-virtual/licenciamentos');
                            }
                        }

                        // ✅ LÓGICA DE INTERRUPÇÃO DO BÔNUS (ROLETA) - PIX Polling
                        // Como o polling não sabe o 'type' (se é unlock ou batch) facilmente aqui sem paymentData
                        // Mas podemos inferir pela referência ou pelo estado do modal
                        if (luckyDiscount > 0) {
                            const isUnlock = paymentData?.reference?.includes('LUCKY-UNLOCK');
                            if (isUnlock) {
                                setLuckyExpiry(0);
                                localStorage.setItem('lucky_expiry', '0');
                                console.log("Bônus preservado (cronômetro parado) após desbloqueio via PIX.");
                            } else {
                                setLuckyDiscount(0);
                                setLuckyExpiry(0);
                                localStorage.removeItem('lucky_discount');
                                localStorage.removeItem('lucky_expiry');
                                
                                // ✅ Liberar nova chance GRATUITA após a compra
                                setIsLocallyLocked(false);
                                localStorage.removeItem(`lucky_locked_${landpage.slug}`);
                                
                                console.log("Bônus utilizado e nova chance GRATUITA liberada após compra via PIX.");
                            }
                        }
                        
                        if (!isAuditionCheckout) {
                            // Redirecionar se necessário ou atualizar dados
                            setShowSacolaModal(false); // Fecha o checkout
                            setPaymentView('summary');
                            
                            if (paidPaymentId || !auth.user?.todos_dados_completos) {
                                Swal.fire({
                                    title: 'Aguarde...',
                                    text: 'Inicializando escritório virtual...',
                                    allowOutsideClick: false,
                                    didOpen: () => {
                                        Swal.showLoading();
                                    }
                                });
                            }
                        }
                    }
                } catch (error) {
                    console.error("Polling error:", error);
                }
            }, 3000);
        }
        return () => pollInterval && clearInterval(pollInterval);
    }, [paymentView, paymentData]);


    // ─── Payment States Reset ────────────────────────────────────────────────
    const resetPaymentState = useCallback(() => {
        setPaymentView('summary');
        setPaymentData(null);
        setPixLoading(false);
        setPaymentProcessing(false);
    }, []);

    // ─── Modal Close with Confirmation ───────────────────────────────────────
    const closeModalWithConfirmation = useCallback((modalSetter) => {
        const isInPaymentFlow = paymentView === 'pix' || paymentView === 'card' || paymentProcessing || pixLoading;

        if (isInPaymentFlow) {
            Swal.fire({
                title: 'Interromper Pagamento?',
                text: "Se você fechar agora, seu progresso de checkout será perdido.",
                icon: 'warning',
                showCancelButton: true,
                confirmButtonColor: '#ef4444',
                cancelButtonColor: '#94a3b8',
                confirmButtonText: 'Sim, Sair',
                cancelButtonText: 'Continuar Pagamento',
                background: '#ffffff',
                borderRadius: '32px',
                customClass: {
                    title: 'text-slate-800 font-black uppercase tracking-tighter text-xl',
                    htmlContainer: 'text-slate-500 font-bold uppercase tracking-widest text-[10px]',
                    confirmButton: 'rounded-full px-6 py-3 font-black uppercase tracking-widest text-[10px]',
                    cancelButton: 'rounded-full px-6 py-3 font-black uppercase tracking-widest text-[10px]'
                }
            }).then((result) => {
                if (result.isConfirmed) {
                    modalSetter(false);
                    resetPaymentState();
                }
            });
        } else {
            modalSetter(false);
            resetPaymentState();
        }
    }, [paymentView, paymentProcessing, pixLoading, resetPaymentState]);

    const [luckyDiscount, setLuckyDiscount] = useState(() => {
        const saved = localStorage.getItem('lucky_discount');
        const expiry = localStorage.getItem('lucky_expiry');
        if (saved && (expiry === '0' || (expiry && Date.now() < parseInt(expiry)))) {
            return parseFloat(saved);
        }
        // Limpa dados inválidos/expirados no init
        if (expiry && expiry !== '0' && Date.now() >= parseInt(expiry)) {
            localStorage.removeItem('lucky_discount');
            localStorage.removeItem('lucky_expiry');
        }
        return 0;
    });

    const [luckyExpiry, setLuckyExpiry] = useState(() => {
        const expiryStr = localStorage.getItem('lucky_expiry');
        if (expiryStr === '0') return 0;
        const expiry = parseInt(expiryStr) || 0;
        // Só retorna se ainda não expirou
        return (expiry > 0 && Date.now() < expiry) ? expiry : 0;
    });

    // ✅ PRE-LOAD IMAGES TO ELIMINATE LAG (Apenas primeiras 6 capas visíveis acima da dobra)
    useEffect(() => {
        if (musics && musics.length > 0) {
            musics.slice(0, 6).forEach(track => {
                if (track?.cover_image_url) {
                    const img = new Image();
                    img.src = track.cover_image_url;
                }
            });
        }
    }, [musics]);

    // ✅ REFRESH SACOLA DATA FROM SERVER (Fix stale images/URLs)
    useEffect(() => {
        const safeMusics = ensureArray(musics);
        const safeSacola = ensureArray(sacola);
        if (safeMusics.length > 0 && safeSacola.length > 0) {
            let hasChanges = false;
            const updated = safeSacola.filter(Boolean).map(item => {
                if (!item || !item.id) return item;
                const fresh = safeMusics.find(m => m && m.id === item.id);
                if (fresh && (fresh.cover_image_url !== item.cover_image_url || fresh.title !== item.title)) {
                    hasChanges = true;
                    return { ...item, ...fresh };
                }
                return item;
            });
            
            if (hasChanges) {
                setSacola(updated);
                if (authUser) {
                    localStorage.setItem(`sacola_${landpage.slug}_${authUser.id}`, JSON.stringify(updated));
                }
            }
        }
    }, [musics]);

    const handleLuckyWheelExpiration = useCallback(async () => {
        if (luckyDiscount > 0) {
            const prevVal = luckyDiscount;
            
            // Just clear the local discount timer state for now
            setLuckyDiscount(0);
            setLuckyExpiry(0);
            localStorage.removeItem('lucky_discount');
            localStorage.removeItem('lucky_expiry');

            // Notify server in background
            axios.post(`/p/${landpage.slug}/lucky-wheel/expired`).catch(() => {});

            Swal.fire({
                title: 'Bônus Expirado!',
                text: `Poxa, seu bônus de ${prevVal}% expirou. O valor voltou ao preço original. Você terá uma nova oportunidade em breve!`,
                icon: 'warning',
                confirmButtonText: 'ENTENDIDO',
                confirmButtonColor: '#1ed760'
            }).then((result) => {
                // When clicking "ENTENDIDO"
                if (result.isConfirmed) {
                    // Lock UI immediately
                    setIsLocallyLocked(true);
                    
                    // Refresh page to update isLuckyWheelLocked state and next play time from server
                    router.reload({ 
                        only: ['isLuckyWheelLocked', 'luckyWheelNextPlayAt'],
                        preserveState: true,
                        preserveScroll: true
                    });
                }
            });
        }
    }, [luckyDiscount, landpage.slug]);

    const handleUnlockLuckyWheel = async () => {
        // Agora ao invés de liberar direto, abre o modal de pagamento
        setShowLuckyUnlockModal(true);
        setPaymentView('summary'); // Garante que comece no resumo
    };



    const handleLuckyWheelClick = () => {
        if (isLuckyWheelLocked || isLocallyLocked) {
            Swal.fire({
                title: 'ROLETA BLOQUEADA!',
                html: `
                    <div class="mb-6 overflow-hidden rounded-2xl shadow-lg border border-slate-100">
                        <img src="/images/banners/roleta.png" class="w-full h-auto" />
                    </div>
                    <p class="text-slate-500 font-bold uppercase tracking-widest text-[10px] mb-4">Você não possui giros disponíveis.</p>
                    <p class="text-slate-400 text-[10px] uppercase tracking-widest font-bold">Desbloqueie agora para ganhar descontos exclusivos de até <strong class="text-emerald-600">${luckyWheelSettings.maxBonus}%</strong> em sua sacola.</p>
                    <p class="text-slate-400 text-[10px] uppercase tracking-widest font-bold mt-4">Libere agora por apenas <strong class="text-slate-700">R$ ${new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2 }).format(luckyWheelSettings.unlockPrice || 10.0)}</strong></p>
                `,
                showCancelButton: true,
                confirmButtonText: '<i class="fas fa-unlock mr-2"></i> LIBERAR AGORA',
                cancelButtonText: 'AGORA NÃO',
                confirmButtonColor: '#1ed760',
                cancelButtonColor: '#64748b',
                background: '#ffffff',
                customClass: {
                    popup: 'rounded-[40px]',
                    title: 'font-black text-slate-800',
                    confirmButton: 'rounded-full px-8 py-4 uppercase tracking-widest text-[11px] font-black',
                    cancelButton: 'rounded-full px-8 py-4 uppercase tracking-widest text-[11px] font-black'
                }
            }).then((result) => {
                if (result.isConfirmed) {
                    handleUnlockLuckyWheel();
                }
            });
            return;
        }
        setShowLuckyWheel(true);
    };

    // Global Expiration Checker — lê do localStorage para evitar closure stale
    useEffect(() => {
        if (luckyDiscount <= 0) return;

        const interval = setInterval(() => {
            // Lê diretamente do storage para evitar race condition com closures
            const storedExpiry = parseInt(localStorage.getItem('lucky_expiry')) || 0;
            const storedDiscount = parseFloat(localStorage.getItem('lucky_discount')) || 0;

            // Só dispara se o desconto está ativo no storage E o tempo expirou
            if (storedDiscount > 0 && storedExpiry > 0 && Date.now() >= storedExpiry) {
                handleLuckyWheelExpiration();
                clearInterval(interval);
            }
        }, 1000);

        return () => clearInterval(interval);
    }, [luckyDiscount, handleLuckyWheelExpiration]);
    const [showLuckyWheel, setShowLuckyWheel] = useState(false);


    const handleLuckyWheelFinished = async (result) => {
        const discount = parseInt(result.label.replace('%', ''));
        const duration = luckyWheelSettings.duration || 10;
        
        setLuckyDiscount(discount);
        
        try {
            await axios.post(`/api/v2/lucky-wheel/save-result/${landpage.slug}`, {
                discount: discount,
                duration: duration
            });
            console.log("Resultado da roleta salvo no servidor");
        } catch (e) {
            console.error("Erro ao salvar resultado da roleta", e);
        }
    };


    // Keep refs in sync for stale-closure-safe access inside useCallback handlers
    useEffect(() => { viewingAuditionIdRef.current = viewingAuditionId; }, [viewingAuditionId]);
    useEffect(() => { showAuditionModalRef2.current = showAuditionModal; }, [showAuditionModal]);

    // 🔄 Auto-reset checkout state when modals are closed or navigation happens
    useEffect(() => {
        if (!showSacolaModal && !showAuditionModal) {
            setPaymentView('summary');
        }
    }, [showSacolaModal, showAuditionModal]);

    // ⏸️ Pause audio playback when any checkout modal is opened
    useEffect(() => {
        if (showSacolaModal || showAuditionModal || showLuckyUnlockModal) {
            if (audioRef.current && !audioRef.current.paused) {
                audioRef.current.pause();
            }
        }
    }, [showSacolaModal, showAuditionModal, showLuckyUnlockModal]);

    useEffect(() => {
        if (!showAuditionModal) {
            setViewingAuditionId(null);
            viewingAuditionIdRef.current = null;
            setPaymentView('summary');
            // When audition modal closes, stop any audition audio and reset source to vitrine
            if (playSourceRef.current === 'audition') {
                if (audioRef.current) {
                    audioRef.current.pause();
                }
                setIsAudioPlaying(false);
                setPlayingId(null);
                currentPlayingIdRef.current = null;
                setPlaySource('vitrine');
                playSourceRef.current = 'vitrine';
            }
        }
    }, [showAuditionModal]);


    // Limpa dados de pagamento se a sacola ou audição mudar (evita cache de valor errado)
    useEffect(() => {
        setPaymentData(null);
    }, [sacola, viewingAuditionId]);

    // ✅ AUTO-CALCULATE PRICING
    useEffect(() => {
        const controller = new AbortController();

        const fetchPricing = async () => {
            const activeAudition = viewingAudition || (activeAuditionId ? auditions.find(a => a.id === activeAuditionId) : null);
            const items = showSacolaModal 
                ? sacola 
                : (activeAudition?.items?.map(i => ({ ...(i.music || {}), price: (i.credits || 5) * 100 })) || []);

            if (items.length === 0) {
                setCalculatedPricing(null);
                return;
            }
            
            setIsPricingLoading(true);
            try {
                const isAuditionMode = (!!viewingAudition || !!activeAudition) && !showSacolaModal;
                const res = await axios.post('/api/v3/pagamento/calcular-preco', { 
                    items,
                    landpage_slug: landpage.slug,
                    target_context: isAuditionMode ? 'audition' : 'sacola',
                    is_audition: isAuditionMode
                }, { signal: controller.signal });
                if (res.data.success) {
                    setCalculatedPricing(res.data.pricing);
                    
                    // ✅ SINCRONIZAÇÃO: Se o servidor retornou um bônus da roleta diferente do que temos no state, atualiza.
                    // Isso resolve inconsistências quando o usuário remove/adiciona itens e o servidor tem o bônus no DB.
                    if (res.data.pricing.lucky_bonus) {
                        const serverPercent = res.data.pricing.lucky_bonus.percent;
                        if (serverPercent > 0 && serverPercent !== luckyDiscount) {
                            console.log(`Syncing luckyDiscount from server: ${serverPercent}%`);
                            setLuckyDiscount(serverPercent);
                            localStorage.setItem('lucky_discount', serverPercent.toString());
                        }
                    }
                }
            } catch (e) {
                if (axios.isCancel(e) || e?.code === 'ERR_CANCELED') {
                    // Requisição cancelada por nova chamada — ignorar silenciosamente
                    return;
                }
                console.error("Erro ao calcular preço", e);
            } finally {
                if (!controller.signal.aborted) {
                    setIsPricingLoading(false);
                }
            }
        };

        if (showSacolaModal || (viewingAudition && viewingAudition.status === 'open') || activeAuditionId) {
            fetchPricing();
        }

        return () => controller.abort();
    }, [sacola.length, viewingAudition, viewingAuditionId, activeAuditionId, showSacolaModal, luckyDiscount]);

    const preencherCartaoTeste = () => {
        setCardData({
            number: '4111111111111111',
            name: 'PAGBANK TESTE',
            expiry: '12/30',
            cvv: '123',
            installments: 1
        });
        
        if (typeof Swal !== 'undefined') {
            Swal.fire({
                title: 'Cartão de Teste!',
                text: 'Dados do PagBank preenchidos com sucesso.',
                icon: 'success',
                timer: 1500,
                showConfirmButton: false,
                toast: true,
                position: 'top-end'
            });
        }
    };

    const handlePaymentRequest = async (type, method, cardDataArg = null) => {
        let amount, currentReference, items;

        let baseAmount = 0;

        if (type === 'LUCKY-UNLOCK') {
            // Fluxo de Desbloqueio da Roleta
            baseAmount = (luckyWheelSettings.unlockPrice || 10) * 100;
            amount = baseAmount; // centavos
            currentReference = `LUCKY-UNLOCK-${authUser?.id || 'guest'}-${Date.now()}`;
            items = [{
                id: 'LUCKY-UNLOCK',
                reference_id: `LUCKY-UNLOCK`,
                name: `Desbloqueio de Roleta`,
                quantity: 1,
                unit_amount: amount
            }];
        } else {
            // Fluxo Padrão (Audição ou Sacola)
            const targetAudition = viewingAuditionId ? viewingAudition : activeAudition;
            const isAudition = type === 'AUDITION' && !!targetAudition && targetAudition?.items?.length > 0;
            
            baseAmount = isAudition 
                ? targetAudition.total_credits * 100
                : (calculatedPricing ? calculatedPricing.total : sacola.length * pricePerHit * 100);
            
            // O desconto agora é aplicado AUTOMATICAMENTE pelo servidor via PricingService para licenças.
            // Para audições, aplicamos o desconto local se roleta ativo.
            amount = baseAmount;

            // ✅ SE O DESCONTO NÃO FOI APLICADO PELO BACKEND (ex: bônus volátil do front ou audição)
            // Nós aplicamos ele aqui para garantir que o valor enviado ao PagBank esteja correto.
            if (luckyDiscount > 0 && (isAudition || !calculatedPricing || !calculatedPricing.lucky_bonus)) {
                amount = Math.round(baseAmount * (1 - (luckyDiscount / 100)));
            }
            
            currentReference = isAudition 
                ? `AUDITION-${targetAudition.id}` 
                : `LICENSE-BATCH-${authUser?.id || 'guest'}-${Date.now()}`;

            // Mapeia os itens
            if (calculatedPricing && calculatedPricing.items && !isAudition) {
                // ✅ SEGURANÇA: filtra pelo IDs da sacola ATUAL para evitar que um
                // calculatedPricing stale (calculado com mais músicas) inclua itens
                // que o usuário já removeu antes de pagar.
                const currentSacolaIds = new Set(sacola.map(m => m.id));
                const validPricingItems = calculatedPricing.items.filter(item => currentSacolaIds.has(item.id));

                if (validPricingItems.length > 0) {
                    items = validPricingItems.map(item => ({
                        reference_id: `LICENSE-${item.id}`,
                        name: 'Licença: ' + (item.title || 'Hit'),
                        quantity: 1,
                        unit_amount: Math.round(item.applied_price)
                    }));
                } else {
                    // Fallback: calculatedPricing completamente inválido, usa sacola diretamente
                    items = sacola.map(music => ({
                        reference_id: `LICENSE-${music.id}`,
                        name: `Licença: ${music.title}`,
                        quantity: 1,
                        unit_amount: pricePerHit * 100
                    }));
                }
            } else {
                items = isAudition 
                    ? targetAudition.items.map(item => ({
                        reference_id: `HIT-${item.music_id}`,
                        name: `Audição: ${item.music?.title || 'Hit'}`,
                        quantity: 1,
                        unit_amount: Math.round(Number(item.credits || pricePerHit || 10) * 100)
                      }))
                    : sacola.map(music => ({
                        reference_id: `LICENSE-${music.id}`,
                        name: `Licença: ${music.title}`,
                        quantity: 1,
                        unit_amount: pricePerHit * 100
                      }));
            }
        }
        
        if (type === 'LICENSE' && amount <= 0) {
            Swal.fire({
                icon: 'warning',
                title: 'Operação não permitida',
                text: 'Não é possível finalizar um licenciamento com valor zero no checkout padrão.',
                confirmButtonColor: '#55BAAE'
            });
            return;
        }
        
        if (method === 'pix' && paymentData && paymentData.reference === currentReference && paymentData.amount === (amount / 100)) {
            setPaymentView('pix');
            return;
        }

        if (method === 'pix') {
            setPixLoading(true);
            Swal.fire({
                title: 'Gerando PIX...',
                html: customLoaderHtml('Conectando ao PagBank para gerar o QR Code...'),
                showConfirmButton: false,
                allowOutsideClick: false,
                customClass: { container: '!z-[9999]' },
                didOpen: () => {
                    document.querySelector('.swal2-container')?.style.setProperty('z-index', '99999', 'important');
                }
            });
        } else {
            setPaymentProcessing(true);
            Swal.fire({
                title: 'Processando Pagamento...',
                html: customLoaderHtml('Autorizando pagamento com a operadora...'),
                showConfirmButton: false,
                allowOutsideClick: false
            });
        }

        try {
            const commonData = {
                customer_name: cardDataArg?.name || authUser?.name || 'Compositor Cliente',
                customer_email: authUser?.email || 'contato@compositortop.com.br',
                customer_phone: authUser?.phone || '11999999999',
                customer_cpf: (cardDataArg?.cpf || authUser?.cpf || '12345678909').replace(/\D/g, ''),
                reference: currentReference,
                amount: amount / 100,
                payment_type: method === 'pix' ? 'pix' : 'credit_card',
                items,
                landpage_slug: landpage.slug,
                landpage_id: landpage.id,
                // ✅ ENVIAR DADOS DO BÔNUS DA ROLETA
                lucky_discount_percent: luckyDiscount,
                lucky_discount_value: luckyDiscount > 0 ? (((viewingAudition?.total_credits || sacola.length * pricePerHit) * (luckyDiscount / 100))) : 0
            };

            const endpoint = (type === 'LUCKY-UNLOCK') ? '/pagbank/process' : (method === 'pix' ? '/api/v3/pagamento/pix' : '/api/v3/pagamento/cartao');

            if (method === 'pix') {
                const res = await axios.post(endpoint, commonData);
                setPixLoading(false);
                Swal.close();
                if (res.data?.status === 'PAID') {
                    setPaymentProcessing(false);
                    const isAuditionCheckout = viewingAuditionId !== null;
                    setPaymentView('summary');
                    setTermsAccepted(false);
                    setAuditionTermsAccepted(false);
                    setShowSacolaModal(false);
                    setSacola([]);
                    setLuckyDiscount(0);
                    setLuckyExpiry(0);
                    localStorage.removeItem('lucky_discount');
                    localStorage.removeItem('lucky_expiry');

                    const orderIdToView = res.data?.order_id || res.data?.payment_id || res.data?.reference_id || currentReference;
                    const result = await Swal.fire({
                        title: 'Sucesso!',
                        html: `
                            <div style="text-align:center;">
                                <p style="color:#64748b;font-size:14px;margin:0 0 20px;">${isAuditionCheckout ? 'Seu licenciamento de audição foi processado com sucesso. Divirta-se!' : 'Pagamento processado com sucesso!'}</p>
                                <button class="btn-comprovante" 
                                   style="display: inline-block; background: #27AE60; color: white; padding: 12px 24px; border-radius: 50px; text-decoration: none; font-weight: 900; font-size: 11px; letter-spacing: 1px; text-transform: uppercase; box-shadow: 0 4px 12px rgba(39, 174, 96, 0.3); border: none; cursor: pointer;"
                                >
                                    <i class="fas fa-file-download" style="margin-right: 8px;"></i>
                                    BAIXAR COMPROVANTE
                                </button>
                            </div>
                        `,
                        icon: 'success',
                        didOpen: (popup) => {
                            const btn = popup.querySelector('.btn-comprovante');
                            if (btn) {
                                btn.addEventListener('click', (e) => {
                                    e.preventDefault();
                                    if (orderIdToView) {
                                        Swal.close();
                                        handleViewReceipt(`/comprovante-licenciamento/${orderIdToView}`);
                                    } else {
                                        Swal.close();
                                    }
                                });
                            }
                        },
                        confirmButtonText: isAuditionCheckout ? '<i class="fas fa-headphones mr-2"></i> IR PARA O AMBIENTE DE AUDIÇÃO' : '<i class="fas fa-briefcase mr-2"></i> IR PARA O ESCRITÓRIO VIRTUAL',
                        confirmButtonColor: '#55BAAE',
                        showCancelButton: true,
                        cancelButtonText: '<i class="fas fa-user-circle mr-2"></i> CONTINUAR NO PERFIL',
                        cancelButtonColor: '#94a3b8',
                        customClass: {
                            popup: 'rounded-[32px]',
                            title: 'font-black text-slate-800',
                            confirmButton: 'rounded-full px-8 py-3 uppercase tracking-widest text-[11px] font-black',
                            cancelButton: 'rounded-full px-8 py-3 uppercase tracking-widest text-[11px] font-black'
                        }
                    });

                    if (result.isConfirmed) {
                        if (isAuditionCheckout) {
                            setShowAuditionTermsModal(true);
                        } else {
                            window.location.href = '/escritorio-virtual/licenciamentos';
                        }
                    }
                    return;
                }
                setPaymentData({ ...res.data, reference: currentReference, amount });
                setPaymentView(prev => (prev === 'options' || prev === 'pix') ? 'pix' : prev);
            } else {
                const cardPayload = {
                    ...commonData,
                    card_number: (cardDataArg || cardData).number,
                    card_expiry: (cardDataArg || cardData).expiry,
                    card_cvv: (cardDataArg || cardData).cvv,
                    card_holder: (cardDataArg || cardData).name,
                    installments: (cardDataArg || cardData).installments || 1
                };

                // O endpoint de licenciamento espera os dados dentro de 'pagamento'
                // O endpoint da roleta espera os dados flat
                const finalPayload = (type === 'LUCKY-UNLOCK') ? cardPayload : { pagamento: cardPayload };

                const res = await axios.post(endpoint, finalPayload);
                
                if (res.data.success) {
                    setPaymentProcessing(false);
                    if (showLuckyUnlockModal) {
                        // 1. Notificar o servidor que a roleta foi desbloqueada via pagamento
                        await axios.post(`/api/v2/lucky-wheel/unlock/${landpage.slug}`).catch(err => {
                            console.error("Lucky Wheel Unlock Error:", err.response || err);
                        });

                        // ✅ REFRESH: Sincronizar estado bloqueado do servidor
                        router.reload({ only: ['isLuckyWheelLocked'] });

                        // 2. Limpar bônus antigo (se houver) para dar lugar ao novo giro
                        setIsLocallyLocked(false);
                        localStorage.removeItem(`lucky_locked_${landpage.slug}`);
                        setLuckyDiscount(0);
                        setLuckyExpiry(0);
                        localStorage.removeItem('lucky_discount');
                        localStorage.removeItem('lucky_expiry');

                        // 3. Modal Única: Roleta Desbloqueada
                        await Swal.fire({
                            title: '✅ Roleta Desbloqueada!',
                            html: `
                                <div style="text-align:center;">
                                    <p style="color:#64748b;font-size:14px;margin:0 0 12px;">Seu pagamento foi confirmado e sua chance de ganhar bônus foi restaurada!</p>
                                    <p style="color:#1e293b;font-size:13px;font-weight:900;margin:0;text-transform:uppercase;letter-spacing:1px;">Gire a roleta agora para garantir seu novo desconto.</p>
                                </div>
                            `,
                            icon: 'success',
                            confirmButtonText: 'GIRAR A ROLETA AGORA!',
                            confirmButtonColor: '#1ed760',
                            customClass: {
                                popup: 'rounded-[32px]',
                                title: 'font-black text-slate-800',
                                confirmButton: 'rounded-full px-8 py-3 uppercase tracking-widest text-[11px] font-black'
                            },
                            allowOutsideClick: false
                        });

                        // 4. Resetar estados e ABRIR A ROLETA automaticamente
                        setShowLuckyUnlockModal(false);
                        setPaymentView('summary');
                        setPaymentData(null);
                        // setShowSacolaModal(false); // Mantém a sacola aberta para o usuário ver o desconto ser aplicado
                        setShowLuckyWheel(true);  // Abre a roleta!
                    } else {
                        const isAuditionCheckout = viewingAuditionId !== null;

                        // ✅ Fechar checkout e limpar estados ANTES do modal para visualização limpa
                        setPaymentProcessing(false);
                        setPaymentView('summary');
                        setTermsAccepted(false);
                        setAuditionTermsAccepted(false);
                        setShowSacolaModal(false);
                        setSacola([]);
                        setLuckyDiscount(0);
                        setLuckyExpiry(0);
                        localStorage.removeItem('lucky_discount');
                        localStorage.removeItem('lucky_expiry');

                        // Modal 1: Pagamento realizado com sucesso (Geral)
                        const orderIdToView = res.data?.order_id || res.data?.payment_id || res.data?.reference_id || paymentData?.order_id || paymentData?.payment_id || currentReference;
                        const result = await Swal.fire({
                            title: 'Sucesso!',
                            html: `
                                <div style="text-align:center;">
                                    <p style="color:#64748b;font-size:14px;margin:0 0 20px;">${isAuditionCheckout ? 'Seu licenciamento de audição foi processado com sucesso. Divirta-se!' : 'Pagamento processado com sucesso!'}</p>
                                    <button class="btn-comprovante" 
                                       style="display: inline-block; background: #27AE60; color: white; padding: 12px 24px; border-radius: 50px; text-decoration: none; font-weight: 900; font-size: 11px; letter-spacing: 1px; text-transform: uppercase; box-shadow: 0 4px 12px rgba(39, 174, 96, 0.3); border: none; cursor: pointer;"
                                    >
                                        <i class="fas fa-file-download" style="margin-right: 8px;"></i>
                                        BAIXAR COMPROVANTE
                                    </button>
                                </div>
                            `,
                            icon: 'success',
                            didOpen: (popup) => {
                                const btn = popup.querySelector('.btn-comprovante');
                                if (btn) {
                                    btn.addEventListener('click', (e) => {
                                        e.preventDefault();
                                        if (orderIdToView) {
                                            Swal.close();
                                            handleViewReceipt(`/comprovante-licenciamento/${orderIdToView}`);
                                        } else {
                                            Swal.close();
                                        }
                                    });
                                }
                            },
                            confirmButtonText: isAuditionCheckout ? '<i class="fas fa-headphones mr-2"></i> IR PARA O AMBIENTE DE AUDIÇÃO' : '<i class="fas fa-briefcase mr-2"></i> IR PARA O ESCRITÓRIO VIRTUAL',
                            confirmButtonColor: '#55BAAE',
                            showCancelButton: true,
                            cancelButtonText: '<i class="fas fa-user-circle mr-2"></i> CONTINUAR NO PERFIL',
                            cancelButtonColor: '#94a3b8',
                            customClass: {
                                popup: 'rounded-[32px]',
                                title: 'font-black text-slate-800',
                                confirmButton: 'rounded-full px-8 py-3 uppercase tracking-widest text-[11px] font-black',
                                cancelButton: 'rounded-full px-8 py-3 uppercase tracking-widest text-[11px] font-black'
                            }
                        });

                        if (result.isDismissed) {
                            setPaymentView('summary');
                            if (isAuditionCheckout) {
                                setShowAuditionModal(false);
                                fetchAuditions();
                            }
                            return;
                        }
                        
                        if (isAuditionCheckout) {
                            // ✅ Audition success path: Keep them on page, open Audition environment!
                            Swal.fire({
                                title: 'Aguarde...',
                                text: 'Preparando ambiente de audição...',
                                allowOutsideClick: false,
                                didOpen: () => {
                                    Swal.showLoading();
                                }
                            });
                            setPaymentView('summary');
                            await fetchAuditions();
                            Swal.close();
                            setShowAuditionModal(true);
                        } else {
                            // Redireciona para o escritório virtual - Standard Licensing
                            window.location.href = '/escritorio-virtual';
                            const paidPaymentId = res.data.payment_id;
                            console.log("Credit Card Success - Redirecting to:", paidPaymentId ? `/escritorio-virtual/licenciamentos/${paidPaymentId}` : 'List');

                            if (viewingAuditionId) {
                                fetchAuditions();
                            } else {
                                // Limpar sacola após pagamento bem-sucedido
                                setSacola([]);
                            }

                            // Verificação de Perfil Incompleto (Regra Pós-Pagamento)
                            if (!auth.user?.todos_dados_completos) {
                                await Swal.fire({
                                    title: 'Perfil Incompleto',
                                    html: `
                                        <div style="text-align:center;">
                                            <p style="color:#64748b;font-size:14px;margin:0 0 12px;">Você precisa finalizar o preenchimento do seu perfil.</p>
                                            <p style="color:#94a3b8;font-size:12px;margin:0;">Somente após o preenchimento os contratos de licenciamento poderão ser emitidos.</p>
                                        </div>
                                    `,
                                    icon: 'warning',
                                    confirmButtonText: 'ATUALIZAR PERFIL',
                                    confirmButtonColor: '#6366f1',
                                    customClass: {
                                        popup: 'rounded-[32px]',
                                        title: 'font-black text-slate-800',
                                        confirmButton: 'rounded-full px-8 py-3 uppercase tracking-widest text-[11px] font-black'
                                    },
                                    allowOutsideClick: false
                                }).then((result) => {
                                    if (result.isConfirmed) {
                                        setShowSacolaModal(false);
                                        Swal.fire({
                                            title: 'Aguarde...',
                                            text: 'Inicializando escritório virtual...',
                                            allowOutsideClick: false,
                                            didOpen: () => {
                                                Swal.showLoading();
                                            }
                                        });
                                        router.visit('/escritorio-virtual?openProfile=1', {
                                            onFinish: () => Swal.close()
                                        });
                                    }
                                });
                            } else if (paidPaymentId) {
                                // ✅ Redirecionar direto para o licenciamento
                                console.log("Redirecting to specific liberation (CC):", paidPaymentId);
                                // Usar window.location.href como teste de robustez se o router.visit falhar
                                window.location.href = `/escritorio-virtual/licenciamentos/${paidPaymentId}`;
                            } else {
                                console.warn("No payment_id found in CC response, falling back to list.");
                                router.visit('/escritorio-virtual/licenciamentos');
                            }
                        }

                        // ✅ LÓGICA DE INTERRUPÇÃO DO BÔNUS (ROLETA)
                        // Se o pagamento for finalizado, o contador do bônus deve ser interrompido.
                        // Caso ele tenha usado (compra normal), limpamos.
                        // Caso ele NÃO tenha usado (ex: desbloqueio de roleta), paramos o cronômetro para uso futuro.
                        if (luckyDiscount > 0) {
                            // Limpar o bônus pois foi utilizado na compra da sacola/audição (ou ignorado no unlock)
                            setLuckyDiscount(0);
                            setLuckyExpiry(0);
                            localStorage.removeItem('lucky_discount');
                            localStorage.removeItem('lucky_expiry');
                            
                            // ✅ Liberar nova chance GRATUITA após a compra
                            setIsLocallyLocked(false);
                            localStorage.removeItem(`lucky_locked_${landpage.slug}`);
                            
                            console.log("Bônus finalizado e nova chance GRATUITA liberada.");
                        }
                    }
                    setPaymentData(null);
                }
            }
        } catch (error) {
            console.error('Payment Error:', error);
            const errorMsg = error.response?.data?.message || error.message || 'Falha ao processar pagamento.';
            const networkErrorMsg = (!error.response) ? ' (Erro de Rede/CORS)' : '';
            
            // Auto-remove exclusive tracks from cart
            if (error.response?.data?.error_type === 'exclusive_conflict' && error.response.data.track_ids) {
                const exclusiveIds = new Set(error.response.data.track_ids.map(String));
                setSacola(prev => prev.filter(m => !exclusiveIds.has(String(m.id))));
            }

            Swal.fire('Erro', `${errorMsg}${networkErrorMsg}`, 'error');
        } finally {
            setPixLoading(false);
            setPaymentProcessing(false);
        }
    };

    // ✅ ANIMATION SYSTEM (Flying Items)
    const [flyingItems, setFlyingItems] = useState([]);
    const triggerFlyingAnimation = (startX, startY, type, music) => {
        const id = Date.now();
        const targetId = type === 'favorites' ? 'nav-heart' : (type === 'sacola' ? (document.getElementById('header-sacola-audition') ? 'header-sacola-audition' : 'header-sacola') : 'nav-audition');
        const targetElement = document.getElementById(targetId);
        if (!targetElement) return;
        
        const rect = targetElement.getBoundingClientRect();
        const endX = rect.left + rect.width / 2;
        const endY = rect.top + rect.height / 2;
        
        const diffX = endX - startX;
        const diffY = endY - startY;
        const midX = diffX / 2;
        const midY = diffY / 2 - 200;

        setFlyingItems(prev => [...prev, { id, startX, startY, midX, midY, diffX, diffY, type, music }]);
        setTimeout(() => setFlyingItems(prev => prev.filter(i => i.id !== id)), 800);
    };

    // Helper memo for the current visible wishlist items
    const wishlist = useMemo(() => {
        const active = wishlists.find(w => w.id == activeWishlistId);
        if (!active) return [];
        // Map items to music structure if coming from DB (items.music)
        return active.items.map(item => item.music ? item.music : item);
    }, [wishlists, activeWishlistId]);

    const fetchMusics = async (pageNum = 1, reset = false) => {
        if (isLoadingMore) return;
        setIsLoadingMore(true);
        try {
            const currentParams = new URLSearchParams(window.location.search);
            currentParams.set('page', pageNum);
            if (activeCampaign?.code && !currentParams.has('c')) {
                currentParams.set('c', activeCampaign.code);
            }
            if (vitrineSeed && !currentParams.has('seed')) {
                currentParams.set('seed', vitrineSeed);
            }
            
            const res = await axios.get(`/p/${landpage.slug}/musics?${currentParams.toString()}`);
            if (reset) {
                setMusics(res.data.data);
            } else {
                setMusics(prev => [...prev, ...res.data.data]);
            }
            setPage(res.data.current_page);
            setHasMore(res.data.current_page < res.data.last_page);
        } catch (e) {
            console.error('Failed to fetch musics', e);
        } finally {
            setIsLoadingMore(false);
        }
    };

    useEffect(() => {
        if (isFirstMount.current) {
            isFirstMount.current = false;
            return;
        }
        const timeout = setTimeout(() => {
            fetchMusics(1, true);
        }, 500);
        return () => clearTimeout(timeout);
    }, [activeFilter, searchTerm]);

    // O estado agora é apenas as músicas carregadas (o filtro já foi feito no servidor)
    const filteredMusics = musics;

    // A ordem das músicas deve seguir o catálogo natural (top plays configurado em settings + restante aleatório por categoria)
    const displayMusics = filteredMusics;

    const hasActiveSearch = useMemo(() => {
        return Object.values(appliedFilters).some(v => {
            if (typeof v === 'object' && !Array.isArray(v)) {
                return Object.values(v).some(val => val > 0);
            }
            if (Array.isArray(v)) return v.length > 0;
            return v !== '';
        });
    }, [appliedFilters]);

    const handleClearSearch = useCallback(() => {
        setPendingFilters(EMPTY_SEARCH_FILTERS);
        setAppliedFilters(EMPTY_SEARCH_FILTERS);
        setGenreFilterSearch('');
        
        router.get(`/p/${landpage.slug}`, {}, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    }, [landpage.slug]);

    const executeSearchWithFilters = useCallback((filtersToApply) => {
        setAppliedFilters(filtersToApply);
        setPendingFilters(filtersToApply);

        // Verifica se ainda há algum filtro ativo
        const hasFilters = Object.values(filtersToApply).some(v => {
            if (typeof v === 'object' && !Array.isArray(v)) {
                return Object.values(v).some(val => val > 0);
            }
            if (Array.isArray(v)) return v.length > 0;
            return v !== '';
        });

        if (!hasFilters) {
            handleClearSearch();
            return;
        }

        const params = {
            browser_session_uuid: getBrowserSessionId(),
            is_search: 1
        };

        const qParts = [];
        if (filtersToApply.title) qParts.push(filtersToApply.title);
        if (filtersToApply.lyrics) qParts.push(filtersToApply.lyrics);
        if (qParts.length > 0) params.q = qParts.join(' ');

        if (filtersToApply.genre && filtersToApply.genre.length > 0) {
            const genreIds = [];
            filtersToApply.genre.forEach(gName => {
                const main = globalGenres?.find(g => g.name === gName);
                if (main) { genreIds.push(main.id); return; }
                globalGenres?.forEach(main => {
                    const sub = main.subgenres?.find(s => s.name === gName);
                    if (sub) genreIds.push(sub.id);
                });
            });
            if (genreIds.length > 0) params.genre_id = genreIds.join(',');
        }

        if (filtersToApply.duration) params.duration = filtersToApply.duration;

        if (filtersToApply.mood) {
            if (typeof filtersToApply.mood === 'object') {
                const activeMoods = Object.entries(filtersToApply.mood).filter(([k,v]) => v > 0);
                if (activeMoods.length > 0) {
                    activeMoods.forEach(([k,v]) => {
                        params[`mood[${k}]`] = v;
                    });
                }
            } else if (typeof filtersToApply.mood === 'string') {
                params.mood = filtersToApply.mood;
            }
        }

        if (filtersToApply.energy) params.energy = filtersToApply.energy;
        if (filtersToApply.vocal && filtersToApply.vocal.length > 0) params.vocal_gender = filtersToApply.vocal.join(',');
        if (filtersToApply.complexity) params.complexity = filtersToApply.complexity;
        if (filtersToApply.chorus) params.chorus = filtersToApply.chorus;
        if (filtersToApply.licensing) params.licensing = filtersToApply.licensing;

        // Se houver campanha ativa ou parâmetro c, mantém para persistência de rota limpa e métricas
        const campaignCode = activeCampaign?.code;
        const targetPath = campaignCode ? `/p/${landpage.slug}/${campaignCode}` : `/p/${landpage.slug}`;

        router.get(targetPath, params, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    }, [landpage.slug, globalGenres, handleClearSearch, activeCampaign]);

    const handleApplySearch = useCallback(() => {
        setShowSearchModal(false);
        executeSearchWithFilters(pendingFilters);
    }, [pendingFilters, executeSearchWithFilters]);

    const filteredGlobalGenres = useMemo(() => {
        if (!genreFilterSearch || !genreFilterSearch.trim()) return globalGenres || [];
        const q = genreFilterSearch.toLowerCase().trim();
        return (globalGenres || []).filter(parent => {
            const matchesParent = parent.name?.toLowerCase().includes(q);
            const matchesSub = parent.subgenres?.some(sub => sub.name?.toLowerCase().includes(q));
            return matchesParent || matchesSub;
        });
    }, [globalGenres, genreFilterSearch]);

    const getMainGenresString = useCallback((music) => {
        if (!music) return 'Gênero';
        const mainNames = new Set();
        
        // 1. Categorias com parent_id nulo (Gêneros Principais)
        if (Array.isArray(music.categories) && music.categories.length > 0) {
            music.categories.forEach(cat => {
                if (!cat.parent_id && cat.name) {
                    mainNames.add(cat.name.trim());
                }
            });
        }

        // 2. Categoria direta legada se for principal
        if (music.category && !music.category.parent_id && music.category.name) {
            mainNames.add(music.category.name.trim());
        }

        // 3. Fallback: se nenhuma categoria principal foi encontrada com parent_id nulo
        if (mainNames.size === 0) {
            if (Array.isArray(music.categories) && music.categories.length > 0) {
                music.categories.forEach(cat => {
                    if (cat.name) mainNames.add(cat.name.trim());
                });
            } else if (music.category?.name) {
                mainNames.add(music.category.name.trim());
            } else if (music.category_name) {
                mainNames.add(music.category_name.trim());
            }
        }

        const list = Array.from(mainNames);
        return list.length > 0 ? list.join(', ') : 'Gênero';
    }, []);

    const topMusicsSorted = useMemo(() => {
        return [...topMusics].sort((a, b) => (a.order || 0) - (b.order || 0));
    }, [topMusics]);

    // Música ativa exibida no player superior de vinil do modo grade
    const gridActiveMusic = useMemo(() => {
        if (playingId) {
            const found = musics?.find(m => m.id === playingId);
            if (found) return found;
        }
        return musics?.[0] || null;
    }, [playingId, musics]);

    const topGenreText = useMemo(() => {
        if (!gridActiveMusic) return 'MÚSICA';
        return getMainGenresString(gridActiveMusic) || gridActiveMusic.category?.name || 'MÚSICA';
    }, [gridActiveMusic, getMainGenresString]);

    const isTopWishlisted = useMemo(() => {
        if (!gridActiveMusic) return false;
        return wishlist.some(m => m.id == gridActiveMusic.id);
    }, [gridActiveMusic, wishlist]);

    const isTopInSacola = useMemo(() => {
        if (!gridActiveMusic) return false;
        return sacola.some(m => String(m.id) === String(gridActiveMusic.id));
    }, [gridActiveMusic, sacola]);

    const isTopInAudition = useMemo(() => {
        if (!gridActiveMusic) return false;
        return activeOpenAudition?.items?.some(i => String(i.music_id) === String(gridActiveMusic.id));
    }, [gridActiveMusic, activeOpenAudition]);

    const isTopPaid = useMemo(() => {
        if (!gridActiveMusic) return false;
        return paidMusicsIds.includes(gridActiveMusic.id);
    }, [gridActiveMusic, paidMusicsIds]);

    const isTopComposer = useMemo(() => {
        if (!gridActiveMusic) return false;
        return composerMusicIds.includes(gridActiveMusic.id);
    }, [gridActiveMusic, composerMusicIds]);

    const isTopPlayerPlaying = playSource === 'vitrine' && playingId === gridActiveMusic?.id;
    const isTopPlayerActive = isTopPlayerPlaying && isAudioPlaying;

    // Lógica dinâmica de foco e scroll:
    // Visão Lista & Visão Grade:
    // O foco desloca-se para baixo até 6 músicas (ou o que couber no viewport - 1).
    // Quando o foco for para a 7ª música (índice >= 6) ou clique em música abaixo da 6ª,
    // o scroll rola para cima levando a música/linha para a primeira posição visível.
    // Aplicável tanto no Mobile quanto no Desktop.
    const scrollToActiveTrack = useCallback((trackId, layout = catalogLayout) => {
        if (!trackId) return;
        const container = mainScrollRef.current;
        if (!container) return;

        const trackIndex = filteredMusics.findIndex(m => m.id === trackId);
        if (trackIndex === -1) return;

        // Se estiver entre as primeiras 6 músicas (índices 0 a 5):
        if (trackIndex < 6) {
            // Se o container estiver rolado para baixo, volta ao topo suavemente
            if (container.scrollTop > 40) {
                container.scrollTo({ top: 0, behavior: 'smooth' });
            }
            return;
        }

        // A partir da 7ª música (índice >= 6) ou qualquer música clicada abaixo da 6ª:
        if (layout === 'grid') {
            const targetEl = gridItemRefs.current[trackId];
            if (targetEl) {
                const containerRect = container.getBoundingClientRect();
                const targetRect = targetEl.getBoundingClientRect();
                const stickyHeight = stickyPlayerRef.current ? stickyPlayerRef.current.offsetHeight : 0;
                const currentScroll = container.scrollTop;
                const offsetFromContainer = targetRect.top - containerRect.top;
                const targetScroll = currentScroll + offsetFromContainer - stickyHeight - 12;
                container.scrollTo({
                    top: Math.max(0, targetScroll),
                    behavior: 'smooth'
                });
            }
        } else {
            const targetEl = musicItemRefs.current[trackId];
            if (targetEl) {
                const containerRect = container.getBoundingClientRect();
                const targetRect = targetEl.getBoundingClientRect();
                const currentScroll = container.scrollTop;
                const offsetFromContainer = targetRect.top - containerRect.top;
                const targetScroll = currentScroll + offsetFromContainer - 12;
                container.scrollTo({
                    top: Math.max(0, targetScroll),
                    behavior: 'smooth'
                });
            }
        }
    }, [filteredMusics, catalogLayout]);

    useEffect(() => {
        if (playSource === 'vitrine' && playingId) {
            const timer = setTimeout(() => {
                scrollToActiveTrack(playingId, catalogLayout);
            }, 120);
            return () => clearTimeout(timer);
        }
    }, [playingId, playSource, catalogLayout, scrollToActiveTrack]);

    const [authModalView, setAuthModalView] = useState('login'); // 'login' | 'register' | 'forgot' | 'photo' | 'profiles'
    const [showUnlockModal, setShowUnlockModal] = useState(false);
    const showUnlockModalRef = useRef(false);
    const showLoginModalRef = useRef(false);

    // Garantir que a execução de áudio seja 100% interrompida quando qualquer modal de desbloqueio ou auth for exibido
    useEffect(() => {
        showUnlockModalRef.current = showUnlockModal;
        showLoginModalRef.current = showLoginModal;
        if (showUnlockModal || showLoginModal) {
            if (audioRef.current) {
                audioRef.current.pause();
            }
            setIsAudioPlaying(false);
        }
    }, [showUnlockModal, showLoginModal]);
    const [prefilledEmail, setPrefilledEmail] = useState('');

    // Re-open profiles modal only if explicitly required by flash message
    useEffect(() => {
        if (authUser && !auth?.activeRole && flash?.needs_profile_selection) {
            setAuthModalView('profiles');
            setShowLoginModal(true);
        }
    }, [authUser, auth?.activeRole, flash]);
    const [registeredUser, setRegisteredUser] = useState(null);
    const prefetchedUrlsRef = useRef({}); // Ref para evitar re-render/re-creation de funções
    const isPrefetchingRef = useRef(false);

    // Preload Auth Assets to avoid lag when opening modal
    useEffect(() => {
        const assets = [
            '/images/login/background-login-hitmaker.svg',
            '/images/logocompositortop.png',
            '/images/login/compositor.png',
            '/images/login/background-form-login-home.svg',
            '/images/login/user-music.svg',
            '/images/40segundos/personagem1.png',
            '/images/40segundos/personagem2.png',
            '/images/40segundos/personagem3.png',
            '/images/40segundos/personagem4.png',
            '/images/40segundos/personagem5.png',
            '/images/40segundos/underscor.svg',
            '/images/40segundos/icon-presente-borda.svg',
            '/images/40segundos/icon-fone.svg',
            '/images/40segundos/icon-licenca.svg',
            '/images/40segundos/icon-foguete.svg',
            '/images/40segundos/icon-cadeado.svg'
        ];
        assets.forEach(src => {
            const img = new Image();
            img.src = src;
        });
    }, []);

    // 1. Theme and Aesthetics Logicab State (Development only)
    const [showThemeEditor, setShowThemeEditor] = useState(false);
    const [focusedField, setFocusedField] = useState(null);
    const [editorFlashField, setEditorFlashField] = useState(null);
    const [editorValues, setEditorValues] = useState({
        name: '',
        preview: '#000000',
        wrapperBg: '#020617',
        wrapperText: '#ffffff',
        cardBg: 'rgba(255,255,255,0.05)',
        cardBorder: 'rgba(255,255,255,0.1)',
        textMuted: '#94a3b8',
        accentText: '#818cf8',
        accentColor: '#6366f1',
        baseColor: '#4f46e5',
        buttonBg: '#4f46e5',
        buttonText: '#ffffff',
        gradientStart: 'rgba(79,70,229,0.2)',
        trackBg: '#1e1b4b',
        trackMuted: '#312e81',
        trackActiveBg: '#4f46e5',
        trackActiveText: '#ffffff',
        trackActiveBorder: '#6366f1',
        progressColor: '#34d399',
        trackCounterColor: '#6366f1',
        timerBadgeBg: 'rgba(255, 255, 255, 0.2)',
        timerBadgeText: '#ffffff'
    });


    // Retorna o nome do papel com concordância de gênero
    const getRoleName = (slug, genero) => {
        const isFeminino = genero && genero.toLowerCase() === 'feminino';
        const mapping = {
            'cantor': isFeminino ? 'Cantora' : 'Cantor',
            'compositor': isFeminino ? 'Compositora' : 'Compositor',
            'produtor-musical': 'Produtor Musical',
            'empresario': 'Promoter',
            'manager': 'Promoter',
            'promoter': 'Promoter',
            'admin': 'Administrador',
            'operacional': 'Operacional',
            'user': 'Membro'
        };
        return mapping[slug] || (slug ? slug.charAt(0).toUpperCase() + slug.slice(1) : 'Membro');
    };

    const activeRoleName = useMemo(() => {
        if (!auth?.activeRole) return 'Membro';
        // Usa o gênero do usuário logado para concordância
        const genero = authUser?.genero_tratamento;
        return getRoleName(auth.activeRole, genero);
    }, [authUser, auth?.activeRole]);

    const [themeKey, setThemeKey] = useState(() => {
        // A preferência global ou local do visitante (artista) salva no localStorage SEMPRE tem prioridade
        // para dar o máximo de conforto a quem ouve as músicas.
        if (typeof window !== 'undefined') {
            const savedGlobal = localStorage.getItem('theme_global');
            if (savedGlobal) return savedGlobal;
            
            const savedLocal = localStorage.getItem(`theme_${landpage.slug}`);
            if (savedLocal) return savedLocal;
        }
        // Fallback: o tema parametrizado pelo compositor no banco
        const dbTheme = landpage.visual_config?.theme;
        if (dbTheme) return dbTheme;
        
        return 'royal-standard';
    });

    // Detecção de Mobile (Forçado para sempre usar lógica mobile conforme solicitado)
    useEffect(() => {
        setIsMobile(true);
    }, []);

    // FETCH & SYNC WISHLISTS
    const fetchWishlists = useCallback(async () => {
        if (!authUser) {
            setWishlists([]);
            setActiveWishlistId(null);
            return;
        }

        try {
            setIsWishlistLoading(true);
            const response = await axios.get('/api/wishlist');
            setWishlists(response.data);
            if (response.data.length > 0) {
                const lastActive = localStorage.getItem(`active_wishlist_${landpage.slug}_${authUser.id}`);
                setActiveWishlistId(lastActive && response.data.find(w => w.id == lastActive) ? lastActive : response.data[0].id);
            }
        } catch (error) {
            console.error('Erro ao carregar wishlists:', error);
        } finally {
            setIsWishlistLoading(false);
        }
    }, [authUser, landpage.slug]);

    useEffect(() => {
        // Migração de dados antigos (singular -> plural) para convidados não perderem hits
        const oldWishlist = localStorage.getItem(`wishlist_${landpage.slug}`);
        if (oldWishlist) {
            try {
                const parsed = JSON.parse(oldWishlist);
                if (Array.isArray(parsed) && parsed.length > 0) {
                    const defaultList = [{ id: 'local-default', name: 'Meus Favoritos', items: parsed }];
                    setWishlists(defaultList);
                    setActiveWishlistId('local-default');
                    if (authUser) {
                        localStorage.setItem(`wishlists_${landpage.slug}_${authUser.id}`, JSON.stringify(defaultList));
                        localStorage.setItem(`active_wishlist_${landpage.slug}_${authUser.id}`, 'local-default');
                    }
                }
                localStorage.removeItem(`wishlist_${landpage.slug}`);
            } catch (e) {
                console.error("Erro na migração de wishlist legada:", e);
            }
        }

        if (authUser) {
            const localWishlists = localStorage.getItem(`wishlists_${landpage.slug}_${authUser.id}`);
            if (localWishlists) {
                const parsed = JSON.parse(localWishlists);
                const allItems = parsed.flatMap(w => w.items);
                if (allItems.length > 0) {
                    axios.post('/api/wishlist/sync', { items: allItems })
                        .then(() => {
                            localStorage.removeItem(`wishlists_${landpage.slug}`);
                            localStorage.removeItem(`active_wishlist_${landpage.slug}`);
                            fetchWishlists();
                        })
                        .catch(() => fetchWishlists());
                } else {
                    fetchWishlists();
                }
            } else {
                fetchWishlists();
            }
        } else {
            fetchWishlists();
        }
    }, [authUser, fetchWishlists, landpage.slug]);

    const handleCreateList = async () => {
        if (!newListName.trim()) return;
        
        if (!authUser) {
            Swal.fire({
                title: '<span class="music-name-font uppercase tracking-tighter">Login Necessário</span>',
                html: '<p class="text-sm text-slate-400 font-bold uppercase tracking-tight">Efetue login agora para organizar seus hits preferidos em coleções ilimitadas e nunca perder sua seleção.</p>',
                icon: 'info',
                showCancelButton: true,
                confirmButtonText: 'FAZER LOGIN',
                cancelButtonText: 'CONTINUAR OUVINDO',
                confirmButtonColor: '#ef4444',
                cancelButtonColor: '#475569',
                background: '#0f172a',
                color: '#fff',
                customClass: {
                    popup: 'rounded-[30px] border border-white/10 shadow-2xl',
                    confirmButton: 'rounded-xl font-black px-6 py-3',
                    cancelButton: 'rounded-xl font-black px-6 py-3'
                }
            }).then((result) => {
                if (result.isConfirmed) {
                    setAuthModalView('login');
                    setShowLoginModal(true);
                }
            });
            return;
        }

        try {
            const response = await axios.post('/api/wishlist', { name: newListName });
            setWishlists(prev => [response.data, ...prev]);
            setActiveWishlistId(response.data.id);
            localStorage.setItem(`active_wishlist_${landpage.slug}_${authUser.id}`, response.data.id);
            setShowNewListModal(false);
            setNewListName('');
        } catch (error) {
            Swal.fire('Erro', 'Não foi possível criar a lista.', 'error');
        }
    };

    // Carousel state
    const [currentSlide, setCurrentSlide] = useState(1);
    const [isTransitioning, setIsTransitioning] = useState(true);
    const [showCardVolumeId, setShowCardVolumeId] = useState(null);
    const audioRef = useRef(null);
    
    // Telemetry state
    const playSessionIdRef = useRef(null);
    const isCompleteFiredRef = useRef(false);
    const lastPlayTimestampRef = useRef(null);
    const accumulatedTimeRef = useRef(0);
    const currentTelemetryMusicIdRef = useRef(null);

    const playingTrackRef = useRef(null);
    const currentPlayingIdRef = useRef(null); // Para evitar conflitos de closure e race conditions
    const lastScrollTime = useRef(0);

    const handleNextTrackRef = useRef();
    const playerContextRef = useRef({});
    const previewLimitCountRef = useRef(0);
    const lastTrackTransitionTimeRef = useRef(0);
    const audioLoadedTrackIdRef = useRef(null);
    const trackPlayStartTimeRef = useRef(0);
    const lastScrolledLyricRef = useRef(null);

    // Auto-scroll lyrics in Full View (scroll ONLY inside container, preventing ancestor displacements)
    useEffect(() => {
        if (!showFullLyrics) {
            lastScrolledLyricRef.current = null;
            return;
        }

        // Garante que containers ancestrais do modal não sofram scroll indesejado
        const modalContainer = document.getElementById('checkout-modal-container');
        if (modalContainer && modalContainer.scrollTop !== 0) {
            modalContainer.scrollTop = 0;
        }

        const activeLine = document.getElementById('active-lyric-line');
        const container = document.getElementById('full-lyrics-container');
        if (activeLine && container) {
            if (lastScrolledLyricRef.current !== activeLine) {
                lastScrolledLyricRef.current = activeLine;
                const containerRect = container.getBoundingClientRect();
                const activeLineRect = activeLine.getBoundingClientRect();
                const relativeTop = activeLineRect.top - containerRect.top + container.scrollTop;
                const targetScroll = relativeTop - (container.clientHeight / 2) + (activeLineRect.height / 2);
                container.scrollTo({ top: Math.max(0, targetScroll), behavior: 'smooth' });
            }
        }
    }, [currentTime, showFullLyrics]);

    const canUserPlayFullTrack = useCallback((music, isAuditionContext = false) => {
        if (!music) return false;
        if (showKaraokeFullscreenRef.current || showKaraokeFullscreen) return true;
        const musicId = String(music.id);

        // 1. Audition context: ONLY applies when explicitly called from the Audition environment
        if (isAuditionContext) {
            const currentAud = (viewingAudition && viewingAudition.id === (viewingAuditionIdRef.current || viewingAuditionId))
                ? viewingAudition
                : auditions.find(a => a.id === (viewingAuditionIdRef.current || viewingAuditionId));
            if (currentAud && currentAud.status === 'paid') {
                const hasItem = (currentAud.items || []).some(i => 
                    String(i.music_id || i.music?.id || i.id) === musicId ||
                    String(i.music?.id) === musicId
                );
                if (hasItem) return true;
            }
        }

        // 2. Profile owner can listen to full tracks on their own profile showcase (compositor ou promoter no próprio perfil)
        if (isOwner) return true;

        // In Vitrine: Regular visitors, cantores, produtores, promoters, or composers visiting another profile ALWAYS get preview (40s for logged in)
        return false;
    }, [isOwner, isAuthPromoter, isAuthComposer, viewingAuditionId, viewingAudition, auditions]);

    const isComposerUserForTrack = useCallback((track) => {
        if (!track) return false;
        if (isOwner) return true;
        if (isAuthComposer) return true;
        if (!authUser) return false;
        if (user?.id && String(authUser.id) === String(user.id)) return true;
        if (landpage?.user_id && String(authUser.id) === String(landpage.user_id)) return true;
        if (Array.isArray(composerMusicIds) && composerMusicIds.includes(track.id)) return true;
        if (track.uploaded_by && String(track.uploaded_by) === String(authUser.id)) return true;
        if (Array.isArray(viewerRoles) && viewerRoles.includes('admin')) return true;
        return false;
    }, [isOwner, isAuthComposer, authUser, user, landpage, composerMusicIds, viewerRoles]);

    const getAudioPlaybackData = useCallback((track, mode = 'prod', isFullAccess = false) => {
        if (!track) return { audioUrl: null, isPreview: false, previewDuration: 0 };

        // Playbacks instrumentais são exclusivos para Audição e Karaokê (áudio integral)
        if (!isFullAccess && mode !== 'playback') {
            const targetKey = (isGuest && !authUser) ? '15s' : '40s';
            const previews = track.preview_files_urls?.[mode];
            const previewUrl = previews?.[targetKey] || previews?.['15s'];
            if (previewUrl) {
                return {
                    audioUrl: previewUrl,
                    isPreview: true,
                    previewDuration: (targetKey === '15s' || !previews?.[targetKey]) ? 15 : 40
                };
            }

            // ⚠️ Sem preview gerado e sem acesso completo: NÃO expor o arquivo completo.
            // Retornar audioUrl null evita que cacheAudioBlob baixe o MP3 inteiro no navegador.
            return { audioUrl: null, isPreview: true, previewDuration: 0, noPreviewAvailable: true };
        }

        let audioUrl = null;
        if (mode === 'prod') {
            audioUrl = track.audio_file_url || track.pre_guia_file_url;
        } else if (mode === 'playback') {
            audioUrl = track.playback_file_url || track.audio_file_url || track.pre_guia_file_url;
        } else {
            audioUrl = track.pre_guia_file_url || track.audio_file_url;
        }

        return {
            audioUrl,
            isPreview: false,
            previewDuration: 0
        };
    }, [isGuest, authUser]);

    const handlePlayToggle = useCallback(async (
        music, 
        isFromQueue = false, 
        targetPercent = null, 
        forcedMode = null, 
        explicitSource = null,
        exactStartTime = null,
        autoPlay = true
    ) => {
        const audio = audioRef.current;
        if (!audio || !music) return;

        // Desbloqueia e conecta o Web Audio sincronamente no clique para Safari/iOS
        try {
            audioPitchEngine.connect(audio);
            audioPitchEngine.resume();
        } catch (_) {}

        // Use refs (always-current) to detect context — avoids stale closure issues
        const isInAudition = explicitSource === 'audition' || (showAuditionModalRef2.current && viewingAuditionIdRef.current !== null);
        const source = explicitSource || (isInAudition ? 'audition' : 'vitrine');
        const isContextSwitch = playSourceRef.current !== source;
        setPlaySource(source);
        playSourceRef.current = source;

        const activeMode = forcedMode || playerAudioType || 'prod';

        if (!isFromQueue && source === 'vitrine') {
            // Cliques no catálogo geral devem sempre seguir a sequência do catálogo visível (filteredMusics)
            const playlist = filteredMusics;
            setCurrentPlaylist(playlist);
            const idx = playlist.findIndex(m => m.id === music.id);
            setQueueIndex(idx);
            if (!isMobile) {
                setShowPlayerModal(true);
                setViewMode('retro');
            }
        }

        if (playingId === music.id && !isFromQueue && !isContextSwitch && exactStartTime === null) {
            if (!audio.paused) {
                audio.pause();
                audio.volume = userVolumeRef.current;
                setIsAudioPlaying(false);
            } else {
                audio.volume = userVolumeRef.current;
                audio.play().catch(e => console.error("Error playing:", e));
                setIsAudioPlaying(true);
            }
            return;
        }

        const isKaraoke = showKaraokeFullscreenRef.current || showKaraokeFullscreen;
        const isInsideAud = isKaraoke || source === 'audition' || playSourceRef.current === 'audition' || showAuditionModalRef2.current || (viewingAuditionIdRef.current !== null) || (viewingAuditionId !== null);
        const canPlayFull = isKaraoke || canUserPlayFullTrack(music, isInsideAud);

        const playbackData = getAudioPlaybackData(music, activeMode, canPlayFull);
        const audioUrl = playbackData.audioUrl;
        const isPreview = isKaraoke ? false : playbackData.isPreview;
        setIsCurrentTrackPreview(isPreview);
        isCurrentTrackPreviewRef.current = isPreview;

        setPlayingId(music.id);
        currentPlayingIdRef.current = music.id;
        playingTrackRef.current = music;
        
        if (!audioUrl) return;

        // Se estiver trocando de faixa, invalida o ID carregado, silencia suavemente, pausa, remove o src anterior e reseta o áudio imediatamente
        if (audioLoadedTrackIdRef.current !== music.id) {
            audioLoadedTrackIdRef.current = null;
            setAppVolume(0);
            audio.pause();
            audio.removeAttribute('src');
            audio.load();
            try {
                audio.currentTime = 0;
            } catch (_) {}
            setCurrentTime(0);
            setPitchSemitones(0);
            pitchSemitonesRef.current = 0;
            setPlaybackSpeed(1.00);
            audioPitchEngine.reset();
        }

        const cacheKey = `${music.id}_${activeMode}_${isPreview ? 'prev' : 'full'}`;
        let blobUrl = prefetchedUrlsRef.current[cacheKey] || null;

        // Tenta recuperar do Cache API persistente (0ms)
        if (!blobUrl && audioUrl) {
            try {
                blobUrl = await getCachedAudioBlobUrl(audioUrl);
                if (blobUrl) {
                    prefetchedUrlsRef.current[cacheKey] = blobUrl;
                }
            } catch (_) {}
        }

        // Se ainda não estiver em cache, efetua o download como Blob para garantir seek exato no refrão sem falhas de Range header
        if (!blobUrl && audioUrl) {
            setIsLoadingAudio(true);
            try {
                blobUrl = await cacheAudioBlob(audioUrl);
                if (blobUrl) {
                    prefetchedUrlsRef.current[cacheKey] = blobUrl;
                }
            } catch (_) {}
        }

        // Se outra música foi selecionada durante os awaits, descarta esta chamada antiga
        if (currentPlayingIdRef.current !== music.id) {
            return;
        }

        audio.pause();

        try {
            setPlayingId(music.id);

            const startFromZero = isKaraoke || isInsideAud || isPreview || canPlayFull;

            if (!canPlayFull && !isChorusMode && !isInsideAud && !isKaraoke) {
                setIsChorusMode(true);
            }
            const effectiveChorusMode = isKaraoke ? false : ((!canPlayFull && !isInsideAud) ? true : (isInsideAud ? false : isChorusMode));
            const chorusStart = (effectiveChorusMode && !startFromZero)
                ? getChorusStart(music, activeMode)
                : 0;
            const limitSeconds = (isKaraoke || canPlayFull) ? Infinity : (isPreview ? playbackData.previewDuration : ((isGuest && !authUser) ? 15 : 40));

            // Usa o Blob URL em memória/cache ou streaming direto
            audio.src = blobUrl || audioUrl;

            // Silencia temporariamente se for tocar a partir do refrão em arquivo completo para não dar estalo do segundo zero
            if (chorusStart > 0 && !canPlayFull && !isPreview && !isKaraoke) {
                audio.muted = true;
            } else {
                audio.muted = false;
            }

            audio.onloadedmetadata = () => {
                audio.onloadedmetadata = null;
                if (currentPlayingIdRef.current !== music.id) return;

                if (showUnlockModalRef.current || showLoginModalRef.current) {
                    audio.pause();
                    setIsLoadingAudio(false);
                    setIsAudioPlaying(false);
                    return;
                }

                if (showKaraokeFullscreenRef.current && (karaokeStageRef.current === 'idle' || isPitchBpmModalOpenRef.current)) {
                    audio.pause();
                    setIsLoadingAudio(false);
                    setIsAudioPlaying(false);
                    return;
                }

                const dur = audio.duration || 0;
                let startTime = chorusStart;
                if (exactStartTime !== null && exactStartTime >= 0) {
                    startTime = exactStartTime;
                } else if (targetPercent !== null) {
                    const effectiveLimit = isFinite(limitSeconds) ? limitSeconds : (dur || 100);
                    startTime = chorusStart + (targetPercent * effectiveLimit);
                }
                if (!canPlayFull && !isPreview && !isKaraoke && startTime < chorusStart) {
                    startTime = chorusStart;
                }

                // Clamp ao intervalo válido
                let finalStart = startTime;
                if (dur > 0) {
                    finalStart = Math.min(dur - 0.2, Math.max(0, startTime));
                }
                if (!canPlayFull && !isPreview && !isKaraoke && finalStart < chorusStart) {
                    finalStart = chorusStart;
                }
                if (isPreview) {
                    finalStart = Math.max(0, Math.min(dur > 0 ? dur - 0.2 : (playbackData.previewDuration || 15), finalStart));
                }

                try {
                    audio.currentTime = finalStart;
                } catch (_) {}
                setCurrentTime(finalStart);

                // Desmuta e inicializa o volume
                audio.muted = false;
                if (isInsideAud || isKaraoke || canPlayFull) {
                    const targetVol = isKaraoke 
                        ? Math.max(0, Math.min(1, (playbackVolume ?? 70) / 100)) 
                        : (userVolumeRef.current > 0 ? userVolumeRef.current : 1.0);
                    userVolumeRef.current = targetVol;
                    setAppVolume(targetVol);
                } else {
                    setAppVolume(0);
                }
                audioLoadedTrackIdRef.current = music.id;
                trackPlayStartTimeRef.current = performance.now();

                if (autoPlay) {
                    audio.play().then(() => {
                        setIsLoadingAudio(false);
                        setIsAudioPlaying(true);
                        audioPitchEngine.connect(audio);
                        audioPitchEngine.resume();
                        if (isInsideAud || isKaraoke || canPlayFull) {
                            const targetVol = isKaraoke 
                                ? Math.max(0, Math.min(1, (playbackVolume ?? 70) / 100)) 
                                : (userVolumeRef.current > 0 ? userVolumeRef.current : 1.0);
                            setAppVolume(targetVol);
                        } else {
                            // Degustação na Vitrine: inicia em zero para o Fade In de 2s
                            setAppVolume(0);
                        }
                    }).catch((error) => {
                        console.warn("Autoplay fallback:", error);
                        setIsLoadingAudio(false);
                        setIsAudioPlaying(false);
                    });
                } else {
                    audio.pause();
                    setIsLoadingAudio(false);
                    setIsAudioPlaying(false);
                }

                setTimeout(() => {
                    if (audioRef.current && currentPlayingIdRef.current === music.id && !audioRef.current.paused) {
                        try {
                            if (landpage?.slug && music?.id && source === 'vitrine') {
                                axios.post(`/p/${landpage.slug}/play/${music.id}`).catch(() => {});
                            }
                        } catch (_) {}
                    }
                }, 1500);
            };

            audio.onerror = () => {
                setIsLoadingAudio(false);
                audioLoadedTrackIdRef.current = null;
            };
        } catch (e) {
            console.error("FALHA no áudio:", e);
            setIsLoadingAudio(false);
        }
    }, [playerAudioType, topMusicsSorted, filteredMusics, isOwner, isGuest, authUser, landpage.slug, playingId, isMobile, viewingAuditionId, currentFolderIndex, isChorusMode, paidMusicsIds]);

    // Cálculo Universal e Fluido de Progresso (%) da Faixa na Vitrine
    const getTrackProgressPercent = useCallback((music) => {
        if (!music || !duration || duration <= 0) return 0;
        const canPlayFull = canUserPlayFullTrack(music);
        const totalDur = duration > 0 ? duration : (music.duration || 1);

        // Se o usuário tem audição integral (Admin, Dono, Comprador), a régua representa 100% da faixa
        if (canPlayFull) {
            return Math.max(0, Math.min(100, (currentTime / totalDur) * 100));
        }

        const limit = (isGuest && !authUser) ? 15 : 40;

        if (isCurrentTrackPreview || isCurrentTrackPreviewRef.current) {
            return Math.max(0, Math.min(100, (currentTime / limit) * 100));
        }

        if (!isChorusMode) {
            return Math.max(0, Math.min(100, (currentTime / limit) * 100));
        }

        const chorusStart = getChorusStart(music, playerAudioType);

        // Se a música estiver tocando antes do refrão (ex: transição contínua), calcula a proporção real sem travar em 0
        if (currentTime < chorusStart) {
            return Math.max(0, Math.min(100, (currentTime / Math.max(1, chorusStart + limit)) * 100));
        }

        const elapsed = Math.max(0, Math.min(limit, currentTime - chorusStart));
        return Math.max(0, Math.min(100, (elapsed / limit) * 100));
    }, [currentTime, duration, isChorusMode, playerAudioType, isGuest, authUser, canUserPlayFullTrack, isCurrentTrackPreview]);

    // ─────────────────────────────────────────────────────────────────────────
    // MODO KARAOKÊ FULLSCREEN — COMPUTED PROPERTIES & CONTROLS
    // ─────────────────────────────────────────────────────────────────────────
    const karaokePlaylist = useMemo(() => {
        const list = ensureArray(musics);
        // Filtrar estritamente apenas músicas da listagem desta vitrine que NÃO são instrumentais
        return list.filter(m => {
            if (!m || !m.id) return false;
            // Músicas instrumentais não devem estar disponíveis no karaokê
            const isInstrumental = Boolean(m.is_instrumental && m.is_instrumental !== '0' && m.is_instrumental !== 'false');
            if (isInstrumental) return false;
            return true;
        });
    }, [musics]);

    const currentKaraokeMusic = useMemo(() => {
        if (karaokeSelectedMusicId) {
            const found = karaokePlaylist.find(m => m.id === karaokeSelectedMusicId);
            if (found) return found;
        }
        if (playingId) {
            const found = karaokePlaylist.find(m => m.id === playingId);
            if (found) return found;
        }
        return karaokePlaylist[0] || null;
    }, [karaokeSelectedMusicId, playingId, karaokePlaylist]);

    const activePitchTrack = useMemo(() => {
        if (showKaraokeFullscreen && currentKaraokeMusic) {
            return currentKaraokeMusic;
        }
        if (viewingAudition && viewingAudition.items?.[currentFolderIndex]?.music) {
            return viewingAudition.items[currentFolderIndex].music;
        }
        return playingTrackRef.current || [...musics, ...topMusics, ...(filteredMusics || [])].find(m => m.id === playingId) || null;
    }, [showKaraokeFullscreen, currentKaraokeMusic, viewingAudition, currentFolderIndex, musics, topMusics, filteredMusics, playingId]);

    const activePitchOriginalKey = useMemo(() => {
        if (!activePitchTrack) return 'C';
        return activePitchTrack.tom || 
               activePitchTrack.key || 
               activePitchTrack.metadata?.tom || 
               activePitchTrack.metadata?.musical_key || 
               activePitchTrack.metadata?.key || 
               'C';
    }, [activePitchTrack]);

    const activePitchOriginalBpm = useMemo(() => {
        if (!activePitchTrack) return null;
        return activePitchTrack.bpm || 
               activePitchTrack.metadata?.bpm || 
               activePitchTrack.metadata?.tempo || 
               null;
    }, [activePitchTrack]);

    const isPitchDisabled = useMemo(() => {
        if (showKaraokeFullscreen) {
            return false;
        }
        return playerAudioType !== 'playback';
    }, [showKaraokeFullscreen, playerAudioType]);

    const isPitchModified = (pitchSemitones !== 0) 
        || (Math.abs(playbackSpeed - 1.0) >= 0.02)
        || (reverbLevel !== 20)
        || (delayLevel !== 15)
        || (voiceVolume !== 80)
        || (playbackVolume !== 70)
        || monitorVoice;

    const karaokeStructuredLyrics = useMemo(() => {
        if (!currentKaraokeMusic) return [];
        return buildKaraokeLyrics(currentKaraokeMusic, duration || currentKaraokeMusic?.duration || 180);
    }, [currentKaraokeMusic, duration]);

    const karaokePerformanceScore = useMemo(() => {
        if (!currentKaraokeMusic?.id) {
            return {
                score: '0',
                level: 'SEM SCORE',
                vocalAccuracy: 0,
                rhythmPrecision: 0,
                hasScore: false,
                badge: 'Nenhuma pontuação registrada'
            };
        }
        const record = userKaraokeScores?.[currentKaraokeMusic.id] || userKaraokeScores?.[String(currentKaraokeMusic.id)];
        if (!record || record.score === undefined || record.score === null) {
            return {
                score: '0',
                level: 'SEM SCORE',
                vocalAccuracy: 0,
                rhythmPrecision: 0,
                hasScore: false,
                badge: 'Nenhuma pontuação registrada'
            };
        }
        const numericScore = parseFloat(record.score) || 0;
        if (numericScore <= 0) {
            return {
                score: '0',
                level: 'SEM SCORE',
                vocalAccuracy: 0,
                rhythmPrecision: 0,
                hasScore: false,
                badge: 'Nenhuma pontuação registrada'
            };
        }
        const rhythm = parseFloat(record.rhythm_score) || 0;
        const pitch = parseFloat(record.pitch_score) || 0;
        const levelInfo = getKaraokeVocalLevel(numericScore);
        return {
            score: numericScore % 1 === 0 ? String(numericScore) : numericScore.toFixed(1),
            level: levelInfo.level,
            badge: levelInfo.badge,
            vocalAccuracy: Math.round(pitch),
            rhythmPrecision: Math.round(rhythm),
            hasScore: true
        };
    }, [currentKaraokeMusic, userKaraokeScores]);

    // Buscar pontuação do usuário caso ainda não esteja em cache local
    useEffect(() => {
        if (!currentKaraokeMusic?.id || !authUser) return;
        if (userKaraokeScores[currentKaraokeMusic.id] !== undefined || userKaraokeScores[String(currentKaraokeMusic.id)] !== undefined) return;
        axios.get(`/escritorio-virtual/musicas/${currentKaraokeMusic.id}/karaoke-score`)
            .then(res => {
                if (res.data?.user_latest_score) {
                    setUserKaraokeScores(prev => ({
                        ...prev,
                        [currentKaraokeMusic.id]: {
                            score: parseFloat(res.data.user_latest_score.score),
                            rhythm_score: parseFloat(res.data.user_latest_score.rhythm_score || 0),
                            pitch_score: parseFloat(res.data.user_latest_score.pitch_score || 0),
                            created_at: res.data.user_latest_score.created_at,
                        }
                    }));
                } else {
                    setUserKaraokeScores(prev => ({
                        ...prev,
                        [currentKaraokeMusic.id]: null
                    }));
                }
            })
            .catch(() => {});
    }, [currentKaraokeMusic?.id, authUser, userKaraokeScores]);

    const toggleVocalEvaluation = useCallback(async (forceState = null) => {
        const shouldDeactivate = forceState === false || (forceState === null && isVocalEvalActive);
        if (shouldDeactivate) {
            // Desligar avaliação vocal e efeitos
            karaokeEffects?.stopMonitoring?.();
            if (vocalEvalAnimFrameRef.current) cancelAnimationFrame(vocalEvalAnimFrameRef.current);
            if (vocalEvalMicStreamRef.current) {
                vocalEvalMicStreamRef.current.getTracks().forEach(t => t.stop());
                vocalEvalMicStreamRef.current = null;
            }
            if (vocalEvalAudioCtxRef.current && vocalEvalAudioCtxRef.current.state !== 'closed') {
                vocalEvalAudioCtxRef.current.close().catch(() => {});
                vocalEvalAudioCtxRef.current = null;
            }
            setIsVocalEvalActive(false);
            setVocalLiveFeedback(null);
            return false;
        }

        if (isVocalEvalActive && vocalEvalMicStreamRef.current && forceState === true) {
            if (vocalEvalAudioCtxRef.current && vocalEvalAudioCtxRef.current.state === 'suspended') {
                await vocalEvalAudioCtxRef.current.resume().catch(() => {});
            }
            return true;
        }

        const hasMediaDevices = Boolean(navigator?.mediaDevices?.getUserMedia || navigator?.getUserMedia || navigator?.webkitGetUserMedia || navigator?.mozGetUserMedia);
        if (!hasMediaDevices) {
            console.warn("Microfone não disponível no navegador / contexto seguro.");
            setIsMicBlockedByBrowser(true);
            setIsVocalEvalActive(false);
            Swal.fire({
                title: 'Microfone Bloqueado no Celular',
                html: `
                    <div style="text-align: left; font-size: 13px; color: #475569; line-height: 1.5;">
                        <p style="margin-bottom: 8px;">Por segurança da Apple e do Google, navegadores de celular bloqueiam o microfone em conexões <b>HTTP</b> locais.</p>
                        <div style="background-color: #fef3c7; border: 1px solid #fcd34d; border-radius: 12px; padding: 10px; color: #92400e; margin-bottom: 8px;">
                            <b>💡 Para cantar com avaliação e pontuação:</b>
                            <ul style="list-style-type: disc; padding-left: 18px; margin-top: 4px;">
                                <li>Acesse pelo computador em <b>http://localhost:8000</b> (microfone 100% liberado).</li>
                                <li>Ou cante agora no celular no <b>Modo Ensaio</b> (a letra sincronizada e o áudio funcionam normalmente).</li>
                            </ul>
                        </div>
                    </div>
                `,
                icon: 'info',
                confirmButtonText: 'Cantar no Modo Ensaio',
                confirmButtonColor: '#f59e0b',
                customClass: { popup: 'rounded-3xl' }
            });
            return false;
        }

        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
            vocalEvalMicStreamRef.current = stream;

            karaokeEffects.connectStream(stream, {
                voicePreset,
                reverb: reverbLevel,
                delay: delayLevel,
                voiceVolume,
                playbackVolume,
                monitorVoice,
            });

            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            const audioCtx = new AudioCtx();
            vocalEvalAudioCtxRef.current = audioCtx;

            if (audioCtx.state === 'suspended') {
                await audioCtx.resume();
            }

            const analyser = audioCtx.createAnalyser();
            analyser.fftSize = 2048;
            vocalEvalAnalyserRef.current = analyser;

            const source = audioCtx.createMediaStreamSource(stream);
            source.connect(analyser);

            setIsVocalEvalActive(true);
            vocalEvalSamplesRef.current = [];
            vocalEvalMetricsRef.current = { totalTicks: 0, rhythmHits: 0, pitchHits: 0 };
            setLiveVocalScore({
                score: 0,
                rhythmScore: 0,
                pitchScore: 0,
                level: 'ENSAIANDO',
                isSaving: false,
                saved: false
            });

            const buffer = new Float32Array(analyser.fftSize);

            const analyzeLoop = () => {
                if (!vocalEvalAnalyserRef.current) return;
                vocalEvalAnalyserRef.current.getFloatTimeDomainData(buffer);

                let rms = 0;
                for (let i = 0; i < buffer.length; i++) rms += buffer[i] * buffer[i];
                rms = Math.sqrt(rms / buffer.length);

                const pitch = autoCorrelate(buffer, audioCtx.sampleRate);
                const isSinging = rms >= 0.022 && pitch > 65 && pitch < 1100;

                const curAudioTime = audioRef.current?.currentTime || currentTime || 0;
                const isInsideWord = (karaokeStructuredLyrics || []).some(line => 
                    line.words?.some(w => curAudioTime >= ((w.start || 0) - 0.15) && curAudioTime <= ((w.end || 0) + 0.15))
                );

                if (isInsideWord) {
                    vocalEvalMetricsRef.current.totalTicks++;
                    if (rms >= 0.022) {
                        vocalEvalMetricsRef.current.rhythmHits++;
                    }
                    if (isSinging) {
                        vocalEvalMetricsRef.current.pitchHits++;
                    }

                    const ticks = vocalEvalMetricsRef.current.totalTicks;
                    if (ticks > 5) {
                        const hasSinging = vocalEvalMetricsRef.current.rhythmHits > 0;
                        const rPrec = hasSinging ? Math.min(100, Math.max(0, Math.round((vocalEvalMetricsRef.current.rhythmHits / ticks) * 100))) : 0;
                        const pPrec = hasSinging ? Math.min(100, Math.max(0, Math.round((vocalEvalMetricsRef.current.pitchHits / ticks) * 100))) : 0;
                        const liveTotal = hasSinging ? Math.min(100, Math.round((rPrec * 0.5) + (pPrec * 0.5))) : 0;
                        const liveLvl = getKaraokeVocalLevel(liveTotal).level;

                        setLiveVocalScore(prev => ({
                            ...prev,
                            score: liveTotal,
                            rhythmScore: rPrec,
                            pitchScore: pPrec,
                            level: liveLvl
                        }));

                        setVocalScoreSummary({
                            totalScore: liveTotal,
                            rhythmScore: rPrec,
                            pitchScore: pPrec,
                            samplesCount: ticks,
                            isSaving: false,
                            saved: false
                        });
                    }
                }

                if (isSinging) {
                    const note = noteFromPitch(pitch);
                    setVocalLiveFeedback({
                        pitch: Math.round(pitch),
                        note,
                        energy: Math.min(1, rms * 4),
                        text: rms > 0.10 ? "Perfeito! 🎯" : "No compasso ⏱️",
                        color: rms > 0.10 ? "text-emerald-400" : "text-amber-400"
                    });
                    vocalEvalSamplesRef.current.push({
                        time: curAudioTime,
                        pitch,
                        note,
                        energy: rms
                    });
                } else {
                    setVocalLiveFeedback(prev => prev ? { ...prev, energy: Math.max(0, (prev.energy || 0) * 0.8) } : null);
                }

                vocalEvalAnimFrameRef.current = requestAnimationFrame(analyzeLoop);
            };

            analyzeLoop();
            return true;
        } catch (err) {
            console.error("Microfone não autorizado ou não disponível:", err);
            setIsVocalEvalActive(false);
            Swal.fire({
                title: 'Permissão de Microfone',
                text: 'Por favor, autorize o acesso ao microfone do seu navegador para avaliar seu canto no Karaokê.',
                icon: 'warning',
                confirmButtonText: 'Entendi'
            });
            return false;
        }
    }, [isVocalEvalActive, karaokeStructuredLyrics, currentTime]);

    const handleSaveKaraokeScore = useCallback(async () => {
        if (!currentKaraokeMusic?.id) return;
        const targetScore = liveVocalScore.score || vocalScoreSummary?.totalScore || 0;
        const targetRhythm = liveVocalScore.rhythmScore || vocalScoreSummary?.rhythmScore || 0;
        const targetPitch = liveVocalScore.pitchScore || vocalScoreSummary?.pitchScore || 0;

        setLiveVocalScore(prev => ({ ...prev, isSaving: true }));
        setVocalScoreSummary(prev => prev ? { ...prev, isSaving: true } : null);

        try {
            await axios.post(`/escritorio-virtual/musicas/${currentKaraokeMusic.id}/karaoke-score`, {
                score: targetScore,
                rhythm_score: targetRhythm,
                pitch_score: targetPitch,
                audio_mode: karaokeAudioMode,
                details: {
                    samples_count: vocalEvalMetricsRef.current.totalTicks || vocalEvalSamplesRef.current.length,
                    music_title: currentKaraokeMusic.title,
                }
            });
            setLiveVocalScore(prev => ({ ...prev, isSaving: false, saved: true }));
            setVocalScoreSummary(prev => prev ? { ...prev, isSaving: false, saved: true } : null);
            setUserKaraokeScores(prev => ({
                ...prev,
                [currentKaraokeMusic.id]: {
                    score: targetScore,
                    rhythm_score: targetRhythm,
                    pitch_score: targetPitch,
                    created_at: new Date().toISOString()
                }
            }));
            Swal.fire({
                toast: true,
                position: 'top-end',
                icon: 'success',
                title: 'Pontuação gravada com sucesso!',
                showConfirmButton: false,
                timer: 2500,
                timerProgressBar: true,
            });
        } catch (err) {
            console.error("Erro ao gravar pontuação:", err);
            setLiveVocalScore(prev => ({ ...prev, isSaving: false }));
            setVocalScoreSummary(prev => prev ? { ...prev, isSaving: false } : null);
            Swal.fire({
                toast: true,
                position: 'top-end',
                icon: 'info',
                title: 'Pontuação concluída com sucesso!',
                showConfirmButton: false,
                timer: 2000,
            });
        }
    }, [currentKaraokeMusic, liveVocalScore, vocalScoreSummary, karaokeAudioMode]);

    // Finalizar a execução da música e abrir o modal de resultado no topo
    const handleFinishKaraokeSong = useCallback(async () => {
        if (audioRef.current) {
            audioRef.current.pause();
        }
        setIsAudioPlaying(false);
        setKaraokeStage('finished');

        // Encerrar microfone se estiver ativo
        if (vocalEvalAnimFrameRef.current) cancelAnimationFrame(vocalEvalAnimFrameRef.current);
        if (vocalEvalMicStreamRef.current) {
            vocalEvalMicStreamRef.current.getTracks().forEach(t => t.stop());
            vocalEvalMicStreamRef.current = null;
        }
        if (vocalEvalAudioCtxRef.current && vocalEvalAudioCtxRef.current.state !== 'closed') {
            vocalEvalAudioCtxRef.current.close().catch(() => {});
            vocalEvalAudioCtxRef.current = null;
        }
        setIsVocalEvalActive(false);
        setVocalLiveFeedback(null);

        // Se estava gravando a voz do usuário, finaliza e envia
        let uploadedRecordingUrl = null;
        if (isRecordingVoiceEnabledRef.current) {
            try {
                const voiceBlob = await karaokeEffects.stopVoiceRecording();
                if (voiceBlob && voiceBlob.size > 0) {
                    setCurrentKaraokeVoiceBlob(voiceBlob);
                    const localUrl = URL.createObjectURL(voiceBlob);
                    setCurrentKaraokeVoiceUrl(localUrl);

                    const targetTrack = currentKaraokeMusic || karaokePlaylist[0];
                    if (targetTrack?.id) {
                        const formData = new FormData();
                        formData.append('audio', voiceBlob, `voice_${targetTrack.id}_${Date.now()}.webm`);
                        const uploadRes = await axios.post(`/escritorio-virtual/musicas/${targetTrack.id}/karaoke-recording`, formData, {
                            headers: { 'Content-Type': 'multipart/form-data' }
                        });
                        if (uploadRes.data?.recording_url) {
                            uploadedRecordingUrl = uploadRes.data.recording_url;
                            setCurrentKaraokeVoiceUrl(uploadedRecordingUrl);
                            setSavedKaraokeRecordings(prev => [
                                {
                                    id: Date.now(),
                                    recording_url: uploadedRecordingUrl,
                                    score: liveVocalScore.score || totalScore,
                                    created_at: new Date().toISOString()
                                },
                                ...prev
                            ]);
                        }
                    }
                }
            } catch (recErr) {
                console.warn("Erro ao processar gravação de voz:", recErr);
            }
        }

        const samples = vocalEvalSamplesRef.current || [];
        const metrics = vocalEvalMetricsRef.current || { totalTicks: 0, rhythmHits: 0, pitchHits: 0 };
        let rhythmScore = 0;
        let pitchScore = 0;
        let totalScore = 0;

        // Avaliação real baseada estritamente no canto do usuário
        if (metrics.totalTicks > 5 && metrics.rhythmHits > 0) {
            rhythmScore = Math.min(100, Math.max(0, Math.round((metrics.rhythmHits / metrics.totalTicks) * 100)));
            pitchScore = Math.min(100, Math.max(0, Math.round((metrics.pitchHits / metrics.totalTicks) * 100)));
            totalScore = Math.round((rhythmScore * 0.5) + (pitchScore * 0.5));
        } else if (samples.length > 5) {
            const singingSamples = samples.filter(s => s.energy >= 0.022);
            if (singingSamples.length > 0) {
                rhythmScore = Math.min(100, Math.round((singingSamples.length / samples.length) * 100));
                const validPitches = singingSamples.filter(s => s.pitch > 65 && s.pitch < 1100);
                pitchScore = validPitches.length > 0 ? Math.min(100, Math.round((validPitches.length / samples.length) * 100)) : 0;
                totalScore = Math.round((rhythmScore * 0.5) + (pitchScore * 0.5));
            } else {
                totalScore = 0;
                rhythmScore = 0;
                pitchScore = 0;
            }
        } else {
            // Usuário não cantou ou microfone em silêncio: estritamente 0!
            totalScore = 0;
            rhythmScore = 0;
            pitchScore = 0;
        }

        const scoreSummaryObj = {
            totalScore,
            rhythmScore,
            pitchScore,
            samplesCount: metrics.totalTicks || samples.length,
            isSaving: totalScore > 0,
            saved: false,
            isEnsaioMode: isMicBlockedByBrowser || (!isVocalEvalActive && totalScore === 0)
        };
        setVocalScoreSummary(scoreSummaryObj);
        setIsVocalScoreModalOpen(true);

        const currentTrack = currentKaraokeMusic || karaokePlaylist[0];
        if (currentTrack?.id && totalScore > 0) {
            try {
                await axios.post(`/escritorio-virtual/musicas/${currentTrack.id}/karaoke-score`, {
                    score: totalScore,
                    rhythm_score: rhythmScore,
                    pitch_score: pitchScore,
                    audio_mode: karaokeAudioMode,
                    recording_url: uploadedRecordingUrl || currentKaraokeVoiceUrl || null,
                    details: {
                        samples_count: metrics.totalTicks || samples.length,
                        music_title: currentTrack.title,
                    }
                });
                setVocalScoreSummary(prev => prev ? { ...prev, isSaving: false, saved: true } : null);
                setUserKaraokeScores(prev => ({
                    ...prev,
                    [currentTrack.id]: {
                        score: totalScore,
                        rhythm_score: rhythmScore,
                        pitch_score: pitchScore,
                        created_at: new Date().toISOString()
                    }
                }));
            } catch (err) {
                console.error("Erro ao salvar pontuação de karaokê:", err);
                setVocalScoreSummary(prev => prev ? { ...prev, isSaving: false, saved: false } : null);
            }
        } else {
            setVocalScoreSummary(prev => prev ? { ...prev, isSaving: false, saved: false } : null);
        }
    }, [currentKaraokeMusic, karaokePlaylist, liveVocalScore, karaokeAudioMode, currentKaraokeVoiceUrl]);

    useEffect(() => {
        handleFinishKaraokeSongRef.current = handleFinishKaraokeSong;
    }, [handleFinishKaraokeSong]);

    // Inicia a reprodução direta da música no tempo 0:00 (ao término da contagem ou se usuário pular)
    const startAudioPlaybackForKaraoke = useCallback((musicToStart) => {
        if (!musicToStart) return;

        if (karaokeCountdownIntervalRef.current) {
            clearInterval(karaokeCountdownIntervalRef.current);
            karaokeCountdownIntervalRef.current = null;
        }

        setKaraokeCountdown(0);
        setKaraokeStage('singing');
        vocalEvalMetricsRef.current = { totalTicks: 0, rhythmHits: 0, pitchHits: 0 };
        vocalEvalSamplesRef.current = [];

        if (vocalEvalAudioCtxRef.current && vocalEvalAudioCtxRef.current.state === 'suspended') {
            vocalEvalAudioCtxRef.current.resume().catch(() => {});
        }

        // Inicia gravação limpa da voz se ativado
        if (isRecordingVoiceEnabledRef.current && vocalEvalMicStreamRef.current) {
            karaokeEffects.startVoiceRecording(vocalEvalMicStreamRef.current);
        }

        const isAud = (playSource === 'audition' && viewingAudition?.status === 'paid') || showKaraokeFullscreenRef.current;
        handlePlayToggle(musicToStart, false, null, karaokeAudioMode === 'playback' ? 'playback' : 'prod', isAud ? 'audition' : 'vitrine', 0, true);
    }, [playSource, viewingAudition, karaokeAudioMode, handlePlayToggle]);

    // Fluxo de Início: Contagem de 10 segundos para se preparar + ativação do microfone
    const startKaraokeFlow = useCallback(async (targetTrack = null, skipCountdown = false) => {
        const musicToStart = targetTrack || currentKaraokeMusic || karaokePlaylist[0];
        if (!musicToStart) return;

        if (karaokeCountdownIntervalRef.current) {
            clearInterval(karaokeCountdownIntervalRef.current);
            karaokeCountdownIntervalRef.current = null;
        }

        if (audioRef.current) {
            audioRef.current.pause();
            audioRef.current.currentTime = 0;
        }
        setCurrentTime(0);
        setIsAudioPlaying(false);
        setIsChorusMode(false); // Sempre modo completo para Karaokê

        setKaraokeSelectedMusicId(musicToStart.id);
        setIsVocalScoreModalOpen(false);

        // Solicita permissão e inicializa microfone imediatamente na ação do usuário
        await toggleVocalEvaluation(true);

        vocalEvalMetricsRef.current = { totalTicks: 0, rhythmHits: 0, pitchHits: 0 };
        vocalEvalSamplesRef.current = [];
        setLiveVocalScore({
            score: 0,
            rhythmScore: 0,
            pitchScore: 0,
            level: 'ENSAIANDO',
            isSaving: false,
            saved: false
        });

        if (skipCountdown) {
            startAudioPlaybackForKaraoke(musicToStart);
            return;
        }

        // Inicia contagem regressiva de 10 segundos
        setKaraokeStage('countdown');
        setKaraokeCountdown(10);

        let remaining = 10;
        karaokeCountdownIntervalRef.current = setInterval(() => {
            remaining -= 1;
            setKaraokeCountdown(remaining);

            if (remaining <= 0) {
                if (karaokeCountdownIntervalRef.current) {
                    clearInterval(karaokeCountdownIntervalRef.current);
                    karaokeCountdownIntervalRef.current = null;
                }
                startAudioPlaybackForKaraoke(musicToStart);
            }
        }, 1000);
    }, [currentKaraokeMusic, karaokePlaylist, toggleVocalEvaluation, startAudioPlaybackForKaraoke]);

    const loadKaraokeSettingsForMusic = useCallback(async (targetMusic) => {
        if (!targetMusic?.id) return;

        // 1. Ler do localStorage primeiro (cache rápido)
        try {
            const cached = localStorage.getItem(`karaoke_settings_${targetMusic.id}`);
            if (cached) {
                const parsed = JSON.parse(cached);
                if (parsed.pitch_semitones !== undefined) {
                    setPitchSemitones(parsed.pitch_semitones);
                    pitchSemitonesRef.current = parsed.pitch_semitones;
                    if (audioRef.current) audioPitchEngine.setPitch(parsed.pitch_semitones);
                }
                if (parsed.playback_speed !== undefined) {
                    setPlaybackSpeed(parsed.playback_speed);
                    if (audioRef.current) audioPitchEngine.setSpeed(parsed.playback_speed);
                }
                if (parsed.voice_preset) setVoicePreset(parsed.voice_preset);
                if (parsed.reverb_level !== undefined) setReverbLevel(parsed.reverb_level);
                if (parsed.delay_level !== undefined) setDelayLevel(parsed.delay_level);
                if (parsed.voice_volume !== undefined) setVoiceVolume(parsed.voice_volume);
                if (parsed.playback_volume !== undefined) setPlaybackVolume(parsed.playback_volume);
                if (parsed.monitor_voice !== undefined) setMonitorVoice(parsed.monitor_voice);
                if (parsed.voice_sync_offset_ms !== undefined) {
                    const offsetVal = Number(parsed.voice_sync_offset_ms) || 0;
                    setVoiceSyncOffsetMs(offsetVal);
                    voiceSyncOffsetMsRef.current = offsetVal;
                }
            }
        } catch (_) {}

        // 2. Buscar configurações salvas do usuário no backend
        try {
            const res = await axios.get(`/escritorio-virtual/musicas/${targetMusic.id}/karaoke-settings`);
            if (res.data?.settings) {
                const s = res.data.settings;
                if (s.pitch_semitones !== undefined) {
                    setPitchSemitones(s.pitch_semitones);
                    pitchSemitonesRef.current = s.pitch_semitones;
                    if (audioRef.current) audioPitchEngine.setPitch(s.pitch_semitones);
                }
                if (s.playback_speed !== undefined) {
                    setPlaybackSpeed(s.playback_speed);
                    if (audioRef.current) audioPitchEngine.setSpeed(s.playback_speed);
                }
                if (s.voice_preset) setVoicePreset(s.voice_preset);
                if (s.reverb_level !== undefined) setReverbLevel(s.reverb_level);
                if (s.delay_level !== undefined) setDelayLevel(s.delay_level);
                if (s.voice_volume !== undefined) setVoiceVolume(s.voice_volume);
                if (s.playback_volume !== undefined) setPlaybackVolume(s.playback_volume);
                if (s.monitor_voice !== undefined) setMonitorVoice(s.monitor_voice);
                if (s.voice_sync_offset_ms !== undefined) {
                    const offsetVal = Number(s.voice_sync_offset_ms) || 0;
                    setVoiceSyncOffsetMs(offsetVal);
                    voiceSyncOffsetMsRef.current = offsetVal;
                }
            }
        } catch (_) {}

        // 3. Buscar gravações anteriores da música
        try {
            const scoreRes = await axios.get(`/escritorio-virtual/musicas/${targetMusic.id}/karaoke-scores`);
            if (scoreRes.data?.user_scores) {
                const recordings = scoreRes.data.user_scores.filter(s => !!s.recording_url);
                setSavedKaraokeRecordings(recordings);
                if (recordings.length > 0) {
                    setCurrentKaraokeVoiceUrl(recordings[0].recording_url);
                }
            }
        } catch (_) {}
    }, []);

    const handleOpenKaraokeMode = useCallback(async (targetMusic = null, openSettings = true) => {
        const musicToPlay = targetMusic || currentKaraokeMusic || karaokePlaylist[0];
        if (!musicToPlay) {
            Swal.fire({
                title: 'Nenhuma música disponível',
                text: 'Não foram encontradas músicas completas com letra para o modo Karaokê.',
                icon: 'info',
                confirmButtonText: 'Entendi'
            });
            return;
        }

        const isInstrumental = Boolean(musicToPlay?.is_instrumental && musicToPlay.is_instrumental !== '0' && musicToPlay.is_instrumental !== 'false');
        if (isInstrumental) {
            Swal.fire({
                title: 'Música Instrumental',
                text: 'O modo Karaokê não está disponível para faixas instrumentais.',
                icon: 'info',
                confirmButtonText: 'Entendi'
            });
            return;
        }

        setIsChorusMode(false);

        // Interrompe imediatamente qualquer reprodução da audição / vitrine (stop)
        if (audioRef.current) {
            audioRef.current.onloadedmetadata = null;
            audioRef.current.pause();
            try {
                audioRef.current.currentTime = 0;
            } catch (_) {}
        }
        setIsAudioPlaying(false);
        setCurrentTime(0);

        showKaraokeFullscreenRef.current = true;
        setShowKaraokeFullscreen(true);
        setKaraokeAudioMode('playback');
        karaokeAudioModeRef.current = 'playback';

        // Carrega configurações e mixagem salvas para a música
        loadKaraokeSettingsForMusic(musicToPlay);

        // Prepara a faixa de áudio de playback para teste e reprodução imediata
        const playbackSrc = musicToPlay?.playback_file_url || musicToPlay?.playback_file;
        const targetAudioSrc = playbackSrc || musicToPlay?.file_url || musicToPlay?.file;
        if (audioRef.current && targetAudioSrc) {
            audioRef.current.onloadedmetadata = null;
            audioRef.current.pause();
            audioRef.current.src = targetAudioSrc;
            audioLoadedTrackIdRef.current = musicToPlay.id;
            currentPlayingIdRef.current = musicToPlay.id;
        }

        // Conecta o motor de pitch/bpm
        try {
            if (audioRef.current) {
                audioPitchEngine.connect(audioRef.current);
                audioPitchEngine.resume();
            }
        } catch (err) {
            console.warn('[AudioPitchEngine] Falha ao conectar ao abrir karaokê:', err);
        }

        if (openSettings) {
            setKaraokeStage('idle');
            karaokeStageRef.current = 'idle';
            setPitchBpmInitialTab('settings');
            setIsPitchBpmModalOpen(true);
        } else {
            startKaraokeFlow(musicToPlay);
        }

        try {
            const isFs = document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement || document.msFullscreenElement;
            if (!isFs) {
                const docEl = document.documentElement;
                const reqFs = docEl.requestFullscreen || docEl.webkitRequestFullscreen || docEl.mozRequestFullScreen || docEl.msRequestFullscreen;
                if (reqFs) {
                    const res = reqFs.call(docEl);
                    if (res && res.catch) res.catch(() => {});
                }
            }
        } catch (_) {}
    }, [currentKaraokeMusic, karaokePlaylist, loadKaraokeSettingsForMusic, startKaraokeFlow]);

    const handleCloseKaraokeMode = useCallback(() => {
        if (typeof Swal !== 'undefined' && Swal.isVisible()) {
            Swal.close();
        }
        if (karaokeCountdownIntervalRef.current) {
            clearInterval(karaokeCountdownIntervalRef.current);
            karaokeCountdownIntervalRef.current = null;
        }
        setIsVocalScoreModalOpen(false);
        setVocalScoreSummary(null);
        setShowKaraokeFullscreen(false);
        setKaraokeStage('idle');
        karaokeStageRef.current = 'idle';
        toggleVocalEvaluation(false);
        karaokeEffects?.stopMonitoring?.();
        karaokeEffects?.stopVoiceRecording?.()?.catch?.(() => {});
        setIsRecordingVoiceEnabled(false);
        isRecordingVoiceEnabledRef.current = false;
        if (audioRef.current) {
            audioRef.current.pause();
        }
        setIsAudioPlaying(false);
        setPitchSemitones(0);
        pitchSemitonesRef.current = 0;
        setPlaybackSpeed(1.00);
        audioPitchEngine.reset();
        if (voicePreviewAudioRef.current) {
            voicePreviewAudioRef.current.pause();
        }
        setIsMixPreviewPlaying(false);
        setVoiceSyncOffsetMs(0);
        voiceSyncOffsetMsRef.current = 0;
        setIsPitchBpmModalOpen(false);

        // Sai automaticamente do modo de tela cheia SOMENTE no desktop
        try {
            const isMobile = typeof window !== 'undefined' && (/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || window.innerWidth < 768);
            if (!isMobile) {
                const isFs = document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement || document.msFullscreenElement;
                if (isFs) {
                    const exitFs = document.exitFullscreen || document.webkitExitFullscreen || document.mozCancelFullScreen || document.msExitFullscreen;
                    if (exitFs) {
                        const res = exitFs.call(document);
                        if (res && res.catch) res.catch(() => {});
                    }
                }
            }
        } catch (_) {}
    }, [toggleVocalEvaluation]);

    const handleSwitchKaraokeAudioMode = useCallback((mode) => {
        setKaraokeAudioMode(mode);
        karaokeAudioModeRef.current = mode;
        if (audioRef.current) {
            audioPitchEngine.connect(audioRef.current);
            if (mode === 'playback') {
                audioPitchEngine.setPitch(pitchSemitonesRef.current);
            } else {
                audioPitchEngine.setPitch(0);
            }
        }
        if (currentKaraokeMusic) {
            if (mode === 'playback') {
                const hasPlayback = currentKaraokeMusic.playback_file_url || currentKaraokeMusic.playback_file;
                if (!hasPlayback) {
                    Swal.fire({
                        title: 'Playback Não Disponível',
                        text: 'Esta faixa ainda não possui arquivo de áudio playback cadastrado.',
                        icon: 'info',
                        confirmButtonText: 'OK',
                        customClass: { popup: 'rounded-3xl' }
                    });
                    setKaraokeAudioMode('guide');
                    karaokeAudioModeRef.current = 'guide';
                    if (audioRef.current) {
                        audioPitchEngine.setPitch(0);
                    }
                    return;
                }
            }
            const isAud = playSource === 'audition' && viewingAudition?.status === 'paid';
            const curTime = audioRef.current?.currentTime || currentTime || 0;
            handlePlayToggle(currentKaraokeMusic, false, null, mode === 'playback' ? 'playback' : 'prod', isAud ? 'audition' : 'vitrine', curTime, true);
        }
    }, [currentKaraokeMusic, playSource, viewingAudition, currentTime, handlePlayToggle]);

    const handleToggleKaraokePlayPause = useCallback(() => {
        if (karaokeStage === 'idle') {
            startKaraokeFlow(currentKaraokeMusic);
            return;
        }
        if (!audioRef.current) return;
        if (audioRef.current.paused) {
            audioRef.current.play().then(() => {
                setIsAudioPlaying(true);
            }).catch(err => {
                console.warn("Erro ao iniciar áudio do karaokê:", err);
            });
        } else {
            audioRef.current.pause();
            setIsAudioPlaying(false);
        }
    }, [karaokeStage, currentKaraokeMusic, startKaraokeFlow]);

    const handleTogglePlaybackInModal = useCallback(() => {
        if (!audioRef.current) return;
        if (voicePreviewAudioRef.current) {
            voicePreviewAudioRef.current.pause();
        }
        setIsMixPreviewPlaying(false);
        if (audioRef.current.paused) {
            const track = currentKaraokeMusic || viewingAudition?.items?.[currentFolderIndex]?.music || currentPlaylist.find(m => m.id === playingId) || playingTrackRef.current;
            const playbackSrc = track?.playback_file_url || track?.playback_file;
            const targetAudioSrc = playbackSrc || track?.file_url || track?.file;
            if (targetAudioSrc && (!audioRef.current.src || (playbackSrc && !audioRef.current.src.includes(playbackSrc)))) {
                audioRef.current.src = targetAudioSrc;
                audioLoadedTrackIdRef.current = track?.id || null;
                currentPlayingIdRef.current = track?.id || null;
            }
            try {
                audioPitchEngine.connect(audioRef.current);
                audioPitchEngine.resume();
            } catch (_) {}
            audioRef.current.play().then(() => {
                setIsAudioPlaying(true);
            }).catch(err => {
                console.warn("Erro ao testar áudio no modal:", err);
            });
        } else {
            audioRef.current.pause();
            setIsAudioPlaying(false);
        }
    }, [currentKaraokeMusic, viewingAudition, currentFolderIndex, currentPlaylist, playingId]);

    const handleToggleMonitor = useCallback(async (enable) => {
        setMonitorVoice(enable);
        if (enable) {
            let stream = vocalEvalMicStreamRef.current;
            if (!stream) {
                try {
                    stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
                    vocalEvalMicStreamRef.current = stream;
                } catch (err) {
                    console.warn("Microfone indisponível para monitoramento:", err);
                    setMonitorVoice(false);
                    Swal.fire({
                        title: 'Permissão de Microfone',
                        text: 'Por favor, autorize o microfone para poder monitorar sua voz com os efeitos.',
                        icon: 'warning',
                        confirmButtonText: 'Entendi'
                    });
                    return;
                }
            }
            karaokeEffects.connectStream(stream, {
                voicePreset,
                reverb: reverbLevel,
                delay: delayLevel,
                voiceVolume,
                playbackVolume,
                monitorVoice: true,
            });
        } else {
            karaokeEffects.updateSettings({ monitorVoice: false });
        }
    }, [voicePreset, reverbLevel, delayLevel, voiceVolume, playbackVolume]);

    const handleChangePitch = useCallback((semitones) => {
        setPitchSemitones(semitones);
        pitchSemitonesRef.current = semitones;
        const currentTrack = currentKaraokeMusic || viewingAudition?.items?.[currentFolderIndex]?.music || currentPlaylist.find(m => m.id === playingId) || playingTrackRef.current;
        const playbackSrc = currentTrack?.playback_file_url || currentTrack?.playback_file;
        const targetAudioSrc = playbackSrc || currentTrack?.file_url || currentTrack?.file;

        if (audioRef.current) {
            if (targetAudioSrc && (!audioRef.current.src || (playbackSrc && !audioRef.current.src.includes(playbackSrc)))) {
                const curPos = audioRef.current.currentTime || 0;
                audioRef.current.src = targetAudioSrc;
                try {
                    audioRef.current.currentTime = curPos;
                } catch (_) {}
            }
            audioPitchEngine.connect(audioRef.current);
            audioPitchEngine.resume();
            audioPitchEngine.setPitch(semitones);

            // Toca automaticamente o playback para que o usuário sinta a tonalidade na prática
            if (audioRef.current.paused) {
                audioRef.current.play().then(() => {
                    setIsAudioPlaying(true);
                }).catch(err => {
                    console.warn("[Pitch Change] Reprodução automática do playback:", err);
                });
            }
        }
    }, [currentKaraokeMusic, viewingAudition, currentFolderIndex, currentPlaylist, playingId]);

    const handleChangeSpeed = useCallback((speed) => {
        setPlaybackSpeed(speed);
        if (audioRef.current) {
            audioPitchEngine.connect(audioRef.current);
            audioPitchEngine.resume();
            audioPitchEngine.setSpeed(speed);
        }
    }, []);

    const handleResetPitchBpm = useCallback(() => {
        setPitchSemitones(0);
        pitchSemitonesRef.current = 0;
        setPlaybackSpeed(1.00);
        setVoicePreset('estudio');
        setReverbLevel(20);
        setDelayLevel(15);
        setVoiceVolume(80);
        setPlaybackVolume(70);
        setMonitorVoice(false);
        setVoiceSyncOffsetMs(0);
        voiceSyncOffsetMsRef.current = 0;
        if (voicePreviewAudioRef.current) {
            voicePreviewAudioRef.current.pause();
        }
        setIsMixPreviewPlaying(false);
        karaokeEffects.updateSettings({
            voicePreset: 'estudio',
            reverb: 20,
            delay: 15,
            voiceVolume: 80,
            playbackVolume: 70,
            monitorVoice: false
        });
        if (audioRef.current) {
            audioPitchEngine.connect(audioRef.current);
            audioPitchEngine.reset();
            audioRef.current.volume = 0.70;
        }
    }, []);

    const prepareMixPreviewAudios = useCallback(() => {
        const currentTrack = currentKaraokeMusic || viewingAudition?.items?.[currentFolderIndex]?.music || currentPlaylist.find(m => m.id === playingId) || playingTrackRef.current;
        const playbackSrc = currentTrack?.playback_file_url || currentTrack?.playback_file || currentTrack?.file_url || currentTrack?.file;
        const voiceSrc = currentKaraokeVoiceUrl 
            || (currentKaraokeVoiceBlob ? (currentKaraokeVoiceBlob._cachedBlobUrl || (currentKaraokeVoiceBlob._cachedBlobUrl = URL.createObjectURL(currentKaraokeVoiceBlob))) : null)
            || savedKaraokeRecordings?.[0]?.recording_url;

        // 1. Playback Audio
        if (audioRef.current && playbackSrc) {
            if (audioRef.current._loadedPlaybackSrc !== playbackSrc) {
                audioRef.current.src = playbackSrc;
                audioRef.current._loadedPlaybackSrc = playbackSrc;
                audioLoadedTrackIdRef.current = currentTrack?.id || null;
                currentPlayingIdRef.current = currentTrack?.id || null;
            }
            if (audioRef.current.duration && !isNaN(audioRef.current.duration) && audioRef.current.duration > 0) {
                setMixPreviewDuration(audioRef.current.duration);
            }
            const playVol = Math.max(0, Math.min(1, (playbackVolume ?? 70) / 100));
            userVolumeRef.current = playVol;
            audioRef.current.volume = playVol;
            try {
                audioPitchEngine.connect(audioRef.current);
                audioPitchEngine.setVolume(playVol);
            } catch (_) {}
        }

        // 2. Voz Gravada
        if (voiceSrc) {
            if (!voicePreviewAudioRef.current) {
                voicePreviewAudioRef.current = new Audio();
            }
            const voiceEl = voicePreviewAudioRef.current;
            if (voiceEl._loadedVoiceSrc !== voiceSrc) {
                voiceEl.src = voiceSrc;
                voiceEl._loadedVoiceSrc = voiceSrc;
                voiceEl.preload = 'auto';
            }
            try {
                const connected = karaokeEffects.connectVoicePreview(voiceEl, {
                    voicePreset,
                    reverb: reverbLevel,
                    delay: delayLevel,
                    voiceVolume,
                    playbackVolume,
                });
                if (!connected) {
                    voiceEl.volume = Math.max(0, Math.min(1, ((voiceVolume ?? 80) / 100) * 1.25));
                }
            } catch (_) {
                voiceEl.volume = Math.max(0, Math.min(1, ((voiceVolume ?? 80) / 100) * 1.25));
            }
        }
    }, [currentKaraokeMusic, viewingAudition, currentFolderIndex, currentPlaylist, playingId, currentKaraokeVoiceUrl, currentKaraokeVoiceBlob, savedKaraokeRecordings, voicePreset, reverbLevel, delayLevel, voiceVolume, playbackVolume]);

    // Função central para posicionar simultaneamente Playback e Voz com o Fator de Correção
    const syncMixAudios = useCallback((targetPlaybackTime, customOffsetMs = null) => {
        const audio = audioRef.current;
        const dur = audio?.duration || mixPreviewDuration || 180;
        const clampedPlaybackTime = Math.max(0, Math.min(dur, targetPlaybackTime));
        mixPreviewCurrentTimeRef.current = clampedPlaybackTime;
        setMixPreviewCurrentTime(clampedPlaybackTime);

        // 1. Movimentar Playback
        if (audio) {
            try {
                audio.currentTime = clampedPlaybackTime;
            } catch (err) {
                console.warn('[MixPreview] Erro ao posicionar playback:', err);
            }
        }

        // 2. Movimentar Voz Gravada levando em consideração o fator de correção
        const voiceEl = voicePreviewAudioRef.current;
        if (voiceEl) {
            const offsetMs = customOffsetMs !== null ? customOffsetMs : (voiceSyncOffsetMsRef.current || 0);
            const offsetSec = (offsetMs || 0) / 1000;
            const targetVoiceTime = clampedPlaybackTime - offsetSec;
            const voiceDur = voiceEl.duration;
            const hasVoiceDur = voiceDur && !isNaN(voiceDur) && isFinite(voiceDur);

            if (targetVoiceTime < 0) {
                // A voz ainda não entrou (está atrasada pelo fator de correção)
                try {
                    voiceEl.currentTime = 0;
                    if (!voiceEl.paused) voiceEl.pause();
                } catch (_) {}
            } else if (hasVoiceDur && targetVoiceTime >= voiceDur) {
                // A gravação vocal já finalizou neste trecho
                try {
                    voiceEl.currentTime = voiceDur;
                    if (!voiceEl.paused) voiceEl.pause();
                } catch (_) {}
            } else {
                // Posição válida dentro da extensão da voz
                try {
                    voiceEl.currentTime = targetVoiceTime;
                    if (isMixPreviewPlaying && voiceEl.paused) {
                        voiceEl.play().catch(() => {});
                    }
                } catch (err) {
                    console.warn('[MixPreview] Erro ao posicionar voz gravada:', err);
                }
            }
        }
    }, [mixPreviewDuration, isMixPreviewPlaying]);

    const handleChangeVoiceSyncOffset = useCallback((newOffset) => {
        const clamped = Math.max(-800, Math.min(800, Math.round(newOffset)));
        setVoiceSyncOffsetMs(clamped);
        voiceSyncOffsetMsRef.current = clamped;

        // Atualiza imediatamente a sincronização da voz com o playback (tocando ou pausado)
        const curPlaybackPos = audioRef.current?.currentTime ?? mixPreviewCurrentTimeRef.current ?? 0;
        syncMixAudios(curPlaybackPos, clamped);
    }, [syncMixAudios]);

    const handleSeekMixPreview = useCallback((targetSeconds) => {
        prepareMixPreviewAudios();
        syncMixAudios(targetSeconds);
    }, [prepareMixPreviewAudios, syncMixAudios]);

    const handleSkipMixPreview = useCallback((delta) => {
        const cur = audioRef.current?.currentTime ?? mixPreviewCurrentTimeRef.current ?? 0;
        handleSeekMixPreview(cur + delta);
    }, [handleSeekMixPreview]);

    const handleSelectRecording = useCallback((url) => {
        if (isMixPreviewPlaying) {
            if (audioRef.current) audioRef.current.pause();
            if (voicePreviewAudioRef.current) voicePreviewAudioRef.current.pause();
            setIsMixPreviewPlaying(false);
            setIsAudioPlaying(false);
        }
        setCurrentKaraokeVoiceUrl(url);
        if (voicePreviewAudioRef.current) {
            voicePreviewAudioRef.current.src = url || '';
            voicePreviewAudioRef.current._loadedVoiceSrc = url || '';
        }
    }, [isMixPreviewPlaying]);

    useEffect(() => {
        const audio = audioRef.current;
        if (!audio) return;

        const handleTimeUpdate = () => {
            const curPlaybackTime = audio.currentTime || 0;
            if (isMixPreviewPlaying) {
                mixPreviewCurrentTimeRef.current = curPlaybackTime;
                setMixPreviewCurrentTime(curPlaybackTime);

                // Monitora a sincronização contínua com a voz considerando o fator de correção
                const voiceEl = voicePreviewAudioRef.current;
                if (voiceEl) {
                    const offsetSec = (voiceSyncOffsetMsRef.current || 0) / 1000;
                    const expectedVoiceTime = curPlaybackTime - offsetSec;
                    const voiceDur = voiceEl.duration;
                    const hasVoiceDur = voiceDur && !isNaN(voiceDur) && isFinite(voiceDur);

                    if (expectedVoiceTime < 0) {
                        // A voz ainda não deve tocar
                        if (!voiceEl.paused) {
                            voiceEl.pause();
                            voiceEl.currentTime = 0;
                        }
                    } else if (hasVoiceDur && expectedVoiceTime >= voiceDur) {
                        // A voz já acabou
                        if (!voiceEl.paused) {
                            voiceEl.pause();
                        }
                    } else {
                        // A voz deve estar tocando
                        if (voiceEl.paused) {
                            voiceEl.currentTime = expectedVoiceTime;
                            voiceEl.play().catch(() => {});
                        } else {
                            // Monitoramento de drift
                            const drift = Math.abs(voiceEl.currentTime - expectedVoiceTime);
                            if (drift > 0.08) {
                                voiceEl.currentTime = expectedVoiceTime;
                            }
                        }
                    }
                }
            }
            if (audio.duration && !isNaN(audio.duration) && audio.duration > 0) {
                setMixPreviewDuration(audio.duration);
            }
        };

        const handleEnded = () => {
            if (isMixPreviewPlaying) {
                if (voicePreviewAudioRef.current) voicePreviewAudioRef.current.pause();
                setIsMixPreviewPlaying(false);
                setIsAudioPlaying(false);
            }
        };

        audio.addEventListener('timeupdate', handleTimeUpdate);
        audio.addEventListener('durationchange', handleTimeUpdate);
        audio.addEventListener('loadedmetadata', handleTimeUpdate);
        audio.addEventListener('ended', handleEnded);

        return () => {
            audio.removeEventListener('timeupdate', handleTimeUpdate);
            audio.removeEventListener('durationchange', handleTimeUpdate);
            audio.removeEventListener('loadedmetadata', handleTimeUpdate);
            audio.removeEventListener('ended', handleEnded);
        };
    }, [isMixPreviewPlaying]);

    useEffect(() => {
        if (isPitchBpmModalOpen) {
            prepareMixPreviewAudios();
            if (audioRef.current) {
                if (audioRef.current.duration && !isNaN(audioRef.current.duration) && audioRef.current.duration > 0) {
                    setMixPreviewDuration(audioRef.current.duration);
                }
                const cur = audioRef.current.currentTime || 0;
                mixPreviewCurrentTimeRef.current = cur;
                setMixPreviewCurrentTime(cur);
            }
        }
    }, [isPitchBpmModalOpen]);

    const handleToggleMixPreview = useCallback(() => {
        const currentTrack = currentKaraokeMusic || viewingAudition?.items?.[currentFolderIndex]?.music || currentPlaylist.find(m => m.id === playingId) || playingTrackRef.current;
        const playbackSrc = currentTrack?.playback_file_url || currentTrack?.playback_file || currentTrack?.file_url || currentTrack?.file;
        const voiceSrc = currentKaraokeVoiceUrl 
            || (currentKaraokeVoiceBlob ? (currentKaraokeVoiceBlob._cachedBlobUrl || (currentKaraokeVoiceBlob._cachedBlobUrl = URL.createObjectURL(currentKaraokeVoiceBlob))) : null)
            || savedKaraokeRecordings?.[0]?.recording_url;

        if (!playbackSrc || !voiceSrc) {
            Swal.fire({
                title: 'Áudio não disponível',
                text: 'É necessário ter o playback e uma gravação de voz ativa para ouvir a prévia da mixagem.',
                icon: 'warning',
                confirmButtonText: 'OK',
                customClass: { popup: 'rounded-3xl' }
            });
            return;
        }

        if (isMixPreviewPlaying) {
            const pausedPos = audioRef.current?.currentTime ?? mixPreviewCurrentTimeRef.current ?? 0;
            if (audioRef.current) audioRef.current.pause();
            if (voicePreviewAudioRef.current) voicePreviewAudioRef.current.pause();
            mixPreviewCurrentTimeRef.current = pausedPos;
            setMixPreviewCurrentTime(pausedPos);
            setIsMixPreviewPlaying(false);
            setIsAudioPlaying(false);
            return;
        }

        if (!audioRef.current) return;

        // 1. Configurar Playback
        if (playbackSrc && audioRef.current._loadedPlaybackSrc !== playbackSrc) {
            audioRef.current.src = playbackSrc;
            audioRef.current._loadedPlaybackSrc = playbackSrc;
            audioLoadedTrackIdRef.current = currentTrack?.id || null;
            currentPlayingIdRef.current = currentTrack?.id || null;
        }
        const playVol = Math.max(0, Math.min(1, (playbackVolume ?? 70) / 100));
        userVolumeRef.current = playVol;
        audioRef.current.volume = playVol;
        try {
            audioPitchEngine.connect(audioRef.current);
            audioPitchEngine.resume();
            audioPitchEngine.setVolume(playVol);
            audioPitchEngine.setPitch(pitchSemitones);
            audioPitchEngine.setSpeed(playbackSpeed);
        } catch (_) {}

        // 2. Configurar Voz e Cadeia de Efeitos em Tempo Real (Reverb, Delay, Volume)
        if (!voicePreviewAudioRef.current) {
            voicePreviewAudioRef.current = new Audio();
        }
        if (voiceSrc && voicePreviewAudioRef.current._loadedVoiceSrc !== voiceSrc) {
            voicePreviewAudioRef.current.src = voiceSrc;
            voicePreviewAudioRef.current._loadedVoiceSrc = voiceSrc;
            voicePreviewAudioRef.current.preload = 'auto';
        }

        try {
            const connected = karaokeEffects.connectVoicePreview(voicePreviewAudioRef.current, {
                voicePreset,
                reverb: reverbLevel,
                delay: delayLevel,
                voiceVolume,
                playbackVolume,
            });
            if (!connected) {
                voicePreviewAudioRef.current.volume = Math.max(0, Math.min(1, ((voiceVolume ?? 80) / 100) * 1.25));
            }
        } catch (err) {
            console.warn('[Mix Preview] Fallback para controle de volume simples:', err);
            voicePreviewAudioRef.current.volume = Math.max(0, Math.min(1, ((voiceVolume ?? 80) / 100) * 1.25));
        }

        // 3. Sincronizar Posição Atual levando em conta o fator de correção
        const offsetSec = (voiceSyncOffsetMsRef.current || 0) / 1000;
        const dur = audioRef.current.duration || mixPreviewDuration || 180;
        let currentPos = audioRef.current.currentTime ?? mixPreviewCurrentTimeRef.current ?? 0;
        if (currentPos >= dur - 0.5) {
            currentPos = 0;
        }
        mixPreviewCurrentTimeRef.current = currentPos;
        setMixPreviewCurrentTime(currentPos);
        try {
            audioRef.current.currentTime = currentPos;
        } catch (_) {}

        const targetVoiceTime = currentPos - offsetSec;
        const voiceDur = voicePreviewAudioRef.current.duration;
        const hasVoiceDur = voiceDur && !isNaN(voiceDur) && isFinite(voiceDur);

        if (targetVoiceTime < 0) {
            // A voz ainda não deve tocar (está atrasada pelo offset)
            try {
                voicePreviewAudioRef.current.currentTime = 0;
                voicePreviewAudioRef.current.pause();
            } catch (_) {}
            audioRef.current.play().then(() => {
                setIsMixPreviewPlaying(true);
                setIsAudioPlaying(true);
            }).catch(err => {
                console.warn("[Mix Preview] Erro ao reproduzir playback:", err);
                setIsMixPreviewPlaying(false);
            });
        } else if (hasVoiceDur && targetVoiceTime >= voiceDur) {
            // A voz já acabou neste ponto, toca apenas o playback
            try {
                voicePreviewAudioRef.current.currentTime = voiceDur;
                voicePreviewAudioRef.current.pause();
            } catch (_) {}
            audioRef.current.play().then(() => {
                setIsMixPreviewPlaying(true);
                setIsAudioPlaying(true);
            }).catch(err => {
                console.warn("[Mix Preview] Erro ao reproduzir playback:", err);
                setIsMixPreviewPlaying(false);
            });
        } else {
            // Posição válida: ambos tocam juntos e alinhados
            try {
                voicePreviewAudioRef.current.currentTime = Math.max(0, targetVoiceTime);
            } catch (_) {}

            Promise.all([
                audioRef.current.play(),
                voicePreviewAudioRef.current.play()
            ]).then(() => {
                setIsMixPreviewPlaying(true);
                setIsAudioPlaying(true);
            }).catch(err => {
                console.warn("[Mix Preview] Erro ao reproduzir prévia:", err);
                setIsMixPreviewPlaying(false);
            });
        }
    }, [currentKaraokeMusic, viewingAudition, currentFolderIndex, currentPlaylist, playingId, currentKaraokeVoiceUrl, currentKaraokeVoiceBlob, savedKaraokeRecordings, isMixPreviewPlaying, playbackVolume, voiceVolume, pitchSemitones, playbackSpeed, mixPreviewDuration, voicePreset, reverbLevel, delayLevel]);

    const handleSaveKaraokeSettings = useCallback(async () => {
        const currentTrack = currentKaraokeMusic || viewingAudition?.items?.[currentFolderIndex]?.music || currentPlaylist.find(m => m.id === playingId) || playingTrackRef.current;
        if (!currentTrack) {
            setIsPitchBpmModalOpen(false);
            return;
        }

        setIsSavingKaraokeSettings(true);
        const settingsPayload = {
            pitch_semitones: pitchSemitones,
            playback_speed: playbackSpeed,
            voice_preset: voicePreset,
            reverb_level: reverbLevel,
            delay_level: delayLevel,
            voice_volume: voiceVolume,
            playback_volume: playbackVolume,
            monitor_voice: monitorVoice,
            voice_sync_offset_ms: voiceSyncOffsetMs,
        };

        try {
            localStorage.setItem(`karaoke_settings_${currentTrack.id}`, JSON.stringify(settingsPayload));
        } catch (_) {}

        try {
            await axios.post(`/escritorio-virtual/musicas/${currentTrack.id}/karaoke-settings`, settingsPayload);
        } catch (err) {
            console.warn("Erro ao salvar configurações no servidor (salvo em cache local):", err);
        } finally {
            setIsSavingKaraokeSettings(false);
        }

        // Interrompe imediatamente qualquer reprodução de teste de playback ou prévia de mix
        if (voicePreviewAudioRef.current) {
            voicePreviewAudioRef.current.pause();
        }
        setIsMixPreviewPlaying(false);
        if (audioRef.current) {
            audioRef.current.pause();
            audioRef.current.currentTime = 0;
        }
        setIsAudioPlaying(false);
        setCurrentTime(0);

        // Fecha a tela de configurações
        setIsPitchBpmModalOpen(false);

        // Se o usuário estiver configurando a mixagem pós-canto (estágio 'finished', modal de pontuação aberto ou voz já gravada):
        // Apenas salva e notifica com toast discreto, sem perguntar se deseja cantar/gravar novamente
        if (karaokeStageRef.current === 'finished' || isVocalScoreModalOpen || currentKaraokeVoiceBlob || currentKaraokeVoiceUrl) {
            Swal.fire({
                toast: true,
                position: 'top-end',
                icon: 'success',
                title: 'Configurações da mixagem salvas!',
                showConfirmButton: false,
                timer: 2000,
            });
            return;
        }

        // Pergunta através de caixa de diálogo se deseja tocar o karaokê gravando sua voz
        const result = await Swal.fire({
            title: 'Configurações Salvas!',
            text: 'Deseja tocar o karaokê gravando sua voz?',
            icon: 'question',
            showCancelButton: true,
            confirmButtonColor: '#8b5cf6',
            cancelButtonColor: '#64748b',
            confirmButtonText: 'Sim, gravar minha voz',
            cancelButtonText: 'Não, apenas ensaiar',
            customClass: { popup: 'rounded-3xl' }
        });

        const shouldRecord = result.isConfirmed;
        setIsRecordingVoiceEnabled(shouldRecord);
        isRecordingVoiceEnabledRef.current = shouldRecord;

        if (!showKaraokeFullscreen) {
            handleOpenKaraokeMode(currentTrack, false);
        } else {
            startKaraokeFlow(currentTrack);
        }
    }, [currentKaraokeMusic, viewingAudition, currentFolderIndex, currentPlaylist, playingId, pitchSemitones, playbackSpeed, voicePreset, reverbLevel, delayLevel, voiceVolume, playbackVolume, monitorVoice, voiceSyncOffsetMs, showKaraokeFullscreen, handleOpenKaraokeMode, startKaraokeFlow, isVocalScoreModalOpen, currentKaraokeVoiceBlob, currentKaraokeVoiceUrl]);

    const handleClosePitchBpmModal = useCallback(() => {
        setIsPitchBpmModalOpen(false);
        if (voicePreviewAudioRef.current) {
            voicePreviewAudioRef.current.pause();
        }
        karaokeEffects.stopVoicePreview();
        setIsMixPreviewPlaying(false);
        mixPreviewCurrentTimeRef.current = 0;
        setMixPreviewCurrentTime(0);
        if (karaokeStageRef.current === 'idle') {
            if (audioRef.current) {
                audioRef.current.pause();
                audioRef.current.currentTime = 0;
            }
            setIsAudioPlaying(false);
            setCurrentTime(0);
        }
    }, []);


    const handleDownloadMix = useCallback(async () => {
        const currentTrack = currentKaraokeMusic || viewingAudition?.items?.[currentFolderIndex]?.music || currentPlaylist.find(m => m.id === playingId) || playingTrackRef.current;
        if (!currentTrack) return;

        const voiceSource = currentKaraokeVoiceBlob || currentKaraokeVoiceUrl || savedKaraokeRecordings?.[0]?.recording_url;
        if (!voiceSource) {
            Swal.fire({
                title: 'Nenhuma gravação encontrada',
                text: 'Grave sua voz cantando no Karaokê antes de gerar e baixar sua mixagem.',
                icon: 'info',
                confirmButtonText: 'Entendi',
                customClass: { popup: 'rounded-3xl' }
            });
            return;
        }

        const cacheKeyPlayback = `${currentTrack.id}_playback_full`;
        const cachedPlayback = prefetchedUrlsRef.current[cacheKeyPlayback] || prefetchedUrlsRef.current[`${currentTrack.id}_playback_prev`];
        const playbackUrl = cachedPlayback || currentTrack.playback_file_url || currentTrack.playback_file || currentTrack.file_url || currentTrack.file;
        if (!playbackUrl) {
            Swal.fire({
                title: 'Áudio playback indisponível',
                text: 'Não encontramos o áudio de playback desta faixa para mixar.',
                icon: 'warning',
                confirmButtonText: 'OK',
                customClass: { popup: 'rounded-3xl' }
            });
            return;
        }

        setIsDownloadingMix(true);
        Swal.fire({
            title: 'Gerando sua Mixagem 🎧',
            html: 'Juntando sua voz, o playback e aplicando os efeitos selecionados. Aguarde...',
            allowOutsideClick: false,
            didOpen: () => {
                Swal.showLoading();
            },
            customClass: { popup: 'rounded-3xl' }
        });

        try {
            const cleanTitle = (currentTrack.title || 'karaoke').replace(/[^a-zA-Z0-9_-]/g, '_');
            const filename = `mix_${cleanTitle}_${Date.now()}.wav`;

            await karaokeEffects.renderAndDownloadMix({
                playbackUrl,
                voiceBlobOrUrl: voiceSource,
                voiceSource,
                playbackSpeed,
                pitchSemitones,
                reverb: reverbLevel,
                delay: delayLevel,
                voiceVolume,
                playbackVolume,
                syncOffsetMs: voiceSyncOffsetMs,
                settings: {
                    reverb: reverbLevel,
                    delay: delayLevel,
                    voiceVolume,
                    playbackVolume,
                    syncOffsetMs: voiceSyncOffsetMs,
                },
                trackTitle: cleanTitle,
                outputFilename: filename,
            });

            Swal.fire({
                title: 'Mixagem Pronta! 🎉',
                text: `O arquivo ${filename} foi baixado com sucesso no seu dispositivo!`,
                icon: 'success',
                confirmButtonText: 'Excelente!',
                confirmButtonColor: '#10b981',
                customClass: { popup: 'rounded-3xl' }
            });
        } catch (err) {
            console.error("Erro ao gerar mixagem offline:", err);
            Swal.fire({
                title: 'Falha na Mixagem',
                text: 'Ocorreu um erro ao processar os canais de áudio. Verifique se a gravação está acessível.',
                icon: 'error',
                confirmButtonText: 'OK',
                customClass: { popup: 'rounded-3xl' }
            });
        } finally {
            setIsDownloadingMix(false);
        }
    }, [currentKaraokeMusic, viewingAudition, currentFolderIndex, currentPlaylist, playingId, currentKaraokeVoiceBlob, currentKaraokeVoiceUrl, savedKaraokeRecordings, playbackSpeed, pitchSemitones, reverbLevel, delayLevel, voiceVolume, playbackVolume, voiceSyncOffsetMs]);

    useEffect(() => {
        if (!showKaraokeFullscreen || karaokeStage !== 'singing') return;
        const activeLine = document.getElementById('karaoke-fs-active-line');
        const scrollContainer = karaokeScrollRef.current;
        if (activeLine && scrollContainer) {
            activeLine.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    }, [currentTime, showKaraokeFullscreen, karaokeStage]);

    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape' && showKaraokeFullscreen) {
                handleCloseKaraokeMode();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [showKaraokeFullscreen, handleCloseKaraokeMode]);

    // Garante saída automática da tela cheia nativa ao fechar a área de Karaokê (SOMENTE EM DESKTOP)
    useEffect(() => {
        if (!showKaraokeFullscreen) {
            try {
                const isMobile = typeof window !== 'undefined' && (/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || window.innerWidth < 768);
                if (!isMobile) {
                    const isFs = document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement || document.msFullscreenElement;
                    if (isFs) {
                        const exitFs = document.exitFullscreen || document.webkitExitFullscreen || document.mozCancelFullScreen || document.msExitFullscreen;
                        if (exitFs) {
                            const res = exitFs.call(document);
                            if (res && res.catch) res.catch(() => {});
                        }
                    }
                }
            } catch (_) {}
        }
    }, [showKaraokeFullscreen]);

    const calculateSeekTargetTime = useCallback((clientX) => {
        const audio = audioRef.current;
        const barEl = seekTargetContainerRef.current || seekCardRef.current;
        if (!audio || !duration || !barEl) return null;
        
        const rect = barEl.getBoundingClientRect();
        if (!rect || rect.width <= 0) return null;
        
        const x = Math.max(0, Math.min(clientX - rect.left, rect.width));
        const percent = x / rect.width;

        const isInsideAuditionArea = viewingAuditionId !== null || showAuditionModal;
        const currentMusic = viewingAudition?.items?.[currentFolderIndex]?.music 
                            || currentPlaylist.find(m => m.id === playingId) 
                            || playingTrackRef.current;
        if (!currentMusic) return null;

        let targetTime = 0;
        const canPlayFull = canUserPlayFullTrack(currentMusic, isInsideAuditionArea);
        const isPreview = isCurrentTrackPreview || isCurrentTrackPreviewRef.current;

        if (canPlayFull) {
            targetTime = percent * duration;
        } else if (!isChorusMode || isInsideAuditionArea || isPreview) {
            const limit = (isGuest && !authUser) ? 15 : 40;
            targetTime = Math.min(limit, percent * limit);
        } else {
            const chorusStart = (playerAudioType === 'prod' || playerAudioType === 'playback' ? currentMusic?.chorus_settings?.prod?.start : currentMusic?.chorus_settings?.pre?.start) || 0;
            const limit = (isGuest && !authUser) ? 15 : 40;
            targetTime = chorusStart + (percent * limit);
            targetTime = Math.max(chorusStart, Math.min(chorusStart + limit, targetTime));
        }
        return targetTime;
    }, [duration, viewingAuditionId, showAuditionModal, viewingAudition, currentFolderIndex, currentPlaylist, playingId, canUserPlayFullTrack, isChorusMode, isGuest, authUser, playerAudioType, isCurrentTrackPreview]);

    const handleSeek = (e) => {
        if (isDraggingSeekRef.current) return;
        seekTargetContainerRef.current = seekCardRef.current || e.currentTarget.closest('[data-theme-field="trackBg"], [data-theme-field="trackActiveBg"]') || e.currentTarget;
        const targetTime = calculateSeekTargetTime(e.clientX);
        if (targetTime !== null) {
            const audio = audioRef.current;
            if (audio) {
                try {
                    audio.currentTime = targetTime;
                } catch (_) {}
            }
            setCurrentTime(targetTime);
        }
        seekTargetContainerRef.current = null;
    };

    const handleSeekPointerDown = (e) => {
        if (!duration) return;
        try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) {}
        
        isDraggingSeekRef.current = true;
        setIsDraggingSeek(true);
        seekTargetContainerRef.current = seekCardRef.current || e.currentTarget.closest('[data-theme-field="trackBg"], [data-theme-field="trackActiveBg"]') || e.currentTarget;
        
        const audio = audioRef.current;
        if (audio) {
            wasPlayingBeforeSeekRef.current = !audio.paused;
            audio.pause();
        }

        const targetTime = calculateSeekTargetTime(e.clientX);
        if (targetTime !== null) {
            seekTargetTimeRef.current = targetTime;
            setCurrentTime(targetTime);
        }
    };

    const handleSeekPointerMove = (e) => {
        if (!isDraggingSeekRef.current) return;
        const targetTime = calculateSeekTargetTime(e.clientX);
        if (targetTime !== null) {
            seekTargetTimeRef.current = targetTime;
            setCurrentTime(targetTime);
        }
    };

    const handleSeekPointerUp = (e) => {
        if (!isDraggingSeekRef.current) return;
        isDraggingSeekRef.current = false;
        setIsDraggingSeek(false);
        try { e.currentTarget.releasePointerCapture(e.pointerId); } catch (_) {}

        const audio = audioRef.current;
        const targetTime = seekTargetTimeRef.current;
        if (audio && isFinite(targetTime)) {
            try {
                audio.currentTime = targetTime;
                setCurrentTime(targetTime);
            } catch (_) {}
            if (wasPlayingBeforeSeekRef.current) {
                audio.play().catch(() => {});
            }
        }
        seekTargetContainerRef.current = null;
    };

    // Global listener para garantir que o arraste nunca escape da mão no mobile ou desktop
    useEffect(() => {
        if (!isDraggingSeek) return;

        const onGlobalPointerMove = (e) => {
            if (!isDraggingSeekRef.current) return;
            const targetTime = calculateSeekTargetTime(e.clientX);
            if (targetTime !== null) {
                seekTargetTimeRef.current = targetTime;
                setCurrentTime(targetTime);
            }
        };

        const onGlobalPointerUp = (e) => {
            if (!isDraggingSeekRef.current) return;
            handleSeekPointerUp(e);
        };

        window.addEventListener('pointermove', onGlobalPointerMove, { passive: false });
        window.addEventListener('pointerup', onGlobalPointerUp);
        window.addEventListener('pointercancel', onGlobalPointerUp);

        return () => {
            window.removeEventListener('pointermove', onGlobalPointerMove);
            window.removeEventListener('pointerup', onGlobalPointerUp);
            window.removeEventListener('pointercancel', onGlobalPointerUp);
        };
    }, [isDraggingSeek, calculateSeekTargetTime]);

    const handlePrevTrack = useCallback(() => {
        if (viewingAuditionId !== null && viewingAudition?.items?.length > 0) {
            const items = viewingAudition.items;
            const currentIdx = items.findIndex(i => String(i.music?.id || i.music_id) === String(currentPlayingIdRef.current || playingId));
            const prevIdx = currentIdx !== -1 ? (currentIdx - 1 + items.length) % items.length : (items.length - 1);
            setCurrentFolderIndex(prevIdx);
            const prevMusic = items[prevIdx]?.music;
            if (prevMusic) {
                handlePlayToggle(prevMusic, true, null, playerAudioType, 'audition');
            }
            return;
        }

        const activeList = currentPlaylist.length > 0 ? currentPlaylist : (filteredMusics.length > 0 ? filteredMusics : musics);
        if (activeList.length > 0) {
            const currentTrackId = currentPlayingIdRef.current || playingId;
            let currentIdx = activeList.findIndex(m => String(m.id) === String(currentTrackId));
            if (currentIdx === -1) currentIdx = queueIndex !== -1 ? queueIndex : 0;

            const prevIdx = (currentIdx - 1 + activeList.length) % activeList.length;
            setQueueIndex(prevIdx);
            if (currentPlaylist.length === 0) setCurrentPlaylist(activeList);
            handlePlayToggle(activeList[prevIdx], true, null, playerAudioType, 'vitrine');
        }
    }, [queueIndex, currentPlaylist, filteredMusics, musics, playingId, handlePlayToggle, playerAudioType, viewingAuditionId, viewingAudition]);

    const handleNextTrack = useCallback(() => {
        const now = performance.now();
        if (now - lastTrackTransitionTimeRef.current < 1000) {
            return;
        }
        lastTrackTransitionTimeRef.current = now;

        const isRepeatCurrent = (repeatTrackId && String(repeatTrackId) === String(currentPlayingIdRef.current || playingId)) || playerRepeatMode === 'one';
        if (isRepeatCurrent) {
            const audio = audioRef.current;
            const currentTrackId = currentPlayingIdRef.current || playingId;
            const activeList = currentPlaylist.length > 0 ? currentPlaylist : (filteredMusics.length > 0 ? filteredMusics : musics);
            const currentTrack = (viewingAudition?.items?.find(i => String(i.music?.id || i.music_id) === String(currentTrackId))?.music)
                                || activeList.find(m => String(m.id) === String(currentTrackId))
                                || playingTrackRef.current;

            if (audio && currentTrack) {
                const isInsideAud = playSourceRef.current === 'audition' && showAuditionModalRef2.current && viewingAuditionIdRef.current !== null;
                const canPlayFull = canUserPlayFullTrack(currentTrack, isInsideAud);
                const effectiveChorusMode = (!canPlayFull && !isInsideAud) ? true : (isInsideAud ? false : isChorusMode);
                const isPreview = isCurrentTrackPreviewRef.current || isCurrentTrackPreview;
                const chorusStart = (effectiveChorusMode && !isInsideAud && !isPreview && !canPlayFull)
                    ? ((playerAudioType === 'prod' || playerAudioType === 'playback'
                        ? currentTrack.chorus_settings?.prod?.start
                        : currentTrack.chorus_settings?.pre?.start) || 0)
                    : 0;

                audio.currentTime = chorusStart;
                audio.volume = userVolumeRef.current;
                setCurrentTime(chorusStart);
                setIsAudioPlaying(true);
                audio.play().catch(e => console.warn("Erro ao reproduzir repeat:", e));
                return;
            }
        }

        if (viewingAuditionId !== null && viewingAudition?.items?.length > 0) {
            const items = viewingAudition.items;
            const currentIdx = items.findIndex(i => String(i.music?.id || i.music_id) === String(currentPlayingIdRef.current || playingId));
            const nextIdx = currentIdx !== -1 ? (currentIdx + 1) % items.length : 0;
            setCurrentFolderIndex(nextIdx);
            const nextMusic = items[nextIdx]?.music;
            if (nextMusic) {
                handlePlayToggle(nextMusic, true, null, playerAudioType, 'audition');
            }
            return;
        }

        const activeList = currentPlaylist.length > 0 ? currentPlaylist : (filteredMusics.length > 0 ? filteredMusics : musics);
        if (activeList.length > 0) {
            const currentTrackId = currentPlayingIdRef.current || playingId;
            let currentIdx = activeList.findIndex(m => String(m.id) === String(currentTrackId));
            if (currentIdx === -1) currentIdx = queueIndex !== -1 ? queueIndex : 0;

            const nextIdx = (currentIdx + 1) % activeList.length;
            setQueueIndex(nextIdx);
            if (currentPlaylist.length === 0) setCurrentPlaylist(activeList);
            handlePlayToggle(activeList[nextIdx], true, null, playerAudioType, 'vitrine');

            // Auto fetch mais se estiver chegando no fim
            if (nextIdx >= activeList.length - 2 && hasMore && !isLoadingMore) {
                fetchMusics(page + 1);
            }
        } else {
            setPlayingId(null);
            currentPlayingIdRef.current = null;
            audioLoadedTrackIdRef.current = null;
            setIsAudioPlaying(false);
        }
    }, [queueIndex, currentPlaylist, filteredMusics, musics, playingId, handlePlayToggle, playerAudioType, viewingAuditionId, viewingAudition, hasMore, isLoadingMore, page, fetchMusics, repeatTrackId, playerRepeatMode, isChorusMode, canUserPlayFullTrack]);

    useEffect(() => {
        handleNextTrackRef.current = handleNextTrack;
    }, [handleNextTrack]);

    // Sincronizar o contexto do player para evitar stale closures nos event listeners
    useEffect(() => {
        playerContextRef.current = {
            musics,
            topMusics,
            filteredMusics,
            viewingAudition,
            viewingAuditionId,
            activeAudition,
            paidMusicsIds,
            isOwner,
            isAuthPromoter,
            isAuthComposer,
            isGuest,
            authUser,
            playerAudioType,
            isChorusMode
        };
    }, [musics, topMusics, filteredMusics, viewingAudition, viewingAuditionId, activeAudition, paidMusicsIds, isOwner, isAuthPromoter, isAuthComposer, isGuest, authUser, playerAudioType, isChorusMode]);

    const sendTelemetryData = useCallback((isComplete = false, isUnloading = false) => {
        if (!playSessionIdRef.current || !currentTelemetryMusicIdRef.current) return;
        
        // Previne que 'pause' sobrescreva o status de completado que enviamos em 'ended'
        if (!isComplete && isCompleteFiredRef.current) return;
        if (isComplete) isCompleteFiredRef.current = true;
        
        let elapsed = 0;
        if (lastPlayTimestampRef.current) {
            elapsed = (performance.now() - lastPlayTimestampRef.current) / 1000;
            accumulatedTimeRef.current += elapsed;
            lastPlayTimestampRef.current = null;
        }
        
        if (accumulatedTimeRef.current > 0) {
            const auditionMode = isChorusMode ? '15s' : '45s';
            const payload = {
                session_uuid: playSessionIdRef.current,
                duration_seconds: accumulatedTimeRef.current,
                is_complete: isComplete,
                audition_mode: auditionMode
            };
            
            const url = `/p/${landpage.slug}/telemetry/${currentTelemetryMusicIdRef.current}`;
            
            if (isUnloading && typeof navigator !== 'undefined' && navigator.sendBeacon) {
                const formData = new FormData();
                formData.append('session_uuid', payload.session_uuid);
                formData.append('duration_seconds', payload.duration_seconds.toString());
                formData.append('is_complete', payload.is_complete ? "1" : "0");
                formData.append('audition_mode', payload.audition_mode);
                navigator.sendBeacon(url, formData);
            } else {
                axios.post(url, payload).catch(() => {});
            }
        }
    }, [landpage.slug, isChorusMode]);

    // Inicialização Única do Áudio
    useEffect(() => {
        audioRef.current = new Audio();
        const audio = audioRef.current;
        audio.preload = 'auto';
        try {
            audio.crossOrigin = 'anonymous';
            audio.setAttribute('playsinline', 'true');
        } catch (_) {}

        // Desbloqueia o AudioContext do Safari no primeiro gesto do usuário
        const unlockAudio = () => {
            if (audioRef.current) {
                try {
                    audioPitchEngine.connect(audioRef.current);
                    audioPitchEngine.resume();
                } catch (_) {}
            }
        };
        window.addEventListener('touchstart', unlockAudio, { once: true, passive: true });
        window.addEventListener('click', unlockAudio, { once: true, passive: true });

        const onTimeUpdate = () => {
            if (isDraggingSeekRef.current) return;
            if (!audioLoadedTrackIdRef.current || audioLoadedTrackIdRef.current !== currentPlayingIdRef.current) {
                return;
            }
            setCurrentTime(audio.currentTime);
            
            // ─── Lógica de Fade In (2s) e Fade Out (3s) Dinâmica ───
            const ctx = playerContextRef.current || {};
            const currentTrackId = currentPlayingIdRef.current;
            if (!currentTrackId) return;

            // Mix Preview Modal has its own audio loop
            if (isMixPreviewPlayingRef.current) {
                return;
            }

            // Inside audition: NEVER apply fade out or 40s limit, and maintain target user volume
            const isAudition = playSourceRef.current === 'audition' || showAuditionModalRef2.current || viewingAuditionIdRef.current !== null || ctx.viewingAuditionId !== null;
            if (isAudition) {
                const userVol = (userVolumeRef.current > 0) ? userVolumeRef.current : 1.0;
                if (audio.muted) audio.muted = false;
                if (audio.volume !== userVol && !audio.paused) {
                    audio.volume = userVol;
                    audioPitchEngine.setVolume(userVol);
                }
                return;
            }

            if (showKaraokeFullscreenRef.current || isPitchBpmModalOpenRef.current) {
                const kVol = Math.max(0, Math.min(1, (playbackVolume ?? 70) / 100));
                if (audio.muted) audio.muted = false;
                if (audio.volume !== kVol && !audio.paused) {
                    audio.volume = kVol;
                    audioPitchEngine.setVolume(kVol);
                }
                return;
            }

            // Outside audition (Vitrine): apply 40s/15s rule and fade out
            const currentTrack = [...(ctx.musics || []), ...(ctx.topMusics || []), ...(ctx.filteredMusics || [])].find(m => m.id === currentTrackId);
            if (!currentTrack) return;

            const effectiveChorusMode = ctx.isChorusMode;
            const isPreview = isCurrentTrackPreviewRef.current;
            const chorusStart = (effectiveChorusMode && !isPreview) ? (
                (ctx.playerAudioType === 'prod' ? currentTrack?.chorus_settings?.prod?.start : 
                 (ctx.playerAudioType === 'playback' ? currentTrack?.chorus_settings?.prod?.start : 
                   currentTrack?.chorus_settings?.pre?.start)) || 0
            ) : 0;
            
            const userVol = userVolumeRef.current;

            const isFullAccess = ctx.isOwner || (ctx.authUser && currentTrack.uploaded_by && String(currentTrack.uploaded_by) === String(ctx.authUser.id));
            if (isFullAccess) {
                // Compositor ou promoter no próprio perfil: SEM FADE IN. Apenas os 3s de Fade Out no fim da faixa
                const dur = audio.duration;
                const isFading = Boolean(dur && isFinite(dur) && dur > 0 && audio.currentTime > dur - 3);
                if (isFading !== isAudioFadingOutRef.current) {
                    isAudioFadingOutRef.current = isFading;
                    setIsAudioFadingOut(isFading);
                }
                if (isFading) {
                    const remaining = Math.max(0, dur - audio.currentTime);
                    const newVol = Math.max(0, Math.min(userVol, (remaining / 3) * userVol));
                    setAppVolume(newVol);
                } else if (!audio.paused) {
                    setAppVolume(userVol);
                }
                return;
            }

            // Usuários na regra dos 15s ou 40s/45s (degustação):
            const limitSeconds = (ctx.isGuest && !ctx.authUser) ? 15 : 40;
            const timeLimit = chorusStart + limitSeconds;
            const elapsed = Math.max(0, audio.currentTime - chorusStart);
            
            const isFading = Boolean(isFinite(timeLimit) && audio.currentTime > timeLimit - 3);
            if (isFading !== isAudioFadingOutRef.current) {
                isAudioFadingOutRef.current = isFading;
                setIsAudioFadingOut(isFading);
            }

            if (isFading) {
                // Aplica 3s de Fade Out nos últimos 3 segundos antes do encerramento da degustação
                const remaining = Math.max(0, timeLimit - audio.currentTime);
                const newVol = Math.max(0, Math.min(userVol, (remaining / 3) * userVol));
                setAppVolume(newVol);
            } else if (elapsed >= 0 && elapsed < 2) {
                // Aplica 2s de Fade In no início da reprodução da degustação (refrão)
                const newVol = Math.max(0, Math.min(userVol, (elapsed / 2) * userVol));
                setAppVolume(newVol);
            } else if (!audio.paused) {
                // Mantém o volume nominal do usuário estável entre o Fade In e o Fade Out
                setAppVolume(userVol);
            }
        };
        const onLoadedMetadata = () => {
            setDuration(audio.duration || 0);
        };

        const onPlay = () => {
            if (!audioLoadedTrackIdRef.current || audioLoadedTrackIdRef.current !== currentPlayingIdRef.current) {
                return;
            }
            audioPitchEngine.connect(audio);
            audioPitchEngine.resume();
            setIsAudioPlaying(true);
            isAudioFadingOutRef.current = false;
            setIsAudioFadingOut(false);

            const isAud = playSourceRef.current === 'audition' || showAuditionModalRef2.current || viewingAuditionIdRef.current !== null;
            if (isAud) {
                const targetVol = (userVolumeRef.current > 0) ? userVolumeRef.current : 1.0;
                userVolumeRef.current = targetVol;
                if (audio.muted) audio.muted = false;
                setAppVolume(targetVol);
            } else if (showKaraokeFullscreenRef.current) {
                const kVol = Math.max(0, Math.min(1, (playbackVolume ?? 70) / 100));
                if (audio.muted) audio.muted = false;
                setAppVolume(kVol);
            } else {
                const ctx = playerContextRef.current || {};
                const currentTrackId = currentPlayingIdRef.current;
                const currentTrack = [...(ctx.musics || []), ...(ctx.topMusics || []), ...(ctx.filteredMusics || [])].find(m => m.id === currentTrackId);
                const isFullAccess = currentTrack && (ctx.isOwner || (ctx.authUser && currentTrack.uploaded_by && String(currentTrack.uploaded_by) === String(ctx.authUser.id)));
                if (isFullAccess) {
                    setAppVolume(userVolumeRef.current > 0 ? userVolumeRef.current : 1.0);
                } else {
                    setAppVolume(0);
                }
            }

            const trackId = currentPlayingIdRef.current;
            if (!playSessionIdRef.current || currentTelemetryMusicIdRef.current !== trackId) {
                // Usa o Browser Session UUID para correlacionar com buscas em /explorar
                playSessionIdRef.current = getBrowserSessionId();
                accumulatedTimeRef.current = 0;
                currentTelemetryMusicIdRef.current = trackId;
                isCompleteFiredRef.current = false;
            }
            lastPlayTimestampRef.current = performance.now();
        };

        const onPause = () => {
            setIsAudioPlaying(false);
            isAudioFadingOutRef.current = false;
            setIsAudioFadingOut(false);
            if (!audioLoadedTrackIdRef.current || audioLoadedTrackIdRef.current !== currentPlayingIdRef.current) {
                return;
            }
            const audio = audioRef.current;
            if (audio && audio.duration && Math.abs(audio.duration - audio.currentTime) < 0.5) {
                return; // Let onEnded handle the telemetry
            }
            sendTelemetryData(false);
        };

        const onEnded = () => {
            const audio = audioRef.current;
            if (!audio) return;
            if (!audioLoadedTrackIdRef.current || audioLoadedTrackIdRef.current !== currentPlayingIdRef.current) {
                return;
            }
            if (audio.seeking) return;

            // Uma faixa só pode terminar de verdade se tiver tocado até o final!
            // Se o áudio estiver no início (currentTime < 2) ou se tiver acabado de iniciar (< 2s de reprodução), descarta como evento espúrio!
            if (audio.currentTime < 2 || (performance.now() - trackPlayStartTimeRef.current < 2000)) {
                return;
            }
            if (audio.duration && audio.currentTime < audio.duration - 0.5) {
                return;
            }

            sendTelemetryData(true);
            if (showKaraokeFullscreenRef.current) {
                if (karaokeStageRef.current === 'singing' && handleFinishKaraokeSongRef.current) {
                    handleFinishKaraokeSongRef.current();
                    return;
                }
                // Se estiver no modo Karaokê mas em estágio idle (ex: teste de tom/playback nas configurações)
                if (audioRef.current) {
                    audioRef.current.pause();
                    audioRef.current.currentTime = 0;
                }
                setIsAudioPlaying(false);
                setCurrentTime(0);
                return;
            }

            const ctx = playerContextRef.current || {};

            // Se for visitante não autenticado e for a primeira prévia/audição:
            // Interrompe a reprodução, exibe o modal de cadastro e NÃO avança para a próxima música.
            // O avanço para a segunda música deve ocorrer exclusivamente quando o visitante fechar o modal.
            if (ctx.isGuest && !ctx.authUser) {
                if (previewLimitCountRef.current === 0) {
                    previewLimitCountRef.current = 1;
                    if (audioRef.current) {
                        audioRef.current.pause();
                    }
                    setIsAudioPlaying(false);
                    setShowUnlockModal(true);
                    return;
                }
            }

            // Se o modal de convite de cadastro ou de login já estiver aberto, não avançar de faixa
            if (showUnlockModalRef.current || showLoginModalRef.current) {
                return;
            }

            if (handleNextTrackRef.current) handleNextTrackRef.current();
        };

        const onBeforeUnload = () => {
            if (lastPlayTimestampRef.current) {
                sendTelemetryData(false, true);
            }
        };
        window.addEventListener('beforeunload', onBeforeUnload);

        audio.addEventListener('timeupdate', onTimeUpdate);
        audio.addEventListener('loadedmetadata', onLoadedMetadata);
        audio.addEventListener('play', onPlay);
        audio.addEventListener('pause', onPause);
        audio.addEventListener('ended', onEnded);

        return () => {
            window.removeEventListener('touchstart', unlockAudio);
            window.removeEventListener('click', unlockAudio);
            window.removeEventListener('beforeunload', onBeforeUnload);
            audio.removeEventListener('timeupdate', onTimeUpdate);
            audio.removeEventListener('loadedmetadata', onLoadedMetadata);
            audio.removeEventListener('play', onPlay);
            audio.removeEventListener('pause', onPause);
            audio.removeEventListener('ended', onEnded);
            audio.pause();
        };
    }, []);

    // Monitorar limite de 15s/40s (Global)
    useEffect(() => {
        const audio = audioRef.current;
        if (!audio || !playingId) return;

        const checkLimit = () => {
            if (isDraggingSeekRef.current) return;
            if (!audioLoadedTrackIdRef.current || audioLoadedTrackIdRef.current !== currentPlayingIdRef.current) {
                return;
            }
            if (!audio || audio.readyState < 2 || audio.seeking) return; // ainda carregando ou buscando, não interferir

            // Bloqueio contra salto prematuro: nenhuma verificação de limite pode disparar nos primeiros 2 segundos de reprodução da nova faixa
            if (performance.now() - trackPlayStartTimeRef.current < 2000) {
                return;
            }

            // Use playerContextRef for always-current values — avoids stale closure
            const ctx = playerContextRef.current || {};
            const currentTrackId = currentPlayingIdRef.current;
            if (!currentTrackId) return;

            // Inside audition player or Karaokê -> Full access, no limit
            const isInsideAudition = showKaraokeFullscreenRef.current || playSourceRef.current === 'audition' || showAuditionModalRef2.current || viewingAuditionIdRef.current !== null || (ctx.viewingAuditionId !== null && ctx.viewingAudition?.status === 'paid');
            if (isInsideAudition) {
                return;
            }

            // Outside audition (Vitrine): Only profile owner or song composer have unlimited playback
            const currentTrack = [...(ctx.musics || []), ...(ctx.topMusics || []), ...(ctx.filteredMusics || [])].find(m => m.id === currentTrackId);
            if (!currentTrack) return;

            // Outside audition (Vitrine): Profile owner (compositor ou promoter no próprio perfil) or song uploader have unlimited playback
            const isFullAccessUser = ctx.isOwner || (ctx.authUser && currentTrack.uploaded_by && String(currentTrack.uploaded_by) === String(ctx.authUser.id));
            if (isFullAccessUser) return;

            const isPreview = isCurrentTrackPreviewRef.current;
            const chorusStart = (ctx.isChorusMode && !isPreview)
                ? getChorusStart(currentTrack, ctx.playerAudioType)
                : 0;
            const limitSeconds = (ctx.isGuest && !ctx.authUser) ? 15 : 40;

            if (audio.currentTime >= chorusStart + limitSeconds) {
                sendTelemetryData(false);
                setAppVolume(0);
                audio.pause();
                try {
                    audio.currentTime = isPreview ? 0 : chorusStart;
                } catch (_) {}
                setIsAudioPlaying(false);

                if (!ctx.authUser) {
                    if (previewLimitCountRef.current === 0) {
                        previewLimitCountRef.current = 1;
                        setShowUnlockModal(true);
                        return;
                    } else if (showUnlockModalRef.current || showLoginModalRef.current) {
                        return;
                    } else {
                        handleNextTrack();
                    }
                } else {
                    handleNextTrack();
                }
            }
        };

        audio.addEventListener('timeupdate', checkLimit);
        return () => audio.removeEventListener('timeupdate', checkLimit);
    }, [playingId, handleNextTrack, sendTelemetryData]);

    useEffect(() => {
        const audio = audioRef.current;
        if (!audio) return;
        const onVolumeChange = () => setUiVolume(audio.volume);
        audio.addEventListener('volumechange', onVolumeChange);
        return () => audio.removeEventListener('volumechange', onVolumeChange);
    }, []);

    // Ao alternar entre Modo Refrão e Modo Completo, a música NÃO deve reiniciar: ela continua exatamente de onde está
    useEffect(() => {
        // Modo Refrão / Completo atualizado — a reprodução atual é preservada de forma contínua
    }, [isChorusMode]);

    const prevAudioModeRef = useRef(playerAudioType);
    useEffect(() => {
        prevAudioModeRef.current = playerAudioType;
    }, [playerAudioType]);

    // ✅ SPOTIFY-STYLE LOOK-AHEAD AUDIO BUFFER ENGINE
    // Não baixa 60 músicas de uma vez. Baixa apenas sob demanda e pré-carrega silenciosamente
    // a PRÓXIMA faixa da fila em segundo plano para transição instantânea sem saturar a rede.
    useEffect(() => {
        let isCancelled = false;

        const bufferNextTrack = async () => {
            const activeList = currentPlaylist && currentPlaylist.length > 0 ? currentPlaylist : (topMusics.length > 0 ? topMusics : musics);
            if (!activeList || activeList.length === 0) return;

            const activeMode = playerAudioType || 'prod';

            // Se nada estiver tocando ainda, prepara suavemente apenas a PRIMEIRA música do catálogo
            let targetMusic = null;
            if (!playingId) {
                targetMusic = activeList[0];
            } else {
                // Se já estiver tocando, localiza a PRÓXIMA música na fila
                const currentIdx = activeList.findIndex(m => m && m.id === playingId);
                if (currentIdx !== -1 && currentIdx + 1 < activeList.length) {
                    targetMusic = activeList[currentIdx + 1];
                }
            }

            if (!targetMusic || !targetMusic.id) return;

            const isInsideAud = showAuditionModalRef2.current && viewingAuditionIdRef.current !== null;
            const canPlayFullTarget = canUserPlayFullTrack(targetMusic, isInsideAud);
            const targetPlayback = getAudioPlaybackData(targetMusic, activeMode, canPlayFullTarget);
            const audioUrl = targetPlayback.audioUrl;
            if (!audioUrl) return;

            const cacheKey = `${targetMusic.id}_${activeMode}_${targetPlayback.isPreview ? 'prev' : 'full'}`;
            if (prefetchedUrlsRef.current[cacheKey]) return;

            try {
                // 1. Tenta recuperar do Cache API persistente (0ms)
                const cached = await getCachedAudioBlobUrl(audioUrl);
                if (cached && !isCancelled) {
                    prefetchedUrlsRef.current[cacheKey] = cached;
                    return;
                }

                // 2. Se não estiver no cache, baixa apenas esta próxima faixa em background
                const newBlob = await cacheAudioBlob(audioUrl);
                if (newBlob && !isCancelled) {
                    prefetchedUrlsRef.current[cacheKey] = newBlob;
                }
            } catch (_) {}
        };

        // Delay de 800ms para priorizar a renderização e o carregamento das capas visíveis
        const timer = setTimeout(() => {
            bufferNextTrack();
        }, 800);

        return () => {
            isCancelled = true;
            clearTimeout(timer);
        };
    }, [playingId, queueIndex, playerAudioType, currentPlaylist]);

    // ✅ DEEP LINKING SYSTEM (Play from URL & Shared Music Links)
    useEffect(() => {
        if (!musics.length && !topMusics.length) return;

        const params = new URLSearchParams(window.location.search);
        const sharedId = params.get('music') || params.get('music_id') || params.get('m') || params.get('play');
        const type = params.get('type');

        if (sharedId && !playingId) {
            const musicId = parseInt(sharedId);
            const allMusics = [...musics, ...topMusics];
            const music = allMusics.find(m => m.id === musicId);
            
            if (music) {
                // Define o modo antes para evitar recarga dupla
                const mode = type === 'playback' ? 'pre' : 'prod';
                setPlayerAudioType(mode);
                setIsDeepLinkLoading(true);
                setViewMode('retro'); // Garante que cai direto na vitrola!

                const timer = setTimeout(() => {
                    handlePlayToggle(music, false, null, mode);
                    setShowPlayerModal(true);
                    setViewMode('retro'); // Garante que abre na vitrola
                    setIsDeepLinkLoading(false);
                    
                    // Tentativa de auto-play suave
                    if (audioRef.current) {
                        audioRef.current.play().catch(() => {
                            // Autoplay pode ser retido pela política do navegador
                        });
                    }

                    // Limpa os parâmetros da URL para manter navegação limpa
                    try {
                        const url = new URL(window.location.href);
                        url.searchParams.delete('music');
                        url.searchParams.delete('music_id');
                        url.searchParams.delete('m');
                        url.searchParams.delete('play');
                        url.searchParams.delete('type');
                        window.history.replaceState({}, '', url.pathname + url.search);
                    } catch (e) {
                        console.warn("Não foi possível limpar a URL:", e);
                    }
                }, 500); // Tempo reduzido para resposta mais rápida ao carregar o link compartilhado
                
                return () => clearTimeout(timer);
            }
        }
    }, [musics, topMusics]); // Removemos playingId da dependência para rodar apenas no load inicial das músicas

    // PREFETCH NEXT IN QUEUE (Prioridade máxima quando o usuário está ouvindo)
    useEffect(() => {
        if (queueIndex === -1 || !currentPlaylist[queueIndex + 1]) return;

        const nextMusic = currentPlaylist[queueIndex + 1];
        const cacheKey = `${nextMusic.id}_${playerAudioType}`;
        if (prefetchedUrlsRef.current[cacheKey]) return;

        const prefetchNext = async () => {
            const audioUrl = playerAudioType === 'prod' 
                ? (nextMusic.audio_file_url || nextMusic.pre_guia_file_url) 
                : (nextMusic.pre_guia_file_url || nextMusic.audio_file_url);
            
            if (!audioUrl) return;

            try {
                const res = await fetch(audioUrl);
                if (res.ok) {
                    const blob = await res.blob();
                    prefetchedUrlsRef.current[cacheKey] = URL.createObjectURL(blob);
                }
            } catch (e) {}
        };

        prefetchNext();
    }, [queueIndex, currentPlaylist, playerAudioType]);

    // Salvar tema escolhido pelo usuário de forma persistente
    useEffect(() => {
        if (typeof window !== 'undefined' && themeKey) {
            localStorage.setItem('theme_global', themeKey);
            localStorage.setItem(`theme_${landpage.slug}`, themeKey);
        }
    }, [themeKey, landpage.slug]);

    // Temas e Atmosferas
    const themeStyles = {
        'royal-standard': {
            name: 'Padrão Royal',
            preview: '#3B82F6',
            wrapperBg: '#0B1220',
            wrapperText: '#E5E7EB',
            cardBg: 'rgba(59, 130, 246, 0.08)',
            cardBorder: 'rgba(59, 130, 246, 0.25)',
            textMuted: '#93C5FD',
            accentText: '#60A5FA',
            accentColor: '#3B82F6',
            baseColor: '#1d4ed8',
            buttonBg: '#3B82F6',
            buttonText: '#FFFFFF',
            gradientStart: 'rgba(59, 130, 246, 0.35)',
            trackBg: '#0A1A3A',
            trackMuted: '#1E3A8A',
            trackActiveBg: '#1D4ED8',
            trackActiveText: '#FFFFFF',
            trackActiveBorder: '#3B82F6',
            progressColor: '#3B82F6',
            trackCounterColor: '#b2d5ff',
            timerBadgeBg: '#043d7e',
            timerBadgeText: '#ffffff'
        },
        'luz-serena': {
            name: 'Luz Serena',
            preview: '#FDE68A',
            wrapperBg: '#fffffd',
            wrapperText: '#374151',
            cardBg: '#ffffffb4',
            cardBorder: 'rgba(253, 230, 138, 0.35)',
            textMuted: '#988444',
            accentText: '#F59E0B',
            accentColor: '#FBBF24',
            baseColor: '#d1ba59',
            buttonBg: '#FBBF24',
            buttonText: '#000000',
            gradientStart: 'rgba(253, 230, 138, 0.4)',
            trackBg: '#FEF3C7',
            trackMuted: '#FDE68A',
            trackActiveBg: '#ffeab2',
            trackActiveText: '#000000',
            trackActiveBorder: '#F59E0B',
            progressColor: '#f59e0d',
            trackCounterColor: '#905d07',
            timerBadgeBg: '#000000',
            timerBadgeText: '#ffffff'
        },
        'energia-indigo': {
            name: 'Energia Índigo',
            preview: '#6366F1',
            wrapperBg: '#0F172A',
            wrapperText: '#E0E7FF',
            cardBg: 'rgba(99, 102, 241, 0.08)',
            cardBorder: 'rgba(99, 102, 241, 0.3)',
            textMuted: '#A5B4FC',
            accentText: '#818CF8',
            accentColor: '#6366F1',
            baseColor: '#4338CA',
            buttonBg: '#6366F1',
            buttonText: '#FFFFFF',
            gradientStart: 'rgba(99, 102, 241, 0.35)',
            trackBg: '#1E1B4B',
            trackMuted: '#3730A3',
            trackActiveBg: '#4338CA',
            trackActiveText: '#FFFFFF',
            trackActiveBorder: '#6366F1',
            progressColor: '#818CF8',
            trackCounterColor: '#818CF8',
            timerBadgeBg: '#1d1a4b',
            timerBadgeText: '#ffffffb9'
        },
        'ouro-minimalista': {
            name: 'Ouro Minimalista',
            preview: '#D4AF37',
            wrapperBg: '#0A0A0A',
            wrapperText: '#FAFAFA',
            cardBg: 'rgba(212, 175, 55, 0.08)',
            cardBorder: 'rgba(212, 175, 55, 0.25)',
            textMuted: '#FDE68A',
            accentText: '#FBBF24',
            accentColor: '#D4AF37',
            baseColor: '#B8962E',
            buttonBg: '#D4AF37',
            buttonText: '#000000',
            gradientStart: 'rgba(212, 175, 55, 0.3)',
            trackBg: '#1C1917',
            trackMuted: '#44403C',
            trackActiveBg: '#D4AF37',
            trackActiveText: '#000000',
            trackActiveBorder: '#FBBF24',
            progressColor: '#B8962E',
            trackCounterColor: '#FBBF24',
            timerBadgeBg: '#735b0e',
            timerBadgeText: '#ffffffd1'
        },
        'esmeralda-noturna': {
            name: 'Esmeralda Noturna',
            preview: '#10B981',
            wrapperBg: '#022C22',
            wrapperText: '#D1FAE5',
            cardBg: 'rgba(16, 185, 129, 0.08)',
            cardBorder: 'rgba(16, 185, 129, 0.25)',
            textMuted: '#6EE7B7',
            accentText: '#34D399',
            accentColor: '#10B981',
            baseColor: '#047857',
            buttonBg: '#10B981',
            buttonText: '#022C22',
            gradientStart: 'rgba(16, 185, 129, 0.3)',
            trackBg: '#064E3B',
            trackMuted: '#065F46',
            trackActiveBg: '#047857',
            trackActiveText: '#D1FAE5',
            trackActiveBorder: '#10B981',
            progressColor: '#34d399',
            trackCounterColor: '#4be9bd',
            timerBadgeBg: '#033528',
            timerBadgeText: '#ffffffb3'
        },
        'rosa-por-do-sol': {
            name: 'Rosa Pôr do Sol',
            preview: '#836469',
            wrapperBg: '#fcbdc6',
            wrapperText: '#fbf1f6',
            cardBg: '#be5967',
            cardBorder: 'rgba(251, 113, 133, 0.25)',
            textMuted: '#FDA4AF',
            accentText: '#ffffff',
            accentColor: '#F43F5E',
            baseColor: '#BE123C',
            buttonBg: '#F43F5E',
            buttonText: '#FFFFFF',
            gradientStart: 'rgba(251, 113, 133, 0.35)',
            trackBg: '#9b5a63',
            trackMuted: '#9F1239',
            trackActiveBg: '#F43F5E',
            trackActiveText: '#FFFFFF',
            trackActiveBorder: '#FB7185',
            progressColor: '#FB7185',
            trackCounterColor: '#FDA4AF',
            timerBadgeBg: '#6d0d0d',
            timerBadgeText: '#fef1f1cd'
        },
        'gelo-nordico': {
            name: 'Gelo Nórdico',
            preview: '#67E8F9',
            wrapperBg: '#ECFEFF',
            wrapperText: '#0F172A',
            cardBg: 'rgba(103, 232, 249, 0.2)',
            cardBorder: 'rgba(103, 232, 249, 0.35)',
            textMuted: '#278695',
            accentText: '#158193',
            accentColor: '#67E8F9',
            baseColor: '#0891B2',
            buttonBg: '#06B6D4',
            buttonText: '#FFFFFF',
            gradientStart: 'rgba(103, 232, 249, 0.4)',
            trackBg: '#CFFAFE',
            trackMuted: '#A5F3FC',
            trackActiveBg: '#06B6D4',
            trackActiveText: '#FFFFFF',
            trackActiveBorder: '#67E8F9',
            progressColor: '#0891B2',
            trackCounterColor: '#007895',
            timerBadgeBg: '#1c7888',
            timerBadgeText: '#ffffff'
        },
        'futuro-neon': {
            name: 'Futuro Neon',
            preview: '#22C55E',
            wrapperBg: '#000000',
            wrapperText: '#ffffff',
            cardBg: 'rgba(255, 255, 255, 0.05)',
            cardBorder: 'rgba(34, 197, 94, 0.2)',
            textMuted: '#86efac',
            accentText: '#4ade80',
            accentColor: '#22C55E',
            baseColor: '#16A34A',
            buttonBg: '#22c55e',
            buttonText: '#000000',
            gradientStart: 'rgba(34, 197, 94, 0.3)',
            trackBg: '#052E16',
            trackMuted: '#14532D',
            trackActiveBg: '#16A34A',
            trackActiveText: '#000000',
            trackActiveBorder: '#4ade80',
            progressColor: '#4ade80',
            trackCounterColor: '#4ade80',
            timerBadgeBg: '#0f6811',
            timerBadgeText: '#ffffffbe'
        },
        'tom-de-terra': {
            name: 'Tom de Terra',
            preview: '#A16207',
            wrapperBg: '#1C1917',
            wrapperText: '#F5F5F4',
            cardBg: 'rgba(161, 98, 7, 0.08)',
            cardBorder: 'rgba(161, 98, 7, 0.25)',
            textMuted: '#D6D3D1',
            accentText: '#CA8A04',
            accentColor: '#A16207',
            baseColor: '#78350F',
            buttonBg: '#A16207',
            buttonText: '#FFFFFF',
            gradientStart: 'rgba(161, 98, 7, 0.35)',
            trackBg: '#292524',
            trackMuted: '#57534E',
            trackActiveBg: '#A16207',
            trackActiveText: '#FFFFFF',
            trackActiveBorder: '#CA8A04',
            progressColor: '#78350F',
            trackCounterColor: '#CA8A04',
            timerBadgeBg: 'rgba(255, 255, 255, 0.1)',
            timerBadgeText: '#ffffff'
        },
        'veludo-real': {
            name: 'Veludo Real',
            preview: '#7C3AED',
            wrapperBg: '#1E1B4B',
            wrapperText: '#EDE9FE',
            cardBg: '#ffffff14',
            cardBorder: 'rgba(124, 58, 237, 0.3)',
            textMuted: '#C4B5FD',
            accentText: '#A78BFA',
            accentColor: '#7C3AED',
            baseColor: '#5B21B6',
            buttonBg: '#7C3AED',
            buttonText: '#FFFFFF',
            gradientStart: '#a071e7',
            trackBg: '#2E1065',
            trackMuted: '#4C1D95',
            trackActiveBg: '#5B21B6',
            trackActiveText: '#FFFFFF',
            trackActiveBorder: '#7C3AED',
            progressColor: '#A78BFA',
            trackCounterColor: '#efeafc',
            timerBadgeBg: 'rgba(255, 255, 255, 0.1)',
            timerBadgeText: '#ffffff'
        }
    };

    const themeKeys = Object.keys(themeStyles);
    const currentThemeIndex = themeKeys.indexOf(themeKey);
    
    // Merge editor values into the current theme if editing
    const currentTheme = useMemo(() => {
        const baseTheme = editorValues && showThemeEditor && themeStyles[themeKey]
            ? { ...themeStyles[themeKey], ...editorValues }
            : (themeStyles[themeKey] || themeStyles['royal-standard'] || Object.values(themeStyles)[0]);

        if (landpage?.is_not_found) {
            if (themeKey === 'gelo-nordico') {
                return {
                    ...baseTheme,
                    wrapperBg: '#0B1220',
                    wrapperText: '#E5E7EB',
                };
            }
            if (themeKey === 'luz-serena') {
                return {
                    ...baseTheme,
                    wrapperBg: '#0A0A0A',
                    wrapperText: '#FAFAFA',
                };
            }
        }

        if (viewingAudition?.status === 'paid') {
            return {
                ...baseTheme,
                wrapperBg: '#0a0a0c',
                wrapperText: '#ffffff',
                backgroundColor: '#0a0a0c',
                accentColor: baseTheme.accentColor || '#00BDAE',
                buttonBg: baseTheme.buttonBg || '#00BDAE'
            };
        }
        return baseTheme;
    }, [editorValues, showThemeEditor, themeKey, themeStyles, viewingAudition?.status, landpage]);

    const isLightTheme = useMemo(() => {
        const bg = currentTheme.wrapperBg?.toLowerCase() || '';
        return bg.includes('fff') || bg.includes('fcbdc6') || bg.includes('ecfeff') || bg.includes('fefbf6') || bg.includes('fdf2f8') || bg.includes('f6f8fa');
    }, [currentTheme.wrapperBg]);

    const getBlinkClass = (field) => focusedField === field ? 'theme-blink-effect' : '';
    const getEditorFlashClass = (field) => editorFlashField === field ? 'editor-field-flash' : '';

    // Direct manipulation: Cmd + Click on element
    useEffect(() => {
        const handleDirectEdit = (e) => {
            if ((e.metaKey || e.ctrlKey) && showThemeEditor) {
                const target = e.target.closest('[data-theme-field]');
                if (target) {
                    const field = target.getAttribute('data-theme-field');
                    e.preventDefault();
                    e.stopPropagation();
                    
                    // Show editor if hidden
                    setShowThemeEditor(true);
                    
                    // Delay to allow panel to open if needed
                    setTimeout(() => {
                        const el = document.getElementById(`editor-field-${field}`);
                        if (el) {
                            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                            setEditorFlashField(field);
                            setTimeout(() => setEditorFlashField(null), 2000);
                            
                            // Try to trigger the color picker click
                            const pickerBtn = el.querySelector('.pro-cp-preview');
                            if (pickerBtn) pickerBtn.click();
                        }
                    }, 100);
                }
            }
        };

        window.addEventListener('click', handleDirectEdit, true);
        return () => window.removeEventListener('click', handleDirectEdit, true);
    }, [showThemeEditor]);

    useEffect(() => {
        if (themeKey) {
            setEditorValues(themeStyles[themeKey]);
        }
    }, [themeKey]);

    const cycleTheme = () => {
        const nextIdx = (currentThemeIndex + 1) % themeKeys.length;
        setThemeKey(themeKeys[nextIdx]);
    };

    const copyToClipboard = (text, title = 'Copiado!') => {
        navigator.clipboard.writeText(text).then(() => {
            Swal.fire({
                toast: true,
                position: 'top-end',
                icon: 'success',
                title: title,
                showConfirmButton: false,
                timer: 2000
            });
        });
    };

    // Infinite Carousel Clones
    const carouselMusics = useMemo(() => {
        if (!topMusics || topMusics.length === 0) return [];
        if (topMusics.length === 1) return topMusics;
        return [topMusics[topMusics.length - 1], ...topMusics, topMusics[0]];
    }, [topMusics]);

    // Suporte a Tecla ESC para fechar modos
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                if (viewMode === 'retro') setViewMode('standard');
                if (showBioModal) setShowBioModal(false);
                if (showLogoModal) setShowLogoModal(false);
                if (showGenresModal) setShowGenresModal(false);
                if (showThemePicker) setShowThemePicker(false);
            } else if (e.code === 'Space') {
                if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName) || e.target.isContentEditable) {
                    return;
                }
                e.preventDefault();
                if (audioRef.current && playingId) {
                    audioRef.current.paused ? audioRef.current.play() : audioRef.current.pause();
                }
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [viewMode, showBioModal, showLogoModal, showGenresModal, showThemePicker, playingId]);

    // Carousel transition logic
    const handleTransitionEnd = () => {
        if (!topMusics || topMusics.length <= 1) return;
        if (currentSlide === carouselMusics.length - 1) {
            setIsTransitioning(false);
            setCurrentSlide(1);
        } else if (currentSlide === 0) {
            setIsTransitioning(false);
            setCurrentSlide(carouselMusics.length - 2);
        }
    };

    useEffect(() => {
        if (!isTransitioning) {
            requestAnimationFrame(() => {
                setIsTransitioning(true);
            });
        }
    }, [isTransitioning]);

    const nextSlide = () => {
        if (!isTransitioning) return;
        setCurrentSlide(prev => prev + 1);
    };

    const prevSlide = () => {
        if (!isTransitioning) return;
        setCurrentSlide(prev => prev - 1);
    };

    // Suporte a Scroll Horizontal
    const handleWheel = (e) => {
        const now = Date.now();
        if (now - lastScrollTime.current < 600) return;
        if (Math.abs(e.deltaX) > 20) {
            if (e.deltaX > 0) nextSlide();
            else prevSlide();
            lastScrollTime.current = now;
        }
    };


    const availableEmotions = globalEmotions || [];

    // Lógica de Gêneros do Compositor via Global Genres
    const genreGroups = useMemo(() => {
        return globalGenres || [];
    }, [globalGenres]);

    const playTop10 = () => {
        const top10 = ensureArray(topMusics).slice(0, 10);
        setCurrentPlaylist(top10);
        setQueueIndex(0);
        handlePlayToggle(top10[0], true);
    };

    const playGenre = (genreName) => {
        setActiveFilter(genreName);
        setShowGenresModal(false);
    };

    const handleShareTrack = async (musicTrack, e) => {
        if (e) {
            e.preventDefault();
            e.stopPropagation();
        }

        const shareUrl = `${window.location.origin}/p/${landpage.slug}?music=${musicTrack.id}`;
        const shareTitle = `${musicTrack.title} — ${user?.name || 'Compositor'}`;
        const shareText = `O seu hit espera por você! Ouça na minha vitrine virtual a música, ${musicTrack.title}.`;

        const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || window.innerWidth < 768;

        if (isMobile && navigator.share) {
            try {
                await navigator.share({
                    title: shareTitle,
                    text: shareText,
                    url: shareUrl,
                });
                return;
            } catch (err) {
                if (err.name === 'AbortError') return;
            }
        }

        try {
            await navigator.clipboard.writeText(shareUrl);
            Swal.fire({
                toast: true,
                position: 'top-end',
                icon: 'success',
                title: 'Link da música copiado!',
                showConfirmButton: false,
                timer: 2500
            });
        } catch (err) {
            const dummy = document.createElement('input');
            document.body.appendChild(dummy);
            dummy.value = shareUrl;
            dummy.select();
            document.execCommand('copy');
            document.body.removeChild(dummy);
            Swal.fire({
                toast: true,
                position: 'top-end',
                icon: 'success',
                title: 'Link da música copiado!',
                showConfirmButton: false,
                timer: 2500
            });
        }
    };

    const handleShareProfile = async (e) => {
        if (e) {
            e.preventDefault();
            e.stopPropagation();
        }

        const shareUrl = `${window.location.origin}/p/${landpage.slug}`;
        const shareTitle = `${user?.name || 'Compositor'} — Vitrine Musical`;
        const shareText = `Agora o meu repertório tá na compositor.top. E o seu hit, só está esperando você!`;

        const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || window.innerWidth < 768;

        if (isMobile && navigator.share) {
            try {
                await navigator.share({
                    title: shareTitle,
                    text: shareText,
                    url: shareUrl,
                });
                return;
            } catch (err) {
                if (err.name === 'AbortError') return;
            }
        }

        try {
            await navigator.clipboard.writeText(shareUrl);
            Swal.fire({
                toast: true,
                position: 'top-end',
                icon: 'success',
                title: 'Link da vitrine copiado!',
                showConfirmButton: false,
                timer: 2500
            });
        } catch (err) {
            const dummy = document.createElement('input');
            document.body.appendChild(dummy);
            dummy.value = shareUrl;
            dummy.select();
            document.execCommand('copy');
            document.body.removeChild(dummy);
            Swal.fire({
                toast: true,
                position: 'top-end',
                icon: 'success',
                title: 'Link da vitrine copiado!',
                showConfirmButton: false,
                timer: 2500
            });
        }
    };

    const toggleWishlist = async (music) => {
        if (!authUser) {
            Swal.fire({
                title: '<span class="music-name-font uppercase tracking-tighter">Login Necessário</span>',
                html: '<p class="text-sm text-slate-400 font-bold uppercase tracking-tight">Efetue login agora para favoritar e organizar seus hits preferidos de forma ilimitada.</p>',
                icon: 'info',
                showCancelButton: true,
                confirmButtonText: 'FAZER LOGIN',
                cancelButtonText: 'CONTINUAR OUVINDO',
                confirmButtonColor: '#ef4444',
                cancelButtonColor: '#475569',
                background: '#0f172a',
                color: '#fff',
                customClass: {
                    popup: 'rounded-[30px] border border-white/10 shadow-2xl',
                    confirmButton: 'rounded-xl font-black px-6 py-3',
                    cancelButton: 'rounded-xl font-black px-6 py-3'
                }
            }).then((result) => {
                if (result.isConfirmed) {
                    setAuthModalView('login');
                    setShowLoginModal(true);
                }
            });
            return;
        }

        try {
            const effectiveWishlistId = String(activeWishlistId).startsWith('local-') 
                ? (wishlists.find(w => !String(w.id).startsWith('local-'))?.id || activeWishlistId)
                : activeWishlistId;

            const targetWishlist = wishlists.find(w => String(w.id) === String(effectiveWishlistId));
            const isCurrentlyFavorited = targetWishlist?.items?.some(i => String(i.music_track_id) === String(music.id) || String(i.music?.id) === String(music.id));
            const willBeAdded = !isCurrentlyFavorited;

            // Feedback visual imediato (Animação)
            if (willBeAdded && window._lastClickPos) {
                triggerFlyingAnimation(window._lastClickPos.x, window._lastClickPos.y, 'favorites', music);
            }

            // Backup do estado para rollback em caso de falha
            const backupWishlists = [...wishlists];

            // Optimistic Update (Atualização visual imediata da lista local)
            setWishlists(prev => prev.map(w => {
                if (String(w.id) === String(effectiveWishlistId)) {
                    const newItems = isCurrentlyFavorited
                        ? w.items.filter(i => String(i.music_track_id) !== String(music.id) && String(i.music?.id) !== String(music.id))
                        : [...w.items, { id: 'temp-'+Date.now(), music_track_id: music.id, music: music }];
                    return { ...w, items: newItems };
                }
                return w;
            }));

            // Pause imediato caso a música esteja tocando e foi removida
            if (!willBeAdded && String(playingId) === String(music.id)) {
                const audio = audioRef.current;
                if (audio && !audio.paused) {
                    audio.pause();
                    setIsAudioPlaying(false);
                }
            }

            // Chamada à API
            const response = await axios.post('/api/wishlist/toggle', {
                wishlist_id: effectiveWishlistId,
                music_track_id: music.id
            });
            
            // Consolidar estado com os dados oficiais do backend (IDs reais)
            const updatedList = response.data.wishlist;
            setWishlists(prev => prev.map(w => String(w.id) === String(updatedList.id) ? updatedList : w));

        } catch (error) {
            console.error('Erro ao toggle wishlist:', error);
            // Reverter estado para o backup original
            if (typeof backupWishlists !== 'undefined') {
                setWishlists(backupWishlists);
            }
            Swal.fire('Erro', 'Não foi possível salvar o favorito.', 'error');
        }
    };

    // RENDER: MOBILE PLAYER
    const renderMobilePlayer = () => (
        <div 
            data-theme-field="wrapperBg"
            className={`relative w-full h-full min-h-full overflow-hidden bg-clip-padding flex flex-col transition-all duration-700 ${getBlinkClass('wrapperBg')}`}
            style={{ backgroundColor: currentTheme?.wrapperBg, color: currentTheme?.wrapperText }}
        >
            <GlobalAppStyles />

            {/* Background Gradient Padrão */}
            <div 
                data-theme-field="gradientStart"
                className={`absolute inset-0 pointer-events-none transition-opacity duration-700 ${enableAnimatedBg ? 'opacity-0' : 'opacity-40'} ${getBlinkClass('gradientStart')}`}
                style={{ backgroundImage: `linear-gradient(to bottom, ${currentTheme?.gradientStart || 'transparent'}, transparent)` }}
            ></div>

            {/* FUNDO PROCEDURAL RANDÔMICO DA VITRINE (Linhas, Outros e Símbolos Musicais) */}
            <VitrineMusicBackground 
                seed={bgPageSeed}
                currentTheme={currentTheme}
                isLightTheme={isLightTheme}
                opacity={enableAnimatedBg ? 0.2 : 1}
                className="absolute inset-0 z-0 pointer-events-none transition-opacity duration-700"
            />

            {/* FUNDO DINÂMICO DA CAPA ANIMADA (Com Fade In 2s e Fade Out 3s idêntico ao áudio) */}
            {enableAnimatedBg && (() => {
                const currentDisplayMusic = (playSource === 'audition' && viewingAudition?.items?.[currentFolderIndex]?.music)
                    || currentPlaylist.find(m => m.id === playingId) 
                    || playingTrackRef.current 
                    || musics?.find(m => m.id === playingId) 
                    || topMusics?.find(m => m.id === playingId)
                    || currentPlaylist?.[0]
                    || musics?.[0]
                    || topMusics?.[0];

                const dynamicCoverUrl = currentDisplayMusic?.cover || currentDisplayMusic?.cover_image_url || user?.photo || landpage?.banner_url || landpage?.logo_url;
                if (!dynamicCoverUrl) return null;
                
                return (
                    <VitrineAnimatedCoverBackground 
                        coverUrl={dynamicCoverUrl}
                        isPlaying={isAudioPlaying}
                        isFadingOut={isAudioFadingOut}
                        isLightTheme={isLightTheme}
                        isLoadingAudio={isLoadingAudio}
                    />
                );
            })()}

            {/* TOP BAR (Ocultada quando a vitrola/retro estiver ativa) */}
            {viewMode !== 'retro' && (
            <header 
                className="relative z-[110] flex items-center justify-between px-3 sm:px-6 bg-white transition-all duration-300"
                style={{ 
                    border: 'none',
                    boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.05)',
                    backgroundColor: '#ffffff',
                    height: '93.69px',
                    paddingTop: '14.97px',
                    paddingBottom: '14.97px',
                    boxSizing: 'border-box'
                }}
            >
                {/* Left Side: Photo/Avatar + Name */}
                <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 h-full">
                    {authUser && !isOwner ? (
                        /* Image 3: Producer visiting composer profile - Two overlapping avatars (56px x 56px) */
                        <div className="flex items-center shrink-0">
                            {/* 1st Avatar: Logged-in Visitor (Producer) */}
                            <div 
                                className="w-[56px] h-[56px] rounded-full border-2 border-white overflow-hidden shadow-sm shrink-0 cursor-pointer bg-white"
                                onClick={() => setShowAmplifiedPhoto(true)}
                                title={authUser.display_name || authUser.nome_artistico || authUser.name}
                            >
                                <UserProfileImage 
                                    user={authUser}
                                    className="w-full h-full object-cover" 
                                    decoding="async"
                                    fetchPriority="high"
                                    loading="eager"
                                    sizes="56px"
                                />
                            </div>
                            {/* 2nd Avatar: Profile Owner */}
                            <div 
                                className="w-[56px] h-[56px] rounded-full border-2 border-white overflow-hidden shadow-sm shrink-0 -ml-5 sm:-ml-5 z-10 cursor-pointer bg-white"
                                onClick={() => setShowBioModal(true)}
                                title={user.name}
                            >
                                <UserProfileImage 
                                    user={user}
                                    className="w-full h-full object-cover" 
                                    decoding="async"
                                    fetchPriority="high"
                                    loading="eager"
                                    sizes="56px"
                                />
                            </div>
                        </div>
                    ) : isOwner ? (
                        /* Compositor Visitando Seu Próprio Perfil: Foto 56px com Badge da Logo .top no canto inferior direito */
                        <div className="relative shrink-0 w-[56px] h-[56px]">
                            {/* Profile Owner Avatar */}
                            <div 
                                className="w-[56px] h-[56px] rounded-full border border-slate-200 overflow-hidden shadow-sm shrink-0 cursor-pointer bg-white"
                                onClick={() => setShowAmplifiedPhoto(true)}
                                title={user.name}
                            >
                                <UserProfileImage 
                                    user={user || authUser}
                                    className="w-full h-full object-cover" 
                                    decoding="async"
                                    fetchPriority="high"
                                    loading="eager"
                                    sizes="56px"
                                />
                            </div>
                            {/* .top Logo Badge no canto inferior direito (1/4 do tamanho da foto: ~28px) */}
                            <div 
                                className="absolute -bottom-1 -right-1 w-[28px] h-[28px] rounded-full bg-black border-2 border-white flex items-center justify-center p-[2px] overflow-hidden shadow-md z-20 cursor-pointer active:scale-95 transition-transform"
                                onClick={(e) => { e.stopPropagation(); setShowLogoModal(true); }}
                                title="CompositorTop"
                            >
                                <AnimatedLogo customLogo={projectLogoIcon} noBorder={true} className="w-full h-full object-contain" />
                            </div>
                        </div>
                    ) : (
                        /* Visitante Não Autenticado -> .top logo badge + Profile Owner Avatar (56px x 56px) */
                        <div className="flex items-center gap-2 shrink-0">
                            {/* .top Logo Badge */}
                            <div 
                                className="w-[56px] h-[56px] rounded-full overflow-hidden shadow-sm border border-slate-100 bg-black flex items-center justify-center cursor-pointer shrink-0 active:scale-95 transition-all"
                                onClick={() => setShowLogoModal(true)}
                            >
                                <AnimatedLogo customLogo={projectLogoIcon} noBorder={true} className="w-full h-full" />
                            </div>
                            {/* Profile Owner Avatar */}
                            <div 
                                className="w-[56px] h-[56px] rounded-full border border-slate-200 overflow-hidden shadow-sm shrink-0 cursor-pointer bg-white"
                                onClick={() => setShowBioModal(true)}
                                title={user.name}
                            >
                                <UserProfileImage 
                                    user={user || authUser}
                                    className="w-full h-full object-cover" 
                                    decoding="async"
                                    fetchPriority="high"
                                    loading="eager"
                                    sizes="56px"
                                />
                            </div>
                        </div>
                    )}

                    {/* Text block: PERFIL DE / NAME */}
                    <div className={`flex flex-col min-w-0 justify-center flex-1 ${
                        shouldShowComposerBadge
                            ? 'max-w-[200px] xs:max-w-[250px] sm:max-w-[300px] md:max-w-[340px] lg:max-w-[420px]'
                            : 'max-w-[140px] xs:max-w-[170px] sm:max-w-[200px] md:max-w-[220px] lg:max-w-[340px]'
                    }`}>
                        <span className="text-[9px] sm:text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none mb-0.5">
                            PERFIL DE
                        </span>
                        <div className="flex items-center gap-1.5 flex-wrap">
                            <span 
                                className="text-[13px] sm:text-[15px] font-black uppercase text-slate-800 break-words leading-[1.15] music-name-font"
                                title={user.name}
                            >
                                {user.name}
                            </span>
                            {shouldShowComposerBadge && (
                                <span 
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] sm:text-[11px] font-black shrink-0 shadow-2xs select-none leading-none border"
                                    style={{
                                        backgroundColor: 'rgb(242 255 243)',
                                        borderColor: 'rgb(42 219 54)',
                                        color: 'rgb(75 122 78)'
                                    }}
                                    title={`${vitrineMusicsCount} ${vitrineMusicsCount === 1 ? 'música na vitrine' : 'músicas na vitrine'}`}
                                >
                                    <i className="fas fa-compact-disc text-[10px] sm:text-[11px]"></i>
                                    <span className="leading-none">{vitrineMusicsCount}</span>
                                </span>
                            )}
                        </div>
                    </div>
                </div>

                {/* Center: Top Bar Brand Logo */}
                {authUser && (
                    <>
                        {/* Mobile: Minimalist .top badge overlapping bottom border (apenas para visitante autenticado/produtor) */}
                        {!isOwner && (
                            <div 
                                className="md:hidden absolute left-1/2 -translate-x-1/2 bottom-0 translate-y-1/2 z-30 cursor-pointer active:scale-95 transition-transform"
                                onClick={() => setShowLogoModal(true)}
                                title="CompositorTop"
                            >
                                <div 
                                    className="w-[37px] h-[37px] rounded-full bg-black border-2 border-white flex items-center justify-center p-[2.5px] overflow-hidden shadow-sm"
                                >
                                    <AnimatedLogo customLogo={projectLogoIcon} noBorder={true} className="w-full h-full" />
                                </div>
                            </div>
                        )}

                        {/* Desktop: Full Animated Logo centralizada vertical e horizontalmente na top bar */}
                        <div 
                            className="hidden md:flex absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 items-center justify-center z-30 select-none"
                            title="Compositor.top"
                        >
                            <FullAnimatedLogo 
                                className="h-7 lg:h-8 w-auto cursor-pointer" 
                                href={null}
                                onClick={() => setShowLogoModal(true)}
                            />
                        </div>
                    </>
                )}

                {/* Right Side: Action 1 (Cadastre-se / Karaokê / Hits) + Action 2 (Tema) */}
                <div className="flex items-center gap-3 sm:gap-4 shrink-0 h-full">
                    {/* Action 1 based on user state */}
                    {!authUser ? (
                        /* Image 1: Visitante Não Autenticado -> CADASTRE-SE */
                        <div 
                            className="flex flex-col items-center justify-between h-full cursor-pointer active:scale-95 transition-all group"
                            onClick={() => {
                                if (audioRef.current) audioRef.current.pause();
                                setIsAudioPlaying(false);
                                setAuthModalView('register');
                                setShowLoginModal(true);
                            }}
                        >
                            <div className="w-[45.75px] h-[45.75px] rounded-full bg-[#7C44DE] flex items-center justify-center text-white shadow-sm border border-purple-400/30 group-hover:scale-105 transition-transform">
                                <i className="fas fa-user-plus text-base text-white"></i>
                            </div>
                            <span 
                                className="text-[9px] font-black uppercase tracking-wider text-slate-800 text-center whitespace-nowrap pointer-events-none leading-none"
                                style={{ marginTop: '9px', height: '9px', lineHeight: '9px' }}
                            >
                                CADASTRE-SE
                            </span>
                        </div>
                    ) : isOwner ? null : canUserLicense ? (
                        /* Image 3: Produtor Musical / Cantor -> HITS */
                        <div 
                            id="header-sacola"
                            className="relative flex flex-col items-center justify-between h-full cursor-pointer active:scale-95 transition-all group/sacolaheader"
                            onClick={() => {
                                if (user?.is_blocked) return;
                                if (sacola.length === 0) {
                                    Swal.fire({
                                        title: 'Sua sacola está vazia! 🎵',
                                        html: '<p style="color:#64748b;font-size:14px;">Você ainda não escolheu nenhum hit para licenciar.<br><strong style="color:#1e293b;">Explore o catálogo e adicione os hits que você quer trabalhar!</strong></p>',
                                        icon: 'info',
                                        confirmButtonText: 'Ok',
                                        confirmButtonColor: '#6366f1',
                                        customClass: {
                                            popup: 'rounded-[32px]',
                                            title: 'font-black text-slate-800',
                                            confirmButton: 'rounded-full px-8 py-3 uppercase tracking-widest text-[11px] font-black'
                                        }
                                    });
                                    return;
                                }
                                setShowSacolaModal(true);
                            }}
                        >
                            {luckyDiscount > 0 && luckyExpiry > 0 && (
                                <div className="absolute -left-20 top-1/2 -translate-y-1/2 bg-white/90 backdrop-blur-sm px-2 py-0.5 rounded-full shadow-sm border border-red-100 flex items-center gap-1.5 animate-in slide-in-from-right duration-500">
                                    <i className="fas fa-clock text-red-500 text-[8px] animate-pulse"></i>
                                    <div className="text-[9px]">
                                        <LuckyMiniTimer expiry={luckyExpiry} onExpire={() => setLuckyDiscount(0)} />
                                    </div>
                                </div>
                            )}
                            <div className="relative w-[45.75px] h-[45.75px] flex items-center justify-center group-hover/sacolaheader:scale-105 transition-transform">
                                <IconSacolaHits 
                                    className="w-full h-full object-contain transition-colors duration-300" 
                                    style={{ color: sacola.length > 0 ? '#AD824D' : '#DCDCDC' }} 
                                />
                                {sacola.length > 0 && (
                                    <span className="absolute -top-1.5 -right-2.5 min-w-[20px] h-[20px] px-1 rounded-full bg-[#1ed760] text-white text-[9px] font-black flex items-center justify-center shadow-lg border-2 border-white z-10 animate-in zoom-in duration-300">
                                        <div className="absolute inset-0 rounded-full animate-radar-slow opacity-70 bg-emerald-400 pointer-events-none"></div>
                                        <div className="absolute inset-0 rounded-full animate-radar-fast opacity-40 bg-emerald-300 pointer-events-none"></div>
                                        <span className="relative z-10">{sacola.length}</span>
                                    </span>
                                )}
                            </div>
                            <span 
                                className="text-[9px] font-black uppercase tracking-widest text-center whitespace-nowrap pointer-events-none transition-colors duration-300 leading-none" 
                                style={{ marginTop: '9px', height: '9px', lineHeight: '9px', color: sacola.length > 0 ? '#AD824D' : '#DCDCDC' }}
                            >
                                HITS
                            </span>
                        </div>
                    ) : null}

                    {/* Action 2: TEMA Button (Sem padding branco, ícone no tamanho total) */}
                    <div 
                        className="flex flex-col items-center justify-between h-full cursor-pointer active:scale-95 transition-all group"
                        onClick={() => setShowThemePicker(true)}
                    >
                        <div className="w-[45.75px] h-[45.75px] rounded-full flex items-center justify-center overflow-hidden shadow-sm group-hover:scale-105 transition-transform">
                            <IconTema className="w-full h-full object-contain" />
                        </div>
                        <span 
                            className="text-[9px] font-black uppercase tracking-wider text-slate-800 text-center whitespace-nowrap pointer-events-none leading-none"
                            style={{ marginTop: '9px', height: '9px', lineHeight: '9px' }}
                        >
                            TEMA
                        </span>
                    </div>
                </div>
            </header>
            )}

            {/* ROW 1: WELCOME MESSAGE (ONLY VISIBLE FOR GUEST VISITORS !authUser) */}
            {viewMode !== 'retro' && !authUser && !user?.is_blocked && (
                <div className="w-full px-2 sm:px-3 pt-2 pb-1 flex justify-center z-[105] relative">
                    <div className="w-full max-w-[360px] sm:max-w-[400px] py-2 px-4 rounded-full bg-slate-900/30 border border-white/10 backdrop-blur-md text-center shadow-sm">
                        <p className="text-[11px] sm:text-xs font-medium text-white/90 leading-snug">
                            Bem-vindo(a) a minha vitrine musical! Seu hit abaixo 🤗!
                        </p>
                    </div>
                </div>
            )}

            {/* ROW 2: CONTROLES DE ÁUDIO, FUNDO E COMPARTILHAMENTO */}
            {viewMode !== 'retro' && !user?.is_blocked && (
                <div className={`w-full max-w-[360px] sm:max-w-[400px] mx-auto flex items-center justify-between gap-1 xs:gap-1.5 sm:gap-2 px-2 sm:px-3 pb-[9px] z-[105] relative ${(authUser && !isOwner) ? 'mt-[28.5px] mb-0' : 'mt-2 mb-0'}`}>
                    {/* Toggle: Pré-guia / Guia */}
                    <div 
                        className="flex shrink-0 items-center gap-0.5 sm:gap-1 p-0.5 sm:p-1 rounded-full border shadow-inner backdrop-blur-md"
                        style={{ 
                            borderColor: isLightTheme ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.08)',
                            backgroundColor: isLightTheme ? 'rgba(0,0,0,0.04)' : 'rgba(0,0,0,0.3)'
                        }}
                    >
                        <button 
                            type="button"
                            onClick={() => handleAudioTypeChange('pre')}
                            className={`px-2 xs:px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-full text-[7.5px] xs:text-[8px] sm:text-[9px] font-black uppercase tracking-wider transition-all flex items-center gap-1 sm:gap-1.5 cursor-pointer ${playerAudioType === 'pre' ? 'bg-[#3b82f6] text-white shadow-md' : 'text-white/60 hover:text-white'}`}
                            style={{
                                backgroundColor: playerAudioType === 'pre' 
                                    ? (currentTheme.buttonBg || currentTheme.accentColor || '#3b82f6') 
                                    : 'transparent',
                                color: playerAudioType === 'pre' 
                                    ? (currentTheme.buttonText || '#ffffff') 
                                    : (isLightTheme ? 'rgba(15, 23, 42, 0.6)' : 'rgba(255, 255, 255, 0.6)')
                            }}
                        >
                            <i className="fas fa-microphone-alt text-[8px] sm:text-[10px]"></i>
                            <span>PRÉ-GUIA</span>
                        </button>
                        <button 
                            type="button"
                            onClick={() => handleAudioTypeChange('prod')}
                            className={`px-2 xs:px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-full text-[7.5px] xs:text-[8px] sm:text-[9px] font-black uppercase tracking-wider transition-all flex items-center gap-1 sm:gap-1.5 cursor-pointer ${playerAudioType === 'prod' ? 'bg-[#3b82f6] text-white shadow-md' : 'text-white/60 hover:text-white'}`}
                            style={{
                                backgroundColor: playerAudioType === 'prod' 
                                    ? (currentTheme.buttonBg || currentTheme.accentColor || '#3b82f6') 
                                    : 'transparent',
                                color: playerAudioType === 'prod' 
                                    ? (currentTheme.buttonText || '#ffffff') 
                                    : (isLightTheme ? 'rgba(15, 23, 42, 0.6)' : 'rgba(255, 255, 255, 0.6)')
                            }}
                        >
                            <i className="fas fa-compact-disc text-[8px] sm:text-[10px]"></i>
                            <span>
                                <span className="sm:hidden">GUIA</span>
                                <span className="hidden sm:inline">GUIA PRODUZIDA</span>
                            </span>
                        </button>
                    </div>

                    {/* Ações: Fundo, Compartilhar, Tela Cheia, Modo Grade/Lista */}
                    <div className="flex shrink-0 items-center gap-1 xs:gap-1.5 sm:gap-2">
                        {/* Botão: Fundo com Capa Animada (Apenas Ícone) */}
                        <button 
                            type="button"
                            onClick={() => setEnableAnimatedBg(prev => {
                                const next = !prev;
                                localStorage.setItem('vitrine_enable_animated_bg', String(next));
                                return next;
                            })}
                            className="w-7 h-7 sm:w-9 sm:h-9 rounded-full flex items-center justify-center transition-all duration-300 hover:scale-110 active:scale-95 shadow-md shrink-0 cursor-pointer border border-white/10"
                            title={enableAnimatedBg ? "Desativar capa animada de fundo" : "Ativar capa animada de fundo"}
                            style={{
                                backgroundColor: enableAnimatedBg 
                                    ? (currentTheme.buttonBg || currentTheme.accentColor || '#3b82f6') 
                                    : (isLightTheme ? 'rgba(0, 0, 0, 0.06)' : 'rgba(0, 0, 0, 0.3)'),
                                color: enableAnimatedBg 
                                    ? (currentTheme.buttonText || '#ffffff') 
                                    : (isLightTheme ? 'rgba(15, 23, 42, 0.7)' : 'rgba(255, 255, 255, 0.8)')
                            }}
                        >
                            <i className={`fas fa-image text-[10px] sm:text-xs ${enableAnimatedBg ? 'text-white' : (isLightTheme ? 'text-slate-700' : 'text-white/60')}`}></i>
                        </button>

                        {/* Botão de Compartilhar Vitrine */}
                        <button
                            type="button"
                            onClick={handleShareProfile}
                            className="w-7 h-7 sm:w-9 sm:h-9 rounded-full flex items-center justify-center transition-all duration-300 hover:scale-110 active:scale-95 shadow-md shrink-0 cursor-pointer border border-white/10"
                            style={{
                                backgroundColor: isLightTheme ? 'rgba(0, 0, 0, 0.06)' : 'rgba(0, 0, 0, 0.3)',
                                color: isLightTheme ? 'rgba(15, 23, 42, 0.7)' : 'rgba(255, 255, 255, 0.8)'
                            }}
                            title="Compartilhar vitrine do compositor"
                        >
                            <i className="fas fa-share-nodes text-[10px] sm:text-xs"></i>
                        </button>

                        {/* Botão de Instalar Vitrine Virtual */}
                        {canInstall && (
                            <button
                                type="button"
                                onClick={() => setIsPwaModalOpen(true)}
                                className="w-7 h-7 sm:w-9 sm:h-9 rounded-full flex items-center justify-center transition-all duration-300 hover:scale-110 active:scale-95 shadow-md shrink-0 cursor-pointer border border-purple-500/40 relative group"
                                style={{
                                    backgroundColor: isLightTheme ? 'rgba(116, 75, 212, 0.12)' : 'rgba(116, 75, 212, 0.35)',
                                    color: isLightTheme ? '#744BD4' : '#c084fc'
                                }}
                                title="Instalar Vitrine Virtual no celular"
                            >
                                <i className="fas fa-mobile-screen-button text-[10px] sm:text-xs"></i>
                                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-pink-500 rounded-full animate-pulse"></span>
                            </button>
                        )}

                        {/* Botão de Modo Tela Cheia */}
                        {!isStandalone && (
                            <button
                                type="button"
                                onClick={toggleFullscreen}
                                className="w-7 h-7 sm:w-9 sm:h-9 rounded-full flex items-center justify-center transition-all duration-300 hover:scale-110 active:scale-95 shadow-md shrink-0 cursor-pointer border border-white/10 hide-in-standalone"
                                style={{
                                    backgroundColor: isLightTheme ? 'rgba(0, 0, 0, 0.06)' : 'rgba(0, 0, 0, 0.3)',
                                    color: isLightTheme ? 'rgba(15, 23, 42, 0.7)' : 'rgba(255, 255, 255, 0.8)'
                                }}
                                title={isFullscreen ? "Sair da Tela Cheia" : "Ativar Modo Tela Cheia"}
                            >
                                <i className={`fas ${isFullscreen ? 'fa-compress' : 'fa-expand'} text-[10px] sm:text-xs`}></i>
                            </button>
                        )}

                        {/* Separador */}
                        <div className="w-px h-4 sm:h-5 opacity-20 shrink-0" style={{ backgroundColor: isLightTheme ? '#000' : '#fff' }} />

                        {/* Botão de Alternar Lista / Grade */}
                        <button
                            type="button"
                            onClick={() => handleCatalogLayoutChange(catalogLayout === 'grid' ? 'list' : 'grid')}
                            className="w-7 h-7 sm:w-9 sm:h-9 rounded-full flex items-center justify-center transition-all duration-300 hover:scale-110 active:scale-95 shadow-md shrink-0 cursor-pointer border border-white/10"
                            style={{
                                backgroundColor: catalogLayout === 'grid' 
                                    ? (currentTheme.buttonBg || currentTheme.accentColor || '#3b82f6') 
                                    : (isLightTheme ? 'rgba(0, 0, 0, 0.06)' : 'rgba(0, 0, 0, 0.3)'),
                                color: catalogLayout === 'grid' 
                                    ? (currentTheme.buttonText || '#ffffff') 
                                    : (isLightTheme ? 'rgba(15, 23, 42, 0.7)' : 'rgba(255, 255, 255, 0.8)')
                            }}
                            title={catalogLayout === 'grid' ? "Alternar para Modo Lista" : "Alternar para Modo Grade"}
                        >
                            <i className={`fas ${catalogLayout === 'grid' ? 'fa-list-ul' : 'fa-th-large'} text-[10px] sm:text-xs`}></i>
                        </button>
                    </div>
                </div>
            )}

            {/* MAIN AREA: STANDARD VIEW (Apenas quando não estiver no modo vitrola/retro) */}
            {viewMode !== 'retro' && (
            <main 
                ref={mainScrollRef}
                className="flex-1 relative z-10 overflow-y-auto no-scrollbar px-[20px] pb-[20px] pt-0 sm:px-6 sm:pb-6 sm:pt-0"
                onScroll={(e) => {
                    const { scrollTop, scrollHeight, clientHeight } = e.target;
                    if (scrollHeight - scrollTop <= clientHeight * 1.5) {
                        if (hasMore && !isLoadingMore) {
                            fetchMusics(page + 1);
                        }
                    }
                }}
            >
                {/* STANDARD VIEW: LIST FOCUS */}
                <div className={user?.is_blocked ? 'flex flex-col items-center justify-center min-h-[65vh] w-full' : (catalogLayout === 'grid' ? 'pb-32' : 'space-y-4 pb-32 pt-2')}>

                        {/* BANNER HERO SLIDER DO PROJETO */}
                        {isProject && projectBanners.length > 0 && !user?.is_blocked && (
                            <div className="relative w-full rounded-3xl overflow-hidden shadow-2xl mb-4 border border-white/10 group min-h-[140px] sm:min-h-[200px] flex items-center">
                                {projectBanners.map((bannerUrl, idx) => (
                                    <div
                                        key={idx}
                                        className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
                                            idx === projectSlideIndex ? 'opacity-100' : 'opacity-0 pointer-events-none'
                                        }`}
                                    >
                                        <img
                                            src={bannerUrl}
                                            alt={`Banner Projeto ${idx + 1}`}
                                            className="w-full h-full object-cover transform scale-100 group-hover:scale-105 transition-transform duration-10000 ease-out"
                                        />
                                    </div>
                                ))}

                                {/* Overlay configurável do projeto */}
                                <div
                                    className="absolute inset-0 pointer-events-none transition-all z-[1]"
                                    style={{
                                        backgroundColor: projectData?.banner_overlay_color || '#000000',
                                        opacity: (projectData?.banner_overlay_opacity ?? 40) / 100
                                    }}
                                />

                                {/* Gradiente sutil para leitura */}
                                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent z-[2]" />

                                {/* Informações Institucionais do Projeto sobrepostas */}
                                <div className="relative z-[3] p-5 sm:p-7 w-full flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4">
                                    <div className="space-y-1.5 max-w-xl">
                                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-white/20 text-white backdrop-blur-md border border-white/20 shadow-sm">
                                            <i className="fas fa-sparkles text-amber-400"></i>
                                            Vitrine Oficial do Projeto
                                        </span>
                                        <h3 className="text-xl sm:text-3xl font-black text-white leading-tight drop-shadow-md">
                                            {projectData?.hero_title || projectData?.name}
                                        </h3>
                                        {(projectData?.hero_subtitle || projectData?.description) && (
                                            <p className="text-xs sm:text-sm text-white/90 font-medium line-clamp-2 drop-shadow-sm">
                                                {projectData?.hero_subtitle || projectData?.description}
                                            </p>
                                        )}
                                    </div>

                                    {/* Dots indicadores caso haja múltiplos banners */}
                                    {projectBanners.length > 1 && (
                                        <div className="flex items-center gap-1.5 self-center sm:self-end bg-black/40 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/10">
                                            {projectBanners.map((_, idx) => (
                                                <button
                                                    key={idx}
                                                    type="button"
                                                    onClick={() => setProjectSlideIndex(idx)}
                                                    className={`h-1.5 rounded-full transition-all ${
                                                        idx === projectSlideIndex ? 'w-5 bg-white' : 'w-1.5 bg-white/40'
                                                    }`}
                                                />
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* ── CHIPS DE FILTROS ATIVOS E CONTROLES DE ÁUDIO ─────────────────────── */}
                        {user?.is_blocked ? (
                            <div className="w-full py-12 px-6 flex flex-col items-center text-center space-y-6 select-none my-4">
                                <div className="relative">
                                    <img src="/images/usuario-bloqueado.svg" alt="Bloqueado" style={{ width: '406px', height: 'auto' }} className="object-contain" />
                                </div>
                                <div className="space-y-3 max-w-md">
                                    <h3 className="text-lg md:text-xl font-black text-white leading-tight">
                                        Perfil de compositor não encontrado ou momentaneamente indisponível.
                                    </h3>
                                    <p className="text-[11px] md:text-xs text-slate-400 font-semibold leading-relaxed">
                                        O compositor que você está tentando acessar não existe, foi removido da plataforma ou está temporariamente indisponível.
                                    </p>
                                </div>
                                <div className="w-full max-w-sm bg-[#002722]/50 border border-[#053d35]/30 rounded-2xl p-4 flex items-center gap-3 text-left mx-auto">
                                    <div className="w-8 h-8 rounded-full bg-[#003830] flex items-center justify-center text-emerald-400 flex-shrink-0">
                                        <i className="fas fa-headphones text-sm"></i>
                                    </div>
                                    <div className="text-[10px] leading-snug">
                                        <p className="text-white font-bold">Verifique o link ou tente novamente mais tarde.</p>
                                        <p className="text-slate-400 font-semibold mt-0.5">Se o problema persistir, entre em contato com o suporte.</p>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <>
                                {hasActiveSearch && (
                                    <div
                                        className="rounded-2xl px-4 py-3 flex flex-wrap items-center gap-2 w-full mb-4"
                                        style={{ backgroundColor: currentTheme.trackBg, border: `1px solid ${currentTheme.cardBorder}` }}
                                    >
                                        <span className="text-xs font-semibold mr-1" style={{ color: currentTheme.textMuted }}>
                                            {filteredMusics.length} {filteredMusics.length === 1 ? 'música encontrada' : 'músicas encontradas'}
                                        </span>
                                        {(Array.isArray(appliedFilters.genre) ? appliedFilters.genre : []).map(g => (
                                            <span
                                                key={g}
                                                className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full font-semibold transition-all"
                                                style={{
                                                    background: `${currentTheme.accentColor}22`,
                                                    color: currentTheme.accentText || currentTheme.textPrimary,
                                                    border: `1px solid ${currentTheme.accentColor}44`,
                                                }}
                                            >
                                                <span>{g}</span>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        const nextGenres = (appliedFilters.genre || []).filter(x => x !== g);
                                                        executeSearchWithFilters({ ...appliedFilters, genre: nextGenres });
                                                    }}
                                                    className="ml-0.5 opacity-60 hover:opacity-100 cursor-pointer"
                                                    title={`Remover filtro ${g}`}
                                                >
                                                    ×
                                                </button>
                                            </span>
                                        ))}
                                        {appliedFilters.duration && (
                                            <span className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full font-semibold" style={{ background: `${currentTheme.accentColor}22`, color: currentTheme.accentText || currentTheme.textPrimary, border: `1px solid ${currentTheme.accentColor}44` }}>
                                                Duração: {appliedFilters.duration === 'short' ? '< 60s' : appliedFilters.duration === 'medium' ? '60 a 90s' : '> 90s'}
                                                <button onClick={() => executeSearchWithFilters({ ...appliedFilters, duration: '' })} className="ml-0.5 opacity-60 hover:opacity-100 cursor-pointer">×</button>
                                            </span>
                                        )}
                                        {appliedFilters.mood && typeof appliedFilters.mood === 'object' && Object.values(appliedFilters.mood).some(v => v > 0) && (
                                            <span className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full font-semibold" style={{ background: `${currentTheme.accentColor}22`, color: currentTheme.accentText || currentTheme.textPrimary, border: `1px solid ${currentTheme.accentColor}44` }}>
                                                Mood: {Object.values(appliedFilters.mood).filter(v => v > 0).length} ativos
                                                <button onClick={() => executeSearchWithFilters({ ...appliedFilters, mood: EMPTY_SEARCH_FILTERS.mood })} className="ml-0.5 opacity-60 hover:opacity-100 cursor-pointer">×</button>
                                            </span>
                                        )}
                                        {appliedFilters.energy && (
                                            <span className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full font-semibold" style={{ background: `${currentTheme.accentColor}22`, color: currentTheme.accentText || currentTheme.textPrimary, border: `1px solid ${currentTheme.accentColor}44` }}>
                                                Energia: {appliedFilters.energy}
                                                <button onClick={() => executeSearchWithFilters({ ...appliedFilters, energy: '' })} className="ml-0.5 opacity-60 hover:opacity-100 cursor-pointer">×</button>
                                            </span>
                                        )}
                                        {(Array.isArray(appliedFilters.vocal) ? appliedFilters.vocal : []).map(v => (
                                            <span key={v} className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full font-semibold" style={{ background: `${currentTheme.accentColor}22`, color: currentTheme.accentText || currentTheme.textPrimary, border: `1px solid ${currentTheme.accentColor}44` }}>
                                                Voz: {v}
                                                <button onClick={() => executeSearchWithFilters({ ...appliedFilters, vocal: (appliedFilters.vocal || []).filter(x => x !== v) })} className="ml-0.5 opacity-60 hover:opacity-100 cursor-pointer">×</button>
                                            </span>
                                        ))}
                                        {appliedFilters.licensing && (
                                            <span className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full font-semibold" style={{ background: `${currentTheme.accentColor}22`, color: currentTheme.accentText || currentTheme.textPrimary, border: `1px solid ${currentTheme.accentColor}44` }}>
                                                {appliedFilters.licensing === 'virgin' ? 'Nunca Licenciadas' : 'Já Licenciadas'}
                                                <button onClick={() => executeSearchWithFilters({ ...appliedFilters, licensing: '' })} className="ml-0.5 opacity-60 hover:opacity-100 cursor-pointer">×</button>
                                            </span>
                                        )}
                                        <button
                                            onClick={handleClearSearch}
                                            className="text-xs font-bold ml-auto cursor-pointer"
                                            style={{ color: currentTheme.accentColor }}
                                        >
                                            Limpar tudo
                                        </button>
                                    </div>
                                )}

                        {musics.length === 0 && !isLoadingMore && (
                            <div className="py-16 text-center w-full">
                                <div className="w-16 h-16 rounded-full bg-white/10 flex items-center justify-center mx-auto mb-3">
                                    <i className="fas fa-compact-disc text-3xl opacity-40 text-white"></i>
                                </div>
                                <p className="text-sm font-bold text-white/70">Nenhuma música encontrada no catálogo.</p>
                            </div>
                        )}

                        {catalogLayout === 'grid' ? (
                            <div className="flex flex-col w-full relative">
                                {/* PARTE SUPERIOR QUE MOSTRA A CAPA E TOCA A MÚSICA CORRENTE */}
                                {gridActiveMusic && (
                                    <div 
                                        ref={stickyPlayerRef}
                                        className="sticky top-0 z-30 pt-[9px] pb-3 mb-3 flex flex-col items-center w-full rounded-[20px]"
                                        style={{
                                            backgroundColor: 'rgb(15 23 42 / 0%)',
                                            backdropFilter: 'blur(7px)',
                                            WebkitBackdropFilter: 'blur(7px)',
                                            borderRadius: '20px',
                                        }}
                                    >
                                        {/* Mockup de Vinil Superior */}
                                        <div 
                                            className={`vinyl-mockup-root-grid group/vinyl cursor-pointer relative overflow-visible flex items-center justify-center my-1 ${
                                                isTopPlayerActive ? 'is-playing' : ''
                                            }`}
                                            style={{ width: '100%', maxWidth: '280px' }}
                                            onClick={(e) => {
                                                if (e.target.closest('button')) return;
                                                const activeIdx = filteredMusics.findIndex(m => m.id === gridActiveMusic.id);
                                                setQueueIndex(activeIdx >= 0 ? activeIdx : 0);
                                                handlePlayToggle(gridActiveMusic, false, null, null, 'vitrine');
                                            }}
                                        >
                                            {/* Disco de Vinil Original */}
                                            <div className="vinyl-disc-wrapper z-10 [--disc-offset:30px] group-hover/vinyl:[--disc-offset:50px]">
                                                <div className="relative w-full h-full drop-shadow-2xl">
                                                    <img 
                                                        src="/images/disco-vinil.svg" 
                                                        className="w-full h-full object-contain pointer-events-none select-none" 
                                                        alt="Vinyl" 
                                                    />
                                                    
                                                    {/* Selo Central (Label) - SVG */}
                                                    <div className="vinyl-label">
                                                        <svg viewBox="0 0 100 100" className="w-full h-full select-none" preserveAspectRatio="xMidYMid meet">
                                                            <g transform="rotate(90 50 50)">
                                                                <circle cx="50" cy="50" r="50" fill="white" />
                                                                <text 
                                                                    x="50" 
                                                                    y="22" 
                                                                    textAnchor="middle" 
                                                                    fontSize="7.5" 
                                                                    fontWeight="900" 
                                                                    fill="black" 
                                                                    fontFamily="Inter, sans-serif"
                                                                    className="uppercase"
                                                                >
                                                                    {gridActiveMusic.title?.length > 18 ? gridActiveMusic.title.substring(0, 18) + '...' : (gridActiveMusic.title || 'Música')}
                                                                </text>
                                                                <text 
                                                                    x="50" 
                                                                    y="30" 
                                                                    textAnchor="middle" 
                                                                    fontSize="5.5" 
                                                                    fontWeight="700" 
                                                                    fill="#94a3b8" 
                                                                    fontFamily="Inter, sans-serif"
                                                                    className="uppercase"
                                                                >
                                                                    {topGenreText.length > 20 ? topGenreText.substring(0, 20) + '...' : topGenreText}
                                                                </text>
                                                                <circle cx="50" cy="50" r="4" fill="#f1f5f9" stroke="#e2e8f0" strokeWidth="0.5" />
                                                                <image 
                                                                    href="/images/logocompositortop.svg" 
                                                                    x="25" 
                                                                    y="58" 
                                                                    width="50" 
                                                                    height="15" 
                                                                    opacity="0.8"
                                                                />
                                                            </g>
                                                        </svg>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Capa / Sleeve */}
                                            <div className="vinyl-sleeve z-20 transform -translate-x-[20px] transition-all duration-700 ease-out group-hover/vinyl:-translate-x-[35px]">
                                                <div 
                                                    className="vinyl-sleeve-inner aspect-square shadow-xl relative overflow-hidden" 
                                                    style={{ borderRadius: '4px', border: '0.3px solid #ffffff73', backgroundColor: '#0f172a' }}
                                                >
                                                    {/* Top Progress Bar */}
                                                    {isTopPlayerPlaying && (
                                                        <div className="absolute top-0 left-0 right-0 h-[3px] bg-slate-100/50 z-50 overflow-hidden pointer-events-none">
                                                            <div 
                                                                className="h-full bg-gradient-to-r from-[#1bcc00] to-[#22ff00] transition-all duration-300 ease-linear"
                                                                style={{ width: `${duration > 0 ? (currentTime / duration) * 100 : 0}%` }}
                                                            />
                                                        </div>
                                                    )}

                                                    {/* Cover Image */}
                                                    {gridActiveMusic.cover_image_url || gridActiveMusic.cover_image || user?.photo ? (
                                                        <div className="relative w-full h-full bg-slate-900">
                                                            <MusicCoverImage 
                                                                track={gridActiveMusic}
                                                                fallbackSrc={user?.photo || '/images/user-music.svg'}
                                                                className="w-full h-full object-cover" 
                                                                alt={gridActiveMusic.title || "Cover"} 
                                                                sizes="(max-width: 768px) 100vw, 400px" 
                                                                loading="lazy"
                                                            />
                                                        </div>
                                                    ) : (
                                                        <div className="w-full h-full bg-gradient-to-br from-indigo-900 to-slate-900 flex items-center justify-center text-white/40">
                                                            <i className="fas fa-compact-disc text-6xl opacity-30"></i>
                                                        </div>
                                                    )}

                                                    {/* Top Left: Botão Karaokê e Badges */}
                                                    <div className="absolute top-2.5 left-2.5 z-40 flex flex-col gap-1.5 items-start">
                                                        {isComposerUserForTrack(gridActiveMusic) && !Boolean(gridActiveMusic?.is_instrumental && gridActiveMusic.is_instrumental !== '0' && gridActiveMusic.is_instrumental !== 'false' && gridActiveMusic.is_instrumental !== 0) && (
                                                            <button 
                                                                type="button"
                                                                onClick={(e) => {
                                                                    e.preventDefault();
                                                                    e.stopPropagation();
                                                                    handleOpenKaraokeMode(gridActiveMusic);
                                                                }}
                                                                className="w-7.5 h-7.5 sm:w-8 sm:h-8 rounded-xl bg-purple-600/90 hover:bg-purple-600 text-white backdrop-blur-md flex items-center justify-center transition-all duration-300 shadow-lg active:scale-90 pointer-events-auto cursor-pointer"
                                                                title="Cantar no Karaokê"
                                                            >
                                                                <img src="/images/icon-karaoke.svg" alt="Karaokê" className="w-4 h-4 object-contain" />
                                                            </button>
                                                        )}

                                                        <div className="flex flex-col gap-1 items-start pointer-events-none">
                                                            {gridActiveMusic.is_featured_from_campaign && (
                                                                <span className="text-[7.5px] sm:text-[8px] font-black px-2 py-0.5 rounded-full shadow-md border border-amber-400/40 bg-gradient-to-r from-amber-500 to-amber-600 text-white flex items-center gap-1">
                                                                    <i className="fas fa-star text-[7px]" />
                                                                    <span>DESTAQUE</span>
                                                                </span>
                                                            )}
                                                            {Boolean(gridActiveMusic?.is_instrumental && gridActiveMusic.is_instrumental !== '0' && gridActiveMusic.is_instrumental !== 'false') && (
                                                                <span className="text-[7.5px] sm:text-[8px] font-black px-2 py-0.5 rounded-full shadow-md border border-white/20 bg-black/60 text-white backdrop-blur-xs flex items-center gap-1">
                                                                    <i className="fas fa-guitar text-[7px]" />
                                                                    <span>INSTRUMENTAL</span>
                                                                </span>
                                                            )}
                                                            {isTopPlayerPlaying && (
                                                                <span 
                                                                    className="text-[7.5px] sm:text-[8px] font-black px-2 py-0.5 rounded-full shadow-md backdrop-blur-md flex items-center gap-1"
                                                                    style={{ backgroundColor: currentTheme.timerBadgeBg, color: currentTheme.timerBadgeText }}
                                                                >
                                                                    <i className="fas fa-clock text-[7px] animate-pulse" />
                                                                    {canUserPlayFullTrack(gridActiveMusic) ? (
                                                                        <span>{formatTime(currentTime)} / {formatTime(duration > 0 ? duration : gridActiveMusic.duration)}</span>
                                                                    ) : (() => {
                                                                        const limit = (isGuest && !authUser) ? 15 : 40;
                                                                        const isPreview = isCurrentTrackPreview;
                                                                        const chorusStart = (isChorusMode && !isPreview) ? getChorusStart(gridActiveMusic, playerAudioType) : 0;
                                                                        const elapsedInPreview = Math.max(0, currentTime - chorusStart);
                                                                        const remaining = Math.max(0, Math.min(limit, limit - Math.floor(elapsedInPreview)));
                                                                        return `${remaining}s`;
                                                                    })()}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>

                                                    {/* Action Buttons - Top Right */}
                                                    <div className="absolute top-2.5 right-2.5 z-40 flex flex-col gap-1.5 pointer-events-auto">
                                                        {/* Favoritar */}
                                                        <button 
                                                            type="button"
                                                            onClick={(e) => {
                                                                e.preventDefault();
                                                                e.stopPropagation();
                                                                toggleWishlist(gridActiveMusic);
                                                            }}
                                                            className={`w-7.5 h-7.5 sm:w-8 sm:h-8 rounded-xl flex items-center justify-center transition-all duration-300 shadow-lg active:scale-90 ${
                                                                isTopWishlisted 
                                                                    ? 'bg-rose-500/90 text-white shadow-rose-500/40' 
                                                                    : 'bg-black/60 backdrop-blur-md text-white/80 hover:text-rose-400 hover:bg-black/80'
                                                            }`}
                                                            title={isTopWishlisted ? "Remover dos favoritos" : "Favoritar música"}
                                                        >
                                                            <i className={`fas fa-heart text-xs ${isTopWishlisted ? 'text-white' : ''}`}></i>
                                                        </button>

                                                        {/* Sacola de Hits */}
                                                        {canTransact && !isTopComposer && (
                                                            <button 
                                                                type="button"
                                                                disabled={!isTopInSacola && sacola.length >= maxItems}
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    if (!isTopInSacola && sacola.length >= maxItems) return;
                                                                    const rect = e.currentTarget.getBoundingClientRect();
                                                                    window._lastClickPos = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
                                                                    toggleSacola(gridActiveMusic);
                                                                }}
                                                                className={`w-7.5 h-7.5 sm:w-8 sm:h-8 rounded-xl flex items-center justify-center transition-all duration-300 shadow-lg active:scale-90 ${
                                                                    isTopInSacola 
                                                                        ? 'bg-amber-500/90 text-white shadow-amber-500/40 scale-105' 
                                                                        : 'bg-black/60 backdrop-blur-md text-white/80 hover:text-amber-400 hover:bg-black/80'
                                                                }`}
                                                                title={isTopInSacola ? "Remover da sacola de hits" : "Adicionar à sacola de hits"}
                                                            >
                                                                <IconSacolaHits 
                                                                    className={`w-[14px] h-[16px] transition-all duration-300 ${isTopInSacola ? 'opacity-100' : 'opacity-80'}`}
                                                                    style={{ color: isTopInSacola ? '#ffffff' : '#fbbf24' }} 
                                                                />
                                                            </button>
                                                        )}

                                                        {/* Audição */}
                                                        {canTransact && !isTopComposer && (
                                                            <button 
                                                                type="button"
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    const rect = e.currentTarget.getBoundingClientRect();
                                                                    window._lastClickPos = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
                                                                    toggleAudition(gridActiveMusic);
                                                                }}
                                                                className={`w-7.5 h-7.5 sm:w-8 sm:h-8 rounded-xl flex items-center justify-center transition-all duration-300 shadow-lg active:scale-90 ${
                                                                    isTopPaid 
                                                                        ? 'bg-emerald-500/90 text-white shadow-emerald-500/40' 
                                                                        : (isTopInAudition 
                                                                            ? 'bg-amber-500/90 text-white shadow-amber-500/40 scale-105' 
                                                                            : 'bg-black/60 backdrop-blur-md text-white/80 hover:text-amber-400 hover:bg-black/80')
                                                                }`}
                                                                title={isTopPaid ? "Música já adquirida na audição" : (isTopInAudition ? "Remover da audição" : "Adicionar à audição")}
                                                            >
                                                                <IconAudicao 
                                                                    className={`w-[15px] h-[15px] transition-all duration-300 ${isTopPaid ? 'opacity-100' : 'opacity-80'}`}
                                                                    style={{ color: (isTopPaid || isTopInAudition) ? '#ffffff' : '#f59e0b' }} 
                                                                />
                                                            </button>
                                                        )}

                                                        {/* Compartilhar */}
                                                        <button 
                                                            type="button"
                                                            onClick={(e) => { e.stopPropagation(); handleShareTrack(gridActiveMusic, e); }}
                                                            className="w-7.5 h-7.5 sm:w-8 sm:h-8 rounded-xl bg-black/60 backdrop-blur-md text-white hover:bg-indigo-600 flex items-center justify-center transition-all shadow-lg active:scale-90"
                                                            title="Compartilhar música"
                                                        >
                                                            <i className="fas fa-share-nodes text-xs"></i>
                                                        </button>
                                                    </div>

                                                    {/* Centralized Play Button */}
                                                    <div className="absolute inset-0 flex items-center justify-center z-30 pointer-events-none">
                                                        <button 
                                                            type="button"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                const activeIdx = filteredMusics.findIndex(m => m.id === gridActiveMusic.id);
                                                                setQueueIndex(activeIdx >= 0 ? activeIdx : 0);
                                                                handlePlayToggle(gridActiveMusic, false, null, null, 'vitrine');
                                                            }}
                                                            className="w-13 h-13 sm:w-14 sm:h-14 rounded-full bg-[#f59e0b] hover:bg-[#d97706] text-white shadow-2xl flex items-center justify-center pointer-events-auto cursor-pointer active:scale-90 transition-all duration-300"
                                                            title={isTopPlayerActive ? "Pausar" : "Ouvir Obra"}
                                                        >
                                                            {isLoadingAudio && isTopPlayerPlaying ? (
                                                                <i className="fas fa-spinner fa-spin text-lg"></i>
                                                            ) : (
                                                                <i className={`fas ${isTopPlayerActive ? 'fa-pause' : 'fa-play'} text-lg ${isTopPlayerActive ? '' : 'ml-1'}`}></i>
                                                            )}
                                                        </button>
                                                    </div>

                                                    {/* Bottom Overlay: Gênero em Cyan e Título em Branco */}
                                                    <div className="absolute inset-x-0 bottom-0 p-3 sm:p-4 pt-10 bg-gradient-to-t from-black/95 via-black/60 to-transparent flex flex-col justify-end pointer-events-none z-20">
                                                        <span className="text-[8.5px] sm:text-[9px] font-black uppercase tracking-widest text-[#38bdf8] mb-0.5 truncate drop-shadow">
                                                            {topGenreText}
                                                        </span>
                                                        <h4 className="text-xs sm:text-sm font-black text-white truncate drop-shadow-md tracking-tight leading-tight">
                                                            {gridActiveMusic.title || 'Sem título'}
                                                        </h4>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Linha Divisória Sutíl */}
                                        <div className="w-full max-w-xl mx-auto h-[1px] bg-white/10 mt-3" />
                                    </div>
                                )}

                                {/* LISTAGEM DAS MÚSICAS EM GRADE (3 COLUNAS NO MOBILE) */}
                                <div
                                    className="vitrine-grid-container pb-10"
                                    style={{
                                        '--desktop-col-width': `${gridCoverSize}px`,
                                    }}
                                >
                                    {displayMusics.map((music, idx) => {
                                        const isPlayingThis = playSource === 'vitrine' && playingId === music.id;
                                        const genreText = getMainGenresString(music) || music.category?.name || 'Música';

                                        return (
                                            <div 
                                                key={music.id} 
                                                ref={el => { gridItemRefs.current[music.id] = el; }}
                                                id={`grid-track-${music.id}`}
                                                className="w-full flex flex-col items-center gap-1 group/compact select-none"
                                            >
                                                {/* Capa e Títulos clicáveis para reprodução da música */}
                                                <div 
                                                    className="w-full flex flex-col items-center gap-1 cursor-pointer transition-transform duration-200 active:scale-95"
                                                    onClick={(e) => {
                                                        if (e.target.closest('button')) return;
                                                        setQueueIndex(idx);
                                                        handlePlayToggle(music, false, null, null, 'vitrine');
                                                    }}
                                                >
                                                    {/* Capa com proporção 1:1 e destaque harmonioso quando tocando */}
                                                    <div 
                                                        className="w-full aspect-square relative rounded shadow-md overflow-hidden bg-slate-900 group-hover/compact:scale-[1.02] transition-all duration-300"
                                                        style={isPlayingThis ? {
                                                            borderRadius: '4px',
                                                            border: '2px solid #f59e0b',
                                                            boxShadow: '0 0 16px rgba(245, 158, 11, 0.6), inset 0 0 8px rgba(245, 158, 11, 0.25)'
                                                        } : {
                                                            borderRadius: '4px',
                                                            border: '0.3px solid #ffffff73'
                                                        }}
                                                    >
                                                        {music.cover_image_url || music.cover_image || user?.photo ? (
                                                            <MusicCoverImage 
                                                                track={music}
                                                                fallbackSrc={user?.photo || '/images/user-music.svg'}
                                                                className="w-full h-full object-cover" 
                                                                alt={music.title || "Cover"} 
                                                                sizes="120px" 
                                                                loading="lazy"
                                                            />
                                                        ) : (
                                                            <div className="w-full h-full bg-gradient-to-br from-indigo-900 to-slate-900 flex items-center justify-center text-white/40">
                                                                <i className="fas fa-compact-disc text-3xl opacity-30"></i>
                                                            </div>
                                                        )}

                                                        {/* Karaokê no topo esquerdo da capinha */}
                                                        {isComposerUserForTrack(music) && !Boolean(music?.is_instrumental && music.is_instrumental !== '0' && music.is_instrumental !== 'false' && music.is_instrumental !== 0) && (
                                                            <button
                                                                type="button"
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    handleOpenKaraokeMode(music);
                                                                }}
                                                                className="absolute top-1 left-1 z-10 w-4 h-4 sm:w-5 sm:h-5 rounded bg-purple-600/90 hover:bg-purple-600 text-white flex items-center justify-center shadow transition-all active:scale-90"
                                                                title="Cantar no Karaokê"
                                                            >
                                                                <img src="/images/icon-karaoke.svg" alt="Karaokê" className="w-2.5 h-2.5 sm:w-3 sm:h-3 object-contain pointer-events-none" />
                                                            </button>
                                                        )}

                                                        {/* Play Button centralizado na capinha */}
                                                        <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none">
                                                            <div className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-white shadow transition-all duration-300 ${
                                                                isPlayingThis 
                                                                    ? 'bg-amber-500 scale-105 shadow-amber-500/50' 
                                                                    : 'bg-black/50 backdrop-blur-xs group-hover/compact:bg-indigo-600 group-hover/compact:scale-110'
                                                            }`}>
                                                                <i className={`fas ${isPlayingThis && isAudioPlaying ? 'fa-pause' : 'fa-play'} text-[9px] sm:text-[10px] ${isPlayingThis && isAudioPlaying ? '' : 'ml-0.5'}`} />
                                                            </div>
                                                        </div>
                                                    </div>

                                                    {/* Título e Gênero abaixo da capa */}
                                                    <span className={`text-[11px] sm:text-xs text-center leading-tight truncate w-full px-0.5 mt-0.5 transition-colors ${
                                                        isPlayingThis ? 'text-amber-400 font-black drop-shadow' : 'text-white font-bold'
                                                    }`}>
                                                        {music.title || 'Música'}
                                                    </span>
                                                    <span className="text-[8px] sm:text-[8.5px] text-slate-400 text-center uppercase tracking-wide font-semibold truncate w-full px-0.5">
                                                        {genreText}
                                                    </span>
                                                </div>

                                                {/* Ações Rápidas na Grade — Cápsula isolada, 100% estável */}
                                                <div 
                                                    className="flex items-center justify-center gap-1 mt-1 p-[3px] rounded-full bg-black/40 backdrop-blur-xs border border-white/10 shadow-xs z-10 pointer-events-auto" 
                                                    style={{ padding: '3px' }}
                                                    onClick={(e) => {
                                                        e.preventDefault();
                                                        e.stopPropagation();
                                                    }}
                                                    onMouseDown={(e) => e.stopPropagation()}
                                                    onTouchStart={(e) => e.stopPropagation()}
                                                >
                                                    {/* Favoritar */}
                                                    <button 
                                                        type="button" 
                                                        onClick={(e) => { 
                                                            e.preventDefault(); 
                                                            e.stopPropagation(); 
                                                            const rect = e.currentTarget.getBoundingClientRect();
                                                            window._lastClickPos = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
                                                            toggleWishlist(music); 
                                                        }}
                                                        onMouseDown={(e) => e.stopPropagation()}
                                                        onTouchStart={(e) => e.stopPropagation()}
                                                        className={`w-5.5 h-5.5 sm:w-6 sm:h-6 p-[3px] rounded-full flex items-center justify-center transition-all active:scale-90 ${
                                                            wishlist.some(m => m.id == music.id) 
                                                                ? 'bg-rose-500/20 text-rose-500' 
                                                                : 'bg-white/5 hover:bg-white/10 text-white/50 hover:text-white'
                                                        }`}
                                                        style={{ padding: '3px' }}
                                                        title="Favoritar"
                                                    >
                                                        <i className="fas fa-heart text-[8px] sm:text-[9.5px] pointer-events-none"></i>
                                                    </button>

                                                    {/* Sacola de Hits */}
                                                    {canTransact && !composerMusicIds.includes(music.id) && (
                                                        <button 
                                                            type="button" 
                                                            disabled={!sacola.some(m => String(m.id) === String(music.id)) && sacola.length >= maxItems}
                                                            onClick={(e) => {
                                                                e.preventDefault();
                                                                e.stopPropagation();
                                                                if (!sacola.some(m => String(m.id) === String(music.id)) && sacola.length >= maxItems) return;
                                                                const rect = e.currentTarget.getBoundingClientRect();
                                                                window._lastClickPos = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
                                                                toggleSacola(music);
                                                            }}
                                                            onMouseDown={(e) => e.stopPropagation()}
                                                            onTouchStart={(e) => e.stopPropagation()}
                                                            className={`w-5.5 h-5.5 sm:w-6 sm:h-6 p-[3px] rounded-full flex items-center justify-center transition-all active:scale-90 ${
                                                                sacola.some(m => String(m.id) === String(music.id)) 
                                                                    ? 'bg-amber-500/20 text-amber-400' 
                                                                    : 'bg-white/5 hover:bg-white/10 text-white/50 hover:text-white'
                                                            }`}
                                                            style={{ padding: '3px' }}
                                                            title="Sacola de Hits"
                                                        >
                                                            <IconSacolaHits 
                                                                className="w-2.5 h-3 sm:w-3 sm:h-3.5 pointer-events-none" 
                                                                style={{ color: sacola.some(m => String(m.id) === String(music.id)) ? '#fbbf24' : 'currentColor' }} 
                                                            />
                                                        </button>
                                                    )}

                                                    {/* Audição */}
                                                    {canTransact && !composerMusicIds.includes(music.id) && (
                                                        <button 
                                                            type="button" 
                                                            onClick={(e) => {
                                                                e.preventDefault();
                                                                e.stopPropagation();
                                                                const rect = e.currentTarget.getBoundingClientRect();
                                                                window._lastClickPos = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
                                                                toggleAudition(music);
                                                            }}
                                                            onMouseDown={(e) => e.stopPropagation()}
                                                            onTouchStart={(e) => e.stopPropagation()}
                                                            className={`w-5.5 h-5.5 sm:w-6 sm:h-6 p-[3px] rounded-full flex items-center justify-center transition-all active:scale-90 ${
                                                                paidMusicsIds.includes(music.id) 
                                                                    ? 'bg-emerald-500/20 text-emerald-400' 
                                                                    : (activeOpenAudition?.items?.some(i => String(i.music_id) === String(music.id)) 
                                                                        ? 'bg-amber-500/20 text-amber-400' 
                                                                        : 'bg-white/5 hover:bg-white/10 text-white/50 hover:text-white')
                                                            }`}
                                                            style={{ padding: '3px' }}
                                                            title="Audição"
                                                        >
                                                            <IconAudicao 
                                                                className="w-2.5 h-2.5 sm:w-3 sm:h-3 pointer-events-none" 
                                                                style={{ 
                                                                    color: paidMusicsIds.includes(music.id) 
                                                                        ? '#10b981' 
                                                                        : (activeOpenAudition?.items?.some(i => String(i.music_id) === String(music.id)) 
                                                                            ? '#f59e0b' 
                                                                            : 'currentColor') 
                                                                }} 
                                                            />
                                                        </button>
                                                    )}

                                                    {/* Compartilhar */}
                                                    <button 
                                                        type="button" 
                                                        onClick={(e) => { 
                                                            e.preventDefault();
                                                            e.stopPropagation(); 
                                                            handleShareTrack(music, e); 
                                                        }}
                                                        onMouseDown={(e) => e.stopPropagation()}
                                                        onTouchStart={(e) => e.stopPropagation()}
                                                        className="w-5.5 h-5.5 sm:w-6 sm:h-6 p-[3px] rounded-full flex items-center justify-center bg-white/5 hover:bg-white/10 text-white/50 hover:text-white transition-all active:scale-90"
                                                        style={{ padding: '3px' }}
                                                        title="Compartilhar"
                                                    >
                                                        <i className="fas fa-share-nodes text-[8px] sm:text-[9.5px] pointer-events-none"></i>
                                                    </button>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        ) : (
                            /* Modo Lista Padrão Atual */
                            <div className="space-y-4">
                                {displayMusics.map((music) => {
                            const isVisible = true;
                            const idx = filteredMusics.findIndex(m => m.id === music.id);
                            const isVitrinePlaying = playSource === 'vitrine' && playingId === music.id;
                            
                            return (
                            <div 
                                key={music.id} 
                                ref={el => {
                                    musicItemRefs.current[music.id] = el;
                                    if (isVitrinePlaying) seekCardRef.current = el;
                                }}
                                id={`music-track-${music.id}`}
                                data-theme-field={isVitrinePlaying ? 'trackActiveBg' : 'trackBg'}
                                className={`items-center gap-3 sm:gap-4 p-3 sm:p-4 rounded-2xl sm:rounded-3xl transition-all duration-300 border relative overflow-visible ${isVisible ? 'flex' : 'hidden'} ${isVitrinePlaying ? 'shadow-xl ' + getBlinkClass('trackActiveBg') : getBlinkClass('trackBg')}`}
                                style={isVitrinePlaying ? { 
                                    backgroundColor: currentTheme.trackActiveBg, 
                                    borderColor: currentTheme.trackActiveBorder,
                                    boxShadow: `0 0 0 2px ${currentTheme.trackActiveBorder}`
                                } : { 
                                    backgroundColor: currentTheme.trackBg, 
                                    borderColor: currentTheme.cardBorder 
                                }}
                            >
                                {music.is_featured_from_campaign && (
                                    <div className="absolute -top-3 left-6 z-10">
                                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-amber-500 to-indigo-600 text-white text-[10px] font-extrabold uppercase tracking-wider shadow-lg">
                                            <i className="fas fa-star text-amber-300" /> Em Destaque da Campanha
                                        </span>
                                    </div>
                                )}
                                {/* Play Trigger Area */}
                                <div 
                                    className="absolute inset-0 z-0 cursor-pointer active:scale-[0.98] transition-transform duration-150"
                                    onClick={(e) => { if (e.target.closest('button')) return; setQueueIndex(idx); handlePlayToggle(music, false, null, null, 'vitrine'); }}
                                />

                                {/* PROGRESS BAR BACKGROUND OVERLAY - fills the entire card, clipped automatically by rounded-3xl */}
                                {isVitrinePlaying && (
                                    <div className="absolute inset-0 z-0 rounded-3xl overflow-hidden pointer-events-none" data-theme-field="progressColor">
                                        {/* Animated stripes background with opacity */}
                                        <div 
                                            className={`h-full absolute left-0 top-0 bottom-0 animate-stripes ${getBlinkClass('progressColor')}`}
                                            style={{ 
                                                backgroundColor: currentTheme.progressColor,
                                                opacity: 0.38,
                                                transition: isDraggingSeek ? 'none' : 'width 250ms linear',
                                                width: `${getTrackProgressPercent(music)}%`
                                            }}
                                        />
                                        {/* Fully opaque glowing lead line to match the premium feel */}
                                        <div 
                                            className="absolute top-0 bottom-0 w-[3px] bg-white pointer-events-none z-[5]"
                                            style={{
                                                boxShadow: `0 0 12px ${currentTheme.progressColor}, 0 0 4px #ffffff`,
                                                transition: isDraggingSeek ? 'none' : 'left 250ms linear',
                                                left: `calc(${getTrackProgressPercent(music)}% - 1.5px)`
                                            }}
                                        >
                                            {/* Bolinha & Hit Area Vertical de drag-and-drop */}
                                            <div 
                                                className="absolute top-0 bottom-0 -left-6 -right-6 cursor-grab active:cursor-grabbing z-[30] pointer-events-auto flex flex-col items-center justify-start select-none"
                                                style={{ touchAction: 'none' }}
                                                onPointerDown={(e) => { e.stopPropagation(); handleSeekPointerDown(e); }}
                                                onPointerMove={handleSeekPointerMove}
                                                onPointerUp={handleSeekPointerUp}
                                                onPointerCancel={handleSeekPointerUp}
                                            >
                                                <div 
                                                    className={`w-4.5 h-4.5 sm:w-5 sm:h-5 -mt-0.5 rounded-full bg-white shadow-xl border-2 border-slate-200 transition-transform ${isDraggingSeek ? 'scale-125 ring-4 ring-blue-500/40' : 'hover:scale-125'}`}
                                                />
                                            </div>
                                        </div>
                                    </div>
                                )}
                                
                                {/* Overlay Central de Controles - Desktop only (sm+), posicionado para não cobrir título */}
                                {isVitrinePlaying && (
                                    <div className="absolute inset-0 z-[25] hover:z-[130] hidden sm:flex items-center justify-center pointer-events-none">
                                        <div className="flex items-center gap-4 bg-black/50 backdrop-blur-sm px-4 py-1.5 rounded-full pointer-events-auto border border-white/10 shadow-xl">
                                            {/* Repeat Toggle */}
                                            <button onClick={(e) => { e.stopPropagation(); setRepeatTrackId(repeatTrackId === music.id ? null : music.id); }} className={`transition-colors active:scale-90 flex items-center justify-center w-6 h-6 ${repeatTrackId === music.id ? 'text-[#38bdf8]' : 'text-white/40 hover:text-white/80'}`}>
                                                <i className="fas fa-redo-alt text-[11px]"></i>
                                            </button>
                                            
                                            {/* Prev Track */}
                                            <button 
                                                onClick={(e) => { e.stopPropagation(); handlePrevTrack(); }} 
                                                className="transition-all flex items-center justify-center w-6 h-6 text-white/80 hover:text-white active:scale-90"
                                            >
                                                <i className="fas fa-step-backward text-xs"></i>
                                            </button>
                                            
                                            {/* Play/Pause */}
                                            <button onClick={(e) => { e.stopPropagation(); handlePlayToggle(music, false, null, null, 'vitrine'); }} className="text-white hover:scale-110 active:scale-90 transition-all w-8 h-8 flex items-center justify-center">
                                                <i className={`fas ${isAudioPlaying ? 'fa-pause' : 'fa-play'} ${!isAudioPlaying ? 'ml-0.5' : ''}`}></i>
                                            </button>
                                            
                                            {/* Next Track */}
                                            <button onClick={(e) => { e.stopPropagation(); handleNextTrack(); }} className="text-white/80 hover:text-white active:scale-90 transition-all flex items-center justify-center w-6 h-6">
                                                <i className="fas fa-step-forward text-xs"></i>
                                            </button>
                                            
                                            {/* Volume Control */}
                                            <div className="relative group/volume flex items-center justify-center">
                                                <button 
                                                    onClick={(e) => { 
                                                        e.stopPropagation(); 
                                                        const audio = audioRef.current;
                                                        if (audio) {
                                                            const newVol = (userVolumeRef.current === 0 || audio.volume === 0) ? 1 : 0;
                                                            userVolumeRef.current = newVol;
                                                            setAppVolume(newVol);
                                                            setUiVolume(newVol);
                                                        }
                                                    }} 
                                                    className="text-white/80 hover:text-white active:scale-90 transition-all flex items-center justify-center w-6 h-6"
                                                >
                                                    <i className={`fas ${uiVolume === 0 ? 'fa-volume-mute' : uiVolume < 0.5 ? 'fa-volume-down' : 'fa-volume-up'} text-[11px]`}></i>
                                                </button>
                                                
                                                {/* Volume Slider Dropdown */}
                                                <div className="volume-tooltip absolute bottom-full left-1/2 -translate-x-1/2 pb-2 hidden group-hover/volume:flex z-50">
                                                    <div 
                                                        className="flex items-center justify-center bg-black/80 backdrop-blur-md rounded-xl w-8 h-24 shadow-xl border border-white/10"
                                                        onClick={(e) => e.stopPropagation()}
                                                        onPointerDown={(e) => e.stopPropagation()}
                                                    >
                                                        <input 
                                                            type="range" 
                                                            min="0" max="1" step="0.01"
                                                            value={uiVolume}
                                                            onChange={(e) => {
                                                                e.stopPropagation();
                                                                const val = parseFloat(e.target.value);
                                                                userVolumeRef.current = val;
                                                                setAppVolume(val);
                                                                setUiVolume(val);
                                                            }}
                                                            className="w-16 h-1 bg-white/20 rounded-full appearance-none outline-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:rounded-full -rotate-90 origin-center"
                                                        />
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}
                                <div className="w-12 h-12 rounded-2xl overflow-hidden relative z-10 flex-shrink-0 group/cover cursor-pointer" onClick={(e) => { setQueueIndex(idx); handlePlayToggle(music, false, null, null, 'vitrine'); }}>
                                    {music.cover_image_url || user?.photo ? (
                                        <div className="relative w-full h-full bg-slate-800">
                                            <MusicCoverImage 
                                                track={music}
                                                fallbackSrc={user?.photo || '/images/user-music.svg'}
                                                className={`w-full h-full object-cover relative z-10 transition-transform duration-500 ${isVitrinePlaying ? '' : 'group-hover/cover:scale-110'}`} 
                                                loading="lazy"
                                                decoding="async"
                                                sizes="48px"
                                            />
                                            <div className="hidden w-full h-full bg-slate-800 items-center justify-center text-white/20 text-xs">
                                                <i className="fas fa-music"></i>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="w-full h-full bg-slate-800 flex items-center justify-center text-white/20 text-xs">
                                            <i className="fas fa-music"></i>
                                        </div>
                                    )}
                                    {/* Overlay: play icon padrão, barras animadas ao tocar, estáticas ao pausar */}
                                    <div className={`absolute inset-0 flex items-center justify-center transition-all duration-200 z-20 ${
                                        isVitrinePlaying
                                            ? 'bg-black/50'
                                            : 'bg-black/0 group-hover/cover:bg-black/40'
                                    }`}>
                                        {isVitrinePlaying ? (
                                            // Barras de áudio animadas ou estáticas
                                            <div className="flex gap-[3px] items-end h-5">
                                                <div className={`w-[3px] bg-white rounded-full ${isAudioPlaying ? 'animate-[musicBar1_0.8s_ease-in-out_infinite]' : ''}`} style={{height:'60%'}}></div>
                                                <div className={`w-[3px] bg-white rounded-full ${isAudioPlaying ? 'animate-[musicBar2_0.8s_ease-in-out_infinite_0.15s]' : ''}`} style={{height:'100%'}}></div>
                                                <div className={`w-[3px] bg-white rounded-full ${isAudioPlaying ? 'animate-[musicBar3_0.8s_ease-in-out_infinite_0.3s]' : ''}`} style={{height:'40%'}}></div>
                                            </div>
                                        ) : (
                                            // Ícone de play no hover
                                            <i className="fas fa-play text-white text-sm ml-0.5 opacity-0 group-hover/cover:opacity-100 transition-opacity duration-200"></i>
                                        )}
                                    </div>
                                </div>
                                {/* Layout Mobile: título acima dos botões proporcionando leitura completa e reduzindo a altura do container */}
                                <div 
                                    className="flex-1 min-w-0 relative z-10 cursor-pointer select-none sm:hidden flex flex-col justify-center py-0.5"
                                    onClick={(e) => { if (e.target.closest('button')) return; setQueueIndex(idx); handlePlayToggle(music, false, null, null, 'vitrine'); }}
                                >
                                    {/* Linha 1: Título e Gênero (largura completa acima dos botões) */}
                                    <div className="flex items-center gap-1.5 w-full min-w-0 mb-1.5">
                                        {Boolean(music?.is_instrumental && music.is_instrumental !== '0' && music.is_instrumental !== 'false') && (
                                            <div className="shrink-0 flex items-center justify-center pointer-events-none" title="Música Instrumental">
                                                <img 
                                                    src="/images/icon-musica-instrumental.svg" 
                                                    alt="Instrumental" 
                                                    className="w-3.5 h-4.5 object-contain"
                                                    style={{
                                                        filter: (isVitrinePlaying && currentTheme.trackActiveText?.toLowerCase() === '#000000') || (!isVitrinePlaying && isLightTheme) 
                                                            ? 'brightness(0) opacity(0.75)' 
                                                            : 'none'
                                                    }}
                                                />
                                            </div>
                                        )}
                                        <div className="flex-1 min-w-0">
                                            <h4 
                                                className="text-xs font-black uppercase tracking-tight truncate music-name-font leading-tight"
                                                style={isVitrinePlaying ? { color: currentTheme.trackActiveText } : {}}
                                                title={music.title}
                                            >
                                                {music.title}
                                            </h4>
                                            <p className={`text-[9.5px] font-bold uppercase tracking-widest truncate leading-tight mt-0.5 ${isVitrinePlaying ? 'opacity-70' : ''}`} style={isVitrinePlaying ? { color: currentTheme.trackActiveText } : { color: currentTheme.textMuted }}>
                                                {getMainGenresString(music)}
                                            </p>
                                        </div>
                                    </div>

                                    {/* Linha 2: Botões de Ação (Karaokê, Favoritar, Sacola, Audição, Compartilhar) */}
                                    <div className="flex items-center gap-1.5 shrink-0">
                                            {/* Botão Karaokê no próprio perfil para músicas não-instrumentais */}
                                            {isComposerUserForTrack(music) && !Boolean(music?.is_instrumental && music.is_instrumental !== '0' && music.is_instrumental !== 'false' && music.is_instrumental !== 0) && (
                                                <button 
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.preventDefault();
                                                        e.stopPropagation();
                                                        handleOpenKaraokeMode(music);
                                                    }}
                                                    className="relative z-10 w-8 h-8 rounded-full flex items-center justify-center transition-all duration-300 shrink-0 hover:scale-110 active:scale-95 cursor-pointer"
                                                    style={{ 
                                                        backgroundColor: isVitrinePlaying 
                                                            ? 'rgba(255, 255, 255, 0.15)' 
                                                            : (['luz-serena', 'gelo-nordico', 'rosa-por-do-sol'].includes(themeKey) ? 'rgba(0, 0, 0, 0.05)' : 'rgba(255, 255, 255, 0.08)')
                                                    }}
                                                    title="Cantar no Karaokê"
                                                >
                                                    <img 
                                                        src="/images/icon-karaoke.svg" 
                                                        alt="Karaokê" 
                                                        className="w-4 h-4 object-contain"
                                                        style={{
                                                            filter: (isVitrinePlaying && currentTheme.trackActiveText?.toLowerCase() === '#000000') || (!isVitrinePlaying && isLightTheme) 
                                                                ? 'brightness(0) opacity(0.75)' 
                                                                : 'none'
                                                        }}
                                                    />
                                                </button>
                                            )}

                                            {/* Botão Favoritar compacto mobile */}
                                            <button 
                                                type="button"
                                                onClick={(e) => {
                                                    e.preventDefault();
                                                    e.stopPropagation();
                                                    const rect = e.currentTarget.getBoundingClientRect();
                                                    window._lastClickPos = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
                                                    toggleWishlist(music);
                                                }}
                                                className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center transition-all duration-300 shrink-0 ${wishlist.find(m => m.id == music.id) ? 'scale-110' : ''}`}
                                                style={{ 
                                                    backgroundColor: wishlist.find(m => m.id == music.id) 
                                                        ? 'rgba(239, 68, 68, 0.15)' 
                                                        : (isVitrinePlaying 
                                                            ? 'rgba(255, 255, 255, 0.15)' 
                                                            : (['luz-serena', 'gelo-nordico', 'rosa-por-do-sol'].includes(themeKey) ? 'rgba(0, 0, 0, 0.05)' : 'rgba(255, 255, 255, 0.08)'))
                                                }}
                                            >
                                                <i 
                                                    className={`fas fa-heart text-[15px] ${isVitrinePlaying && isAudioPlaying ? 'animate-heart-pulse' : ''}`}
                                                    style={{ 
                                                        color: wishlist.find(m => m.id == music.id)
                                                            ? '#ef4444'
                                                            : (isVitrinePlaying 
                                                                ? 'white' 
                                                                : (['luz-serena', 'gelo-nordico', 'rosa-por-do-sol'].includes(themeKey) ? 'rgba(0, 0, 0, 0.6)' : 'rgba(255, 255, 255, 0.7)'))
                                                    }}
                                                ></i>
                                            </button>

                                            {/* Botão Sacola compacto mobile */}
                                            {canTransact && !composerMusicIds.includes(music.id) && (
                                                <button 
                                                    type="button"
                                                    disabled={!sacola.find(m => String(m.id) === String(music.id)) && sacola.length >= maxItems}
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        if (!sacola.find(m => String(m.id) === String(music.id)) && sacola.length >= maxItems) return;
                                                        const rect = e.currentTarget.getBoundingClientRect();
                                                        window._lastClickPos = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
                                                        toggleSacola(music);
                                                    }}
                                                    className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center transition-all duration-300 shrink-0 ${sacola.find(m => m.id == music.id) ? 'scale-110' : ''}`}
                                                    style={{ 
                                                        backgroundColor: sacola.find(m => m.id == music.id)
                                                            ? 'rgba(251, 191, 36, 0.15)'
                                                            : (isVitrinePlaying 
                                                                ? 'rgba(255, 255, 255, 0.15)' 
                                                                : (['luz-serena', 'gelo-nordico', 'rosa-por-do-sol'].includes(themeKey) ? 'rgba(0, 0, 0, 0.05)' : 'rgba(255, 255, 255, 0.08)'))
                                                    }}
                                                >
                                                    <IconSacolaHits 
                                                        className={`w-[15px] h-[17px] transition-all duration-300 ${sacola.find(m => m.id == music.id) ? 'opacity-100' : 'opacity-80'}`}
                                                        style={{ 
                                                            color: sacola.find(m => m.id == music.id) 
                                                                ? '#fbbf24' 
                                                                : (isVitrinePlaying 
                                                                    ? 'white' 
                                                                    : (['luz-serena', 'gelo-nordico', 'rosa-por-do-sol'].includes(themeKey) ? 'rgba(0, 0, 0, 0.6)' : 'rgba(255, 255, 255, 0.7)'))
                                                        }} 
                                                    />
                                                </button>
                                            )}

                                            {/* Botão Audição compacto mobile */}
                                            {canTransact && !composerMusicIds.includes(music.id) && (
                                                <button 
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        const rect = e.currentTarget.getBoundingClientRect();
                                                        window._lastClickPos = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
                                                        toggleAudition(music);
                                                    }}
                                                    className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center transition-all duration-300 ${activeOpenAudition?.items?.some(i => String(i.music_id) === String(music.id)) ? 'scale-110' : ''}`}
                                                    style={{ 
                                                        backgroundColor: activeOpenAudition?.items?.some(i => String(i.music_id) === String(music.id))
                                                            ? 'rgba(245, 158, 11, 0.15)'
                                                            : (isVitrinePlaying 
                                                                ? 'rgba(255, 255, 255, 0.15)' 
                                                                : (['luz-serena', 'gelo-nordico', 'rosa-por-do-sol'].includes(themeKey) ? 'rgba(0, 0, 0, 0.05)' : 'rgba(255, 255, 255, 0.08)'))
                                                    }}
                                                >
                                                    <IconAudicao 
                                                        className={`w-[17px] h-[17px] transition-all duration-300 ${paidMusicsIds.includes(music.id) ? 'opacity-100' : 'opacity-80'}`}
                                                        style={{ 
                                                            color: paidMusicsIds.includes(music.id) 
                                                                ? '#10b981' 
                                                                : (activeOpenAudition?.items?.some(i => String(i.music_id) === String(music.id)) 
                                                                    ? '#f59e0b' 
                                                                    : (isVitrinePlaying 
                                                                        ? 'white' 
                                                                        : (['luz-serena', 'gelo-nordico', 'rosa-por-do-sol'].includes(themeKey) ? 'rgba(0, 0, 0, 0.6)' : 'rgba(255, 255, 255, 0.7)')))
                                                        }} 
                                                    />
                                                </button>
                                            )}

                                            {/* Botão Compartilhar compacto mobile */}
                                            <button 
                                                type="button"
                                                onClick={(e) => handleShareTrack(music, e)}
                                                className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center transition-all duration-300 shrink-0 hover:scale-110 active:scale-95`}
                                                style={{ 
                                                    backgroundColor: isVitrinePlaying 
                                                        ? 'rgba(255, 255, 255, 0.15)' 
                                                        : (['luz-serena', 'gelo-nordico', 'rosa-por-do-sol'].includes(themeKey) ? 'rgba(0, 0, 0, 0.05)' : 'rgba(255, 255, 255, 0.08)')
                                                }}
                                                title="Compartilhar música"
                                            >
                                                <i 
                                                    className="fas fa-share-nodes text-[14px]"
                                                    style={{ 
                                                        color: isVitrinePlaying 
                                                            ? 'white' 
                                                            : (['luz-serena', 'gelo-nordico', 'rosa-por-do-sol'].includes(themeKey) ? 'rgba(0, 0, 0, 0.6)' : 'rgba(255, 255, 255, 0.7)')
                                                    }}
                                                ></i>
                                            </button>
                                        </div>
                                    
                                    {/* Linha 2: controles prev/play/next + volume + timer compacto (só exibe tocando na vitrine) */}
                                    {isVitrinePlaying && (
                                        <div className="flex items-center justify-between mt-2.5 bg-black/40 backdrop-blur-sm pl-2.5 pr-3.5 py-1.5 rounded-full border border-white/10 shadow-lg" onClick={(e) => e.stopPropagation()}>
                                            <div className="flex items-center gap-1 xs:gap-1.5 sm:gap-2.5">
                                                <button type="button" onClick={(e) => { e.stopPropagation(); setRepeatTrackId(repeatTrackId === music.id ? null : music.id); }} className={`transition-colors active:scale-90 flex items-center justify-center w-6 h-6 xs:w-6.5 xs:h-6.5 sm:w-7 sm:h-7 rounded-full ${repeatTrackId === music.id ? 'text-[#38bdf8]' : 'text-white/60 hover:text-white/90'}`}>
                                                    <i className="fas fa-redo-alt text-[10px]"></i>
                                                </button>
                                                <button type="button" onClick={(e) => { e.stopPropagation(); handlePrevTrack(); }} className="text-white/80 active:scale-90 transition-all flex items-center justify-center w-6 h-6 xs:w-6.5 xs:h-6.5 sm:w-7 sm:h-7 hover:text-white">
                                                    <i className="fas fa-step-backward text-xs"></i>
                                                </button>
                                                <button type="button" onClick={(e) => { e.stopPropagation(); handlePlayToggle(music, false, null, null, 'vitrine'); }} className="w-7.5 h-7.5 xs:w-8 xs:h-8 rounded-full flex items-center justify-center transition-all active:scale-90 shadow-lg bg-white/20 hover:bg-white/30 text-white">
                                                    <i className={`fas ${isAudioPlaying ? 'fa-pause' : 'fa-play'} text-sm ${!isAudioPlaying ? 'ml-0.5' : ''}`}></i>
                                                </button>
                                                <button type="button" onClick={(e) => { e.stopPropagation(); handleNextTrack(); }} className="text-white/80 active:scale-90 transition-all flex items-center justify-center w-6 h-6 xs:w-6.5 xs:h-6.5 sm:w-7 sm:h-7 hover:text-white">
                                                    <i className="fas fa-step-forward text-xs"></i>
                                                </button>

                                                {/* Volume Control */}
                                                <div className="relative group/vol" onClick={(e) => e.stopPropagation()}>
                                                    <button 
                                                        type="button"
                                                        onClick={(e) => { 
                                                            e.stopPropagation(); 
                                                            setShowCardVolumeId(showCardVolumeId === music.id ? null : music.id);
                                                        }} 
                                                        className="text-white/60 active:scale-90 transition-all flex items-center justify-center w-6 h-6 xs:w-6.5 xs:h-6.5 sm:w-7 sm:h-7 hover:text-white/90"
                                                    >
                                                        <i className={`fas ${uiVolume === 0 ? 'fa-volume-mute' : uiVolume < 0.5 ? 'fa-volume-down' : 'fa-volume-up'} text-[11px]`}></i>
                                                    </button>
                                                    {/* Volume Slider Dropdown */}
                                                    <div className="volume-tooltip absolute bottom-full left-1/2 -translate-x-1/2 pb-2 hidden group-hover/volume:flex group-focus-within/volume:flex z-50">
                                                        <div 
                                                            className="flex items-center justify-center bg-black/80 backdrop-blur-md rounded-xl w-8 h-24 shadow-xl border border-white/10"
                                                            onClick={(e) => e.stopPropagation()}
                                                            onPointerDown={(e) => e.stopPropagation()}
                                                        >
                                                            <input 
                                                                type="range" 
                                                                min="0" max="1" step="0.01"
                                                                value={uiVolume}
                                                                onChange={(e) => {
                                                                    e.stopPropagation();
                                                                    const val = parseFloat(e.target.value);
                                                                    userVolumeRef.current = val;
                                                                    setAppVolume(val);
                                                                    setUiVolume(val);
                                                                }}
                                                                className="w-16 h-1 bg-white/20 rounded-full appearance-none outline-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:rounded-full -rotate-90 origin-center"
                                                            />
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                            {/* Timer compacto */}
                                            <div className="text-[9px] font-black shrink-0 ml-2 xs:ml-3">
                                                {canUserPlayFullTrack(music) ? (
                                                    <span className="flex items-center gap-1 bg-white/10 px-2 py-0.5 rounded-full text-[9px] font-black text-white/90 whitespace-nowrap shadow-sm">
                                                        <i className="fas fa-play text-[6.5px] opacity-70"></i>
                                                        {formatTime(currentTime)} / {formatTime(duration > 0 ? duration : music.duration)}
                                                    </span>
                                                ) : (
                                                    <span className="px-2.5 py-0.5 rounded-full flex items-center gap-1.5 shadow-sm" style={{ backgroundColor: currentTheme.timerBadgeBg, color: currentTheme.timerBadgeText }}>
                                                        <i className="fas fa-clock text-[7.5px] animate-pulse"></i>
                                                        {(() => {
                                                            const limit = (isGuest && !authUser) ? 15 : 40;
                                                            const isPreview = isCurrentTrackPreview;
                                                            const chorusStart = (isChorusMode && !isPreview) ? getChorusStart(music, playerAudioType) : 0;
                                                            const elapsedInPreview = Math.max(0, currentTime - chorusStart);
                                                            const remaining = Math.max(0, Math.min(limit, limit - Math.floor(elapsedInPreview)));
                                                            return `${remaining < 10 ? '0' : ''}${remaining}s`;
                                                        })()}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* Layout Desktop (sm+): nome e controles normais */}
                                <div className="hidden sm:flex flex-1 items-center justify-between relative z-[20]">
                                    <div 
                                        className={`min-w-0 cursor-pointer select-none mr-3 sm:mr-4 ${
                                            isVitrinePlaying 
                                                ? 'flex-initial max-w-[140px] xs:max-w-[170px] sm:max-w-[160px] md:max-w-[220px] lg:max-w-[290px] xl:max-w-[380px]' 
                                                : 'flex-1'
                                        }`}
                                        onClick={(e) => { if (e.target.closest('button')) return; setQueueIndex(idx); handlePlayToggle(music, false, null, null, 'vitrine'); }}
                                    >
                                        <div className="flex items-center gap-2.5">
                                            {Boolean(music?.is_instrumental && music.is_instrumental !== '0' && music.is_instrumental !== 'false') && (
                                                <div className="shrink-0 flex items-center justify-center pointer-events-none" title="Música Instrumental">
                                                    <img 
                                                        src="/images/icon-musica-instrumental.svg" 
                                                        alt="Instrumental" 
                                                        className="w-4.5 h-5.5 object-contain"
                                                        style={{
                                                            filter: (isVitrinePlaying && currentTheme.trackActiveText?.toLowerCase() === '#000000') || (!isVitrinePlaying && isLightTheme) 
                                                                ? 'brightness(0) opacity(0.75)' 
                                                                : 'none'
                                                        }}
                                                    />
                                                </div>
                                            )}
                                            <div className="flex-1 min-w-0">
                                                <h4 
                                                    data-theme-field={isVitrinePlaying ? 'trackActiveText' : ''}
                                                    className={`text-sm sm:text-base font-black uppercase tracking-tight break-words leading-snug music-name-font ${getBlinkClass('trackActiveText')}`}
                                                    style={isVitrinePlaying ? { color: currentTheme.trackActiveText } : {}}
                                                    title={music.title}
                                                >
                                                    {music.title}
                                                </h4>
                                                <p 
                                                    data-theme-field={isVitrinePlaying ? 'trackActiveText' : ''}
                                                    className={`text-[10px] font-bold uppercase tracking-wider leading-tight break-words line-clamp-2 ${isVitrinePlaying ? 'opacity-80' : ''}`} 
                                                    style={isVitrinePlaying ? { color: currentTheme.trackActiveText } : { color: currentTheme.textMuted }}
                                                    title={getMainGenresString(music)}
                                                >
                                                    {getMainGenresString(music)}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex flex-col items-end gap-1.5">
                                        <div className="relative flex items-center justify-center gap-3">
                                            {/* Botão Karaokê no próprio perfil para músicas não-instrumentais */}
                                            {isComposerUserForTrack(music) && !Boolean(music?.is_instrumental && music.is_instrumental !== '0' && music.is_instrumental !== 'false' && music.is_instrumental !== 0) && (
                                                <div className="relative group/tip">
                                                    <button 
                                                        type="button"
                                                        onClick={(e) => {
                                                            e.preventDefault();
                                                            e.stopPropagation();
                                                            handleOpenKaraokeMode(music);
                                                        }}
                                                        className="relative z-10 w-9 h-9 rounded-full flex items-center justify-center transition-all duration-300 hover:scale-110 active:scale-95 cursor-pointer"
                                                        style={{ 
                                                            backgroundColor: isVitrinePlaying 
                                                                ? 'rgba(255, 255, 255, 0.15)' 
                                                                : (['luz-serena', 'gelo-nordico', 'rosa-por-do-sol'].includes(themeKey) ? 'rgba(0, 0, 0, 0.05)' : 'rgba(255, 255, 255, 0.08)')
                                                        }}
                                                        title="Cantar no Karaokê"
                                                    >
                                                        <img 
                                                            src="/images/icon-karaoke.svg" 
                                                            alt="Karaokê" 
                                                            className="w-4.5 h-4.5 object-contain"
                                                            style={{
                                                                filter: (isVitrinePlaying && currentTheme.trackActiveText?.toLowerCase() === '#000000') || (!isVitrinePlaying && isLightTheme) 
                                                                    ? 'brightness(0) opacity(0.75)' 
                                                                    : 'none'
                                                            }}
                                                        />
                                                    </button>
                                                    <span className="nav-tooltip absolute -top-8 left-1/2 -translate-x-1/2 bg-slate-900/95 text-white text-[9px] font-black uppercase tracking-wide px-2 py-1 rounded-lg whitespace-nowrap opacity-0 group-hover/tip:opacity-100 pointer-events-none transition-all duration-200 shadow-xl border translate-y-1 group-hover/tip:translate-y-0" style={{ '--nav-hover-bg': currentTheme.baseColor || currentTheme.accentColor }}>Karaokê</span>
                                                </div>
                                            )}

                                            {/* Botão Favoritar */}
                                            <div className="relative group/tip">
                                            <button 
                                            type="button"
                                            onClick={(e) => {
                                                e.preventDefault();
                                                e.stopPropagation();
                                                const rect = e.currentTarget.getBoundingClientRect();
                                                window._lastClickPos = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
                                                toggleWishlist(music);
                                            }}
                                            className={`relative z-10 w-9 h-9 rounded-full flex items-center justify-center transition-all duration-300 ${wishlist.find(m => m.id == music.id) ? 'scale-110' : 'hover:scale-110'}`}
                                            style={{ 
                                                backgroundColor: wishlist.find(m => m.id == music.id) 
                                                    ? 'rgba(239, 68, 68, 0.15)' 
                                                    : (isVitrinePlaying 
                                                        ? 'rgba(255, 255, 255, 0.15)' 
                                                        : (['luz-serena', 'gelo-nordico', 'rosa-por-do-sol'].includes(themeKey) ? 'rgba(0, 0, 0, 0.05)' : 'rgba(255, 255, 255, 0.08)'))
                                            }}
                                        >
                                            <i 
                                                className={`fas fa-heart text-[18px] ${isVitrinePlaying && isAudioPlaying ? 'animate-heart-pulse' : ''}`}
                                                style={{ 
                                                    color: wishlist.find(m => m.id == music.id)
                                                        ? '#ef4444'
                                                        : (isVitrinePlaying 
                                                            ? 'white' 
                                                            : (['luz-serena', 'gelo-nordico', 'rosa-por-do-sol'].includes(themeKey) ? 'rgba(0, 0, 0, 0.6)' : 'rgba(255, 255, 255, 0.7)'))
                                                }}
                                            ></i>
                                            {isVitrinePlaying && isAudioPlaying && (
                                                <>
                                                    <div className="animate-radar" style={{ animationDelay: '0s' }}></div>
                                                    <div className="animate-radar" style={{ animationDelay: '0.5s' }}></div>
                                                </>
                                            )}
                                        </button>
                                        <span className="nav-tooltip absolute -top-8 left-1/2 -translate-x-1/2 bg-slate-900/95 text-white text-[9px] font-black uppercase tracking-wide px-2 py-1 rounded-lg whitespace-nowrap opacity-0 group-hover/tip:opacity-100 pointer-events-none transition-all duration-200 shadow-xl border translate-y-1 group-hover/tip:translate-y-0" style={{ '--nav-hover-bg': currentTheme.baseColor || currentTheme.accentColor }}>Favoritar</span>
                                        </div>

                                        {/* Botão Sacola */}
                                        {canTransact && !composerMusicIds.includes(music.id) && (
                                            <div className="relative group/tip2">
                                            <button 
                                                type="button"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    const rect = e.currentTarget.getBoundingClientRect();
                                                    window._lastClickPos = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
                                                    toggleSacola(music);
                                                }}
                                                className={`relative z-10 w-9 h-9 rounded-full flex items-center justify-center transition-all duration-300 ${sacola.find(m => m.id == music.id) ? 'scale-110' : 'hover:scale-110'}`}
                                                style={{ 
                                                    backgroundColor: sacola.find(m => m.id == music.id)
                                                        ? 'rgba(251, 191, 36, 0.15)'
                                                        : (isVitrinePlaying 
                                                            ? 'rgba(255, 255, 255, 0.15)' 
                                                            : (['luz-serena', 'gelo-nordico', 'rosa-por-do-sol'].includes(themeKey) ? 'rgba(0, 0, 0, 0.05)' : 'rgba(255, 255, 255, 0.08)'))
                                                }}
                                            >
                                                <IconSacolaHits 
                                                    className={`w-[18px] h-[22px] transition-all duration-300 ${sacola.find(m => m.id == music.id) ? 'opacity-100' : 'opacity-70 hover:opacity-100'}`}
                                                    style={{ 
                                                        color: sacola.find(m => m.id == music.id) 
                                                            ? '#fbbf24' 
                                                            : (isVitrinePlaying 
                                                                ? 'white' 
                                                                : (['luz-serena', 'gelo-nordico', 'rosa-por-do-sol'].includes(themeKey) ? 'rgba(0, 0, 0, 0.6)' : 'rgba(255, 255, 255, 0.7)'))
                                                    }} 
                                                />
                                            </button>
                                            <span className="nav-tooltip absolute -top-8 left-1/2 -translate-x-1/2 bg-slate-900/95 text-white text-[9px] font-black uppercase tracking-wide px-2 py-1 rounded-lg whitespace-nowrap opacity-0 group-hover/tip2:opacity-100 pointer-events-none transition-all duration-200 shadow-xl border translate-y-1 group-hover/tip2:translate-y-0" style={{ '--nav-hover-bg': currentTheme.baseColor || currentTheme.accentColor }}>Adicionar à Sacola</span>
                                            </div>
                                        )}

                                        {/* Botão Audição */}
                                        {canTransact && !composerMusicIds.includes(music.id) && (
                                            <div className="relative group/tip3">
                                            <button 
                                                type="button"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    const rect = e.currentTarget.getBoundingClientRect();
                                                    window._lastClickPos = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
                                                    toggleAudition(music);
                                                }}
                                                className={`relative z-10 w-9 h-9 rounded-full flex items-center justify-center transition-all duration-300 ${activeOpenAudition?.items?.some(i => String(i.music_id) === String(music.id)) ? 'scale-110' : 'hover:scale-110'}`}
                                                style={{ 
                                                    backgroundColor: activeOpenAudition?.items?.some(i => String(i.music_id) === String(music.id))
                                                        ? 'rgba(245, 158, 11, 0.15)'
                                                        : (isVitrinePlaying 
                                                            ? 'rgba(255, 255, 255, 0.15)' 
                                                            : (['luz-serena', 'gelo-nordico', 'rosa-por-do-sol'].includes(themeKey) ? 'rgba(0, 0, 0, 0.05)' : 'rgba(255, 255, 255, 0.08)'))
                                                }}
                                            >
                                                <IconAudicao 
                                                    className={`w-[22px] h-[22px] transition-all duration-300 ${paidMusicsIds.includes(music.id) ? 'opacity-100' : 'opacity-80 hover:opacity-100'}`}
                                                    style={{ 
                                                        color: paidMusicsIds.includes(music.id) 
                                                            ? '#10b981' 
                                                            : (activeOpenAudition?.items?.some(i => String(i.music_id) === String(music.id)) 
                                                                ? '#f59e0b' 
                                                                : (isVitrinePlaying 
                                                                    ? 'white' 
                                                                    : (['luz-serena', 'gelo-nordico', 'rosa-por-do-sol'].includes(themeKey) ? 'rgba(0, 0, 0, 0.6)' : 'rgba(255, 255, 255, 0.7)')))
                                                    }} 
                                                />
                                            </button>
                                            <span className="nav-tooltip absolute -top-8 left-1/2 -translate-x-1/2 bg-slate-900/95 text-white text-[9px] font-black uppercase tracking-wide px-2 py-1 rounded-lg whitespace-nowrap opacity-0 group-hover/tip3:opacity-100 pointer-events-none transition-all duration-200 shadow-xl border translate-y-1 group-hover/tip3:translate-y-0" style={{ '--nav-hover-bg': currentTheme.baseColor || currentTheme.accentColor }}>Adicionar à Audição</span>
                                            </div>
                                        )}

                                        {/* Botão Compartilhar Desktop */}
                                        <div className="relative group/tip4">
                                            <button 
                                                type="button"
                                                onClick={(e) => handleShareTrack(music, e)}
                                                className="relative z-10 w-9 h-9 rounded-full flex items-center justify-center transition-all duration-300 hover:scale-110 active:scale-95"
                                                style={{ 
                                                    backgroundColor: isVitrinePlaying 
                                                        ? 'rgba(255, 255, 255, 0.15)' 
                                                        : (['luz-serena', 'gelo-nordico', 'rosa-por-do-sol'].includes(themeKey) ? 'rgba(0, 0, 0, 0.05)' : 'rgba(255, 255, 255, 0.08)')
                                                }}
                                                title="Compartilhar música"
                                            >
                                                <i 
                                                    className="fas fa-share-nodes text-[16px]"
                                                    style={{ 
                                                        color: isVitrinePlaying 
                                                            ? 'white' 
                                                            : (['luz-serena', 'gelo-nordico', 'rosa-por-do-sol'].includes(themeKey) ? 'rgba(0, 0, 0, 0.6)' : 'rgba(255, 255, 255, 0.7)')
                                                    }}
                                                ></i>
                                            </button>
                                            <span className="nav-tooltip absolute -top-8 left-1/2 -translate-x-1/2 bg-slate-900/95 text-white text-[9px] font-black uppercase tracking-wide px-2 py-1 rounded-lg whitespace-nowrap opacity-0 group-hover/tip4:opacity-100 pointer-events-none transition-all duration-200 shadow-xl border translate-y-1 group-hover/tip4:translate-y-0" style={{ '--nav-hover-bg': currentTheme.baseColor || currentTheme.accentColor }}>Compartilhar</span>
                                        </div>
                                    </div>
                                    <div 
                                        className={`text-[10px] font-black ${isVitrinePlaying ? 'text-white/80' : ''}`} 
                                        style={!isVitrinePlaying ? { color: currentTheme.textMuted } : {}}
                                    >
                                        {isVitrinePlaying ? (
                                            canUserPlayFullTrack(music) ? (
                                                // Timer de progresso para audição integral
                                                <span className="flex items-center gap-1.5 bg-white/10 px-2 py-0.5 rounded-full text-[9px] font-black">
                                                    <i className="fas fa-play text-[7px] opacity-70"></i>
                                                    {formatTime(currentTime)}
                                                    <span className="opacity-40">/</span>
                                                    {formatTime(duration > 0 ? duration : music.duration)}
                                                </span>
                                            ) : (
                                                <span 
                                                    data-theme-field="timerBadgeBg"
                                                    className={`px-2 py-0.5 rounded-full backdrop-blur-sm shadow-sm flex items-center gap-1 text-[9px] font-black transition-all ${getBlinkClass('timerBadgeBg')}`}
                                                    style={{ 
                                                        backgroundColor: currentTheme.timerBadgeBg, 
                                                        color: currentTheme.timerBadgeText 
                                                    }}
                                                >
                                                    <i className="fas fa-clock text-[8px] animate-pulse"></i>
                                                    {(() => {
                                                        const limit = (isGuest && !authUser) ? 15 : 40;
                                                        const isPreview = isCurrentTrackPreview;
                                                        const chorusStart = (isChorusMode && !isPreview) ? getChorusStart(music, playerAudioType) : 0;
                                                        const elapsedInPreview = Math.max(0, currentTime - chorusStart);
                                                        const remaining = Math.max(0, Math.min(limit, limit - Math.floor(elapsedInPreview)));
                                                        const mins = Math.floor(remaining / 60);
                                                        const secs = remaining % 60;
                                                        return `RESTA: ${mins < 10 ? '0' : ''}${mins}:${secs < 10 ? '0' : ''}${secs}`;
                                                    })()}
                                                </span>
                                            )
                                        ) : null}
                                    </div>
                                </div>
                                </div>
                            </div>
                            );
                        })}
                            </div>
                        )}
                        {isLoadingMore && (
                            <div className="flex justify-center p-4">
                                <i className="fas fa-spinner fa-spin text-white text-xl"></i>
                            </div>
                        )}
                            </>
                        )}
                    </div>
            </main>
            )}

            {/* RETRO VIEW: VINYL FOCUS (OVERLAY TOTAL POR CIMA DE TODOS OS ELEMENTOS: TOP BAR, BOTTOM BAR E CONTROLES) */}
            {viewMode === 'retro' && (
                <div 
                    className="absolute inset-0 z-[250] flex flex-col items-center justify-start min-h-full h-full overflow-y-auto no-scrollbar pt-2 sm:pt-3 pb-6 px-3 sm:px-4 animate-in fade-in duration-300 w-full"
                    style={{
                        backgroundColor: currentTheme?.wrapperBg || (isLightTheme ? '#f8fafc' : '#0a0d14')
                    }}
                >
                        {/* FUNDO PROCEDURAL RANDÔMICO NO MODO RETRO (Linhas, Outros e Símbolos Musicais) */}
                        <VitrineMusicBackground 
                            seed={`retro_${bgPageSeed}`}
                            currentTheme={currentTheme}
                            isLightTheme={isLightTheme}
                            opacity={enableAnimatedBg ? 0.2 : 1}
                            className="absolute inset-0 z-0 pointer-events-none transition-opacity duration-700"
                        />
                        {/* FUNDO DINÂMICO DA VITROLA (Com Fade In 2s e Fade Out 3s idêntico ao áudio) */}
                        {enableAnimatedBg && (() => {
                            const currentRetroMusic = (playSource === 'audition' && viewingAudition?.items?.[currentFolderIndex]?.music)
                                || currentPlaylist.find(m => m.id === playingId) 
                                || playingTrackRef.current 
                                || musics?.find(m => m.id === playingId) 
                                || topMusics?.find(m => m.id === playingId)
                                || currentPlaylist?.[0]
                                || musics?.[0]
                                || topMusics?.[0];

                            const retroCoverUrl = currentRetroMusic?.cover || currentRetroMusic?.cover_image_url || user?.photo || landpage?.banner_url || landpage?.logo_url;
                            if (!retroCoverUrl) return null;
                            
                            return (
                                <VitrineAnimatedCoverBackground 
                                    coverUrl={retroCoverUrl}
                                    isPlaying={isAudioPlaying}
                                    isFadingOut={isAudioFadingOut}
                                    isLightTheme={isLightTheme}
                                    isLoadingAudio={isLoadingAudio}
                                />
                            );
                        })()}


                        {/* TOP BAR INTERNA DA VITROLA: CONTROLES & FECHAR (X) */}
                        <div className="w-full max-w-xl flex items-center justify-between gap-2 z-[100] relative mb-2 sm:mb-4 px-1">
                            {/* Controles: Switch Fundo, Compartilhar, Tela Cheia */}
                            <div className="flex items-center gap-1.5 sm:gap-2">
                                {/* Switch: Fundo */}
                                <button 
                                    type="button"
                                    onClick={() => setEnableAnimatedBg(prev => {
                                        const next = !prev;
                                        localStorage.setItem('vitrine_enable_animated_bg', String(next));
                                        return next;
                                    })}
                                    className="flex shrink-0 items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full border shadow-inner backdrop-blur-md cursor-pointer transition-all select-none active:scale-95"
                                    title={enableAnimatedBg ? "Desativar capa de fundo" : "Ativar capa de fundo"}
                                    style={{ 
                                        borderColor: isLightTheme ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.08)',
                                        backgroundColor: isLightTheme ? 'rgba(0,0,0,0.04)' : 'rgba(0,0,0,0.3)'
                                    }}
                                >
                                    <i className={`fas fa-image text-[9px] sm:text-[11px] ${enableAnimatedBg ? 'text-indigo-400' : 'text-white/50'}`}></i>
                                    <span className="text-[8px] sm:text-[9px] font-black uppercase tracking-wider text-white/70">
                                        Fundo
                                    </span>
                                    <div 
                                        className={`w-6 sm:w-7 h-3.5 sm:h-4 rounded-full transition-colors duration-300 relative p-0.5 flex items-center ${enableAnimatedBg ? 'bg-[#3b82f6]' : 'bg-slate-500/60'}`}
                                        style={{ backgroundColor: enableAnimatedBg ? (currentTheme.accentColor || '#3b82f6') : undefined }}
                                    >
                                        <div 
                                            className={`w-2.5 sm:w-3 h-2.5 sm:h-3 rounded-full bg-white shadow-md transform transition-transform duration-300 ${enableAnimatedBg ? 'translate-x-2.5 sm:translate-x-3' : 'translate-x-0'}`} 
                                        />
                                    </div>
                                </button>

                                {/* Compartilhar */}
                                <button
                                    type="button"
                                    onClick={handleShareProfile}
                                    className="w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center transition-all duration-300 hover:scale-110 active:scale-95 shadow-md shrink-0 cursor-pointer border border-white/10"
                                    style={{
                                        backgroundColor: isLightTheme ? 'rgba(0, 0, 0, 0.06)' : 'rgba(0, 0, 0, 0.3)',
                                        color: isLightTheme ? 'rgba(15, 23, 42, 0.7)' : 'rgba(255, 255, 255, 0.8)'
                                    }}
                                    title="Compartilhar vitrine do compositor"
                                >
                                    <i className="fas fa-share-nodes text-[10px] sm:text-xs"></i>
                                </button>

                                {/* Instalar Vitrine Virtual */}
                                {canInstall && (
                                    <button
                                        type="button"
                                        onClick={() => setIsPwaModalOpen(true)}
                                        className="w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center transition-all duration-300 hover:scale-110 active:scale-95 shadow-md shrink-0 cursor-pointer border border-purple-500/40 relative group"
                                        style={{
                                            backgroundColor: isLightTheme ? 'rgba(116, 75, 212, 0.12)' : 'rgba(116, 75, 212, 0.35)',
                                            color: isLightTheme ? '#744BD4' : '#c084fc'
                                        }}
                                        title="Instalar Vitrine Virtual"
                                    >
                                        <i className="fas fa-mobile-screen-button text-[10px] sm:text-xs"></i>
                                        <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-pink-500 rounded-full animate-pulse"></span>
                                    </button>
                                )}

                                {/* Tela Cheia */}
                                {!isStandalone && (
                                    <button
                                        type="button"
                                        onClick={toggleFullscreen}
                                        className="w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center transition-all duration-300 hover:scale-110 active:scale-95 shadow-md shrink-0 cursor-pointer border border-white/10 hide-in-standalone"
                                        style={{
                                            backgroundColor: isLightTheme ? 'rgba(0, 0, 0, 0.06)' : 'rgba(0, 0, 0, 0.3)',
                                            color: isLightTheme ? 'rgba(15, 23, 42, 0.7)' : 'rgba(255, 255, 255, 0.8)'
                                        }}
                                        title={isFullscreen ? "Sair da Tela Cheia" : "Ativar Modo Tela Cheia"}
                                    >
                                        <i className={`fas ${isFullscreen ? 'fa-compress' : 'fa-expand'} text-[10px] sm:text-xs`}></i>
                                    </button>
                                )}
                            </div>

                            {/* CLOSE BUTTON (X) */}
                            <button 
                                type="button"
                                onClick={() => setViewMode('standard')}
                                className="w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center active:scale-90 hover:scale-105 transition-all shrink-0 border backdrop-blur-md shadow-lg cursor-pointer ml-auto"
                                style={{
                                    backgroundColor: isLightTheme ? 'rgba(255, 255, 255, 0.85)' : 'rgba(0, 0, 0, 0.45)',
                                    color: isLightTheme ? '#0f172a' : '#ffffff',
                                    borderColor: isLightTheme ? 'rgba(0, 0, 0, 0.1)' : 'rgba(255, 255, 255, 0.2)'
                                }}
                                title="Voltar à Vitrine"
                            >
                                <i className="fas fa-times text-base sm:text-lg"></i>
                            </button>
                        </div>

                        {(() => {
                            const currentRetroMusic = (playSource === 'audition' && viewingAudition?.items?.[currentFolderIndex]?.music)
                                || currentPlaylist.find(m => m.id === playingId) 
                                || playingTrackRef.current 
                                || musics?.find(m => m.id === playingId) 
                                || topMusics?.find(m => m.id === playingId);
                            const retroCoverUrl = currentRetroMusic?.cover || currentRetroMusic?.cover_image_url || user?.photo || landpage?.banner_url || landpage?.logo_url || '/images/user-music.svg';

                            return (
                                <div className="my-auto flex flex-col items-center justify-center w-full relative z-20 py-1 sm:py-2">
                                    {/* GRUPO 1: O DISCO (Aumentado em 30% com capa central arredondada, badge preto 50%, letras brancas e logo compositor.top) */}
                                    <div className="relative flex items-center justify-center aspect-square w-[234px] h-[234px] xs:w-[260px] xs:h-[260px] sm:w-[312px] sm:h-[312px] md:w-[364px] md:h-[364px] shrink-0 mb-[20px] mx-auto">
                                        {/* Vinil Rotativo */}
                                        <div className={`w-full h-full aspect-square relative flex items-center justify-center z-10 rounded-full shadow-2xl drop-shadow-2xl ${isAudioPlaying && playSource === 'vitrine' ? 'animate-[spin_20s_linear_infinite]' : ''}`}>
                                            <img 
                                                src="/images/disco-vinil.svg" 
                                                className="w-full h-full aspect-square object-contain select-none pointer-events-none" 
                                                alt="Disco de Vinil"
                                            />
                                            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                                <div className="w-[36%] h-[36%] aspect-square rounded-full overflow-hidden border border-white/20 shadow-2xl relative flex items-center justify-center">
                                                    {currentRetroMusic ? (
                                                        <>
                                                            <img 
                                                                src={retroCoverUrl} 
                                                                alt={currentRetroMusic?.title || 'Capa'} 
                                                                className="w-full h-full object-cover select-none pointer-events-none"
                                                                onError={(e) => { e.currentTarget.src = user?.photo || '/images/user-music.svg'; }}
                                                            />
                                                            {/* Badge preto 50% com letras brancas para legibilidade excelente */}
                                                            <div className="absolute inset-0 bg-black/50 backdrop-blur-[1px] flex flex-col items-center justify-center p-2 text-center select-none">
                                                                <span className="text-white font-black text-[8px] xs:text-[9px] sm:text-[10px] uppercase tracking-wider line-clamp-2 px-1 leading-tight drop-shadow-md">
                                                                    {currentRetroMusic?.title || 'Faixa'}
                                                                </span>
                                                                {/* Pino do centro do vinil */}
                                                                <div className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-slate-950 border border-white/60 my-0.5 sm:my-1 shadow-sm shrink-0"></div>
                                                                <span className="text-white/90 font-bold text-[6.5px] xs:text-[7.5px] sm:text-[8px] uppercase tracking-widest truncate max-w-full px-1 drop-shadow">
                                                                    {getMainGenresString(currentRetroMusic) || 'CompositorTop'}
                                                                </span>
                                                                {/* Logo branca da compositor.top abaixo do gênero */}
                                                                <img 
                                                                    src="/images/logo-branca-1000.svg" 
                                                                    alt="Compositor.top" 
                                                                    className="h-1.5 xs:h-2 sm:h-2.5 w-auto max-w-[65%] object-contain mt-0.5 sm:mt-1 drop-shadow-md opacity-90 select-none pointer-events-none" 
                                                                />
                                                            </div>
                                                        </>
                                                    ) : (
                                                        <div className="w-full h-full bg-black/50 flex flex-col items-center justify-center p-2 text-center select-none">
                                                            <span className="text-[7px] font-black text-white uppercase tracking-wider">SELECIONE</span>
                                                            <div className="w-1.5 h-1.5 rounded-full bg-white/60 mt-1"></div>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* GRUPO 2: PRÉ-GUIA E GUIA PRODUZIDA JUNTAMENTE COM A CONTAGEM REGRESSIVA */}
                                    <div className="flex flex-col items-center justify-center gap-2 relative z-20 shrink-0 mb-[20px]">
                                        {/* Audio Mode Switch (Pré-guia / Guia Produzida) */}
                                        <div 
                                            className="flex backdrop-blur-xl p-0.5 sm:p-1 rounded-full shadow-lg"
                                            style={{
                                                backgroundColor: isLightTheme ? 'rgba(0, 0, 0, 0.04)' : 'rgba(255, 255, 255, 0.06)',
                                                border: isLightTheme ? '1px solid rgba(0, 0, 0, 0.08)' : '1px solid rgba(255, 255, 255, 0.1)'
                                            }}
                                        >
                                            <button 
                                                type="button"
                                                onClick={() => handleAudioTypeChange('pre')}
                                                className="px-3.5 sm:px-4 py-1 sm:py-1.5 rounded-full text-[8px] sm:text-[9px] font-black uppercase tracking-[0.15em] transition-all duration-500 flex items-center gap-1.5 cursor-pointer"
                                                style={{
                                                    backgroundColor: playerAudioType === 'pre' 
                                                        ? (currentTheme.buttonBg || currentTheme.accentColor || '#4f46e5') 
                                                        : 'transparent',
                                                    color: playerAudioType === 'pre' 
                                                        ? (currentTheme.buttonText || '#ffffff') 
                                                        : (isLightTheme ? 'rgba(15, 23, 42, 0.55)' : 'rgba(255, 255, 255, 0.45)'),
                                                    boxShadow: playerAudioType === 'pre' ? '0 10px 15px -3px rgba(0,0,0,0.1), 0 4px 6px -4px rgba(0,0,0,0.1)' : 'none'
                                                }}
                                            >
                                                <i className={`fas fa-microphone-alt text-[9px] sm:text-[10px] ${playerAudioType === 'pre' ? 'opacity-100' : 'opacity-40'}`}></i>
                                                Pré-guia
                                            </button>
                                            <button 
                                                type="button"
                                                onClick={() => handleAudioTypeChange('prod')}
                                                className="px-3.5 sm:px-4 py-1 sm:py-1.5 rounded-full text-[8px] sm:text-[9px] font-black uppercase tracking-[0.15em] transition-all duration-500 flex items-center gap-1.5 cursor-pointer"
                                                style={{
                                                    backgroundColor: playerAudioType === 'prod' 
                                                        ? (currentTheme.buttonBg || currentTheme.accentColor || '#4f46e5') 
                                                        : 'transparent',
                                                    color: playerAudioType === 'prod' 
                                                        ? (currentTheme.buttonText || '#ffffff') 
                                                        : (isLightTheme ? 'rgba(15, 23, 42, 0.55)' : 'rgba(255, 255, 255, 0.45)'),
                                                    boxShadow: playerAudioType === 'prod' ? '0 10px 15px -3px rgba(0,0,0,0.1), 0 4px 6px -4px rgba(0,0,0,0.1)' : 'none'
                                                }}
                                            >
                                                <i className={`fas fa-compact-disc text-[9px] sm:text-[10px] ${playerAudioType === 'prod' ? 'opacity-100' : 'opacity-40'}`}></i>
                                                Guia Produzida
                                            </button>
                                        </div>

                                        {/* Contagem Regressiva */}
                                        <div className="flex items-center justify-center">
                                            {playingId ? (
                                                isOwner ? (
                                                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] sm:text-xs font-black tracking-wider uppercase bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 backdrop-blur-md shadow-md">
                                                        <i className="fas fa-unlock-alt text-emerald-400 text-xs"></i>
                                                        Audição Integral Liberada
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] sm:text-xs font-black tracking-wider uppercase bg-amber-500/25 text-amber-300 border border-amber-400/50 backdrop-blur-md shadow-xl drop-shadow">
                                                        <i className="fas fa-clock text-amber-400 text-xs animate-pulse"></i>
                                                        {(() => {
                                                            const currentTrack = currentPlaylist.find(m => m.id === playingId) || currentRetroMusic;
                                                            const limit = (isGuest && !authUser) ? 15 : 40;
                                                            const isPreview = isCurrentTrackPreview || isCurrentTrackPreviewRef.current;
                                                            const chorusStart = (isPreview || !isChorusMode)
                                                                ? 0
                                                                : ((playerAudioType === 'prod' || playerAudioType === 'playback' ? currentTrack?.chorus_settings?.prod?.start : currentTrack?.chorus_settings?.pre?.start) || 0);
                                                            const elapsedInPreview = Math.max(0, currentTime - chorusStart);
                                                            const remaining = Math.max(0, Math.min(limit, limit - Math.floor(elapsedInPreview)));
                                                            return `Contagem Regressiva: 00:${remaining < 10 ? '0' : ''}${remaining}`;
                                                        })()}
                                                    </span>
                                                )
                                            ) : (
                                                <span className="text-[10px] sm:text-xs font-black uppercase tracking-[0.25em] opacity-80" style={{ color: currentTheme.accentText }}>
                                                    Tocando Agora
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    {/* GRUPO 3: O TÍTULO */}
                                    <div className="text-center px-4 relative z-20 shrink-0 mb-[20px]">
                                        <h3 className="text-xl sm:text-2xl font-black italic tracking-tighter uppercase leading-tight drop-shadow-md music-name-font">
                                            {playingId ? (currentPlaylist.find(m => m.id === playingId)?.title || currentRetroMusic?.title) : 'Nenhuma Faixa'}
                                        </h3>
                                    </div>

                                    {/* GRUPO 4: O PLAYER (CONTROLES CENTRALIZADOS) */}
                                    {playingId && (
                                        <div className="flex items-center justify-center gap-4 sm:gap-6 relative z-30 shrink-0 mb-[20px]">
                                            <button 
                                                type="button"
                                                onClick={() => handlePrevTrack()}
                                                className="w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center transition-all duration-300 hover:scale-110 shadow-lg cursor-pointer"
                                                style={{
                                                    backgroundColor: isLightTheme ? 'rgba(0, 0, 0, 0.04)' : 'rgba(255, 255, 255, 0.06)',
                                                    color: currentTheme.wrapperText,
                                                    border: isLightTheme ? '1px solid rgba(0, 0, 0, 0.08)' : '1px solid rgba(255, 255, 255, 0.1)'
                                                }}
                                                title="Faixa Anterior"
                                            >
                                                <i className="fas fa-backward text-sm sm:text-base"></i>
                                            </button>

                                            <button 
                                                type="button"
                                                onClick={() => handlePlayToggle(currentPlaylist.find(m => m.id === playingId) || currentRetroMusic)}
                                                className={`w-[54px] h-[54px] sm:w-16 sm:h-16 rounded-full flex items-center justify-center transition-all duration-300 shadow-xl relative cursor-pointer ${!isAudioPlaying ? 'scale-105 hover:scale-110' : 'hover:scale-105'}`}
                                                style={{
                                                    backgroundColor: !isAudioPlaying 
                                                        ? (isLightTheme ? '#0f172a' : '#ffffff') 
                                                        : (isLightTheme ? 'rgba(0, 0, 0, 0.06)' : 'rgba(255, 255, 255, 0.12)'),
                                                    color: !isAudioPlaying 
                                                        ? (isLightTheme ? '#ffffff' : (currentTheme.accentColor || '#4f46e5')) 
                                                        : currentTheme.wrapperText,
                                                    border: isAudioPlaying 
                                                        ? (isLightTheme ? '1.5px solid rgba(0, 0, 0, 0.2)' : '1.5px solid rgba(255, 255, 255, 0.25)')
                                                        : 'none'
                                                }}
                                                title={isAudioPlaying ? "Pausar" : "Tocar"}
                                            >
                                                <i className={`fas ${isAudioPlaying ? 'fa-pause' : 'fa-play'} text-xl sm:text-2xl ${!isAudioPlaying ? 'ml-0.5' : ''}`}></i>
                                                
                                                {/* Pulse effect when paused */}
                                                {!isAudioPlaying && (
                                                    <div className="absolute inset-0 rounded-full bg-white/40 animate-ping pointer-events-none"></div>
                                                )}
                                            </button>

                                            <button 
                                                type="button"
                                                onClick={() => handleNextTrack()}
                                                className="w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center transition-all duration-300 hover:scale-110 shadow-lg cursor-pointer"
                                                style={{
                                                    backgroundColor: isLightTheme ? 'rgba(0, 0, 0, 0.04)' : 'rgba(255, 255, 255, 0.06)',
                                                    color: currentTheme.wrapperText,
                                                    border: isLightTheme ? '1px solid rgba(0, 0, 0, 0.08)' : '1px solid rgba(255, 255, 255, 0.1)'
                                                }}
                                                title="Próxima Faixa"
                                            >
                                                <i className="fas fa-forward text-sm sm:text-base"></i>
                                            </button>
                                        </div>
                                    )}

                                    {/* GRUPO 5: OS BOTÕES (CTA SECTION) */}
                                    <div className="flex flex-col items-center justify-center gap-2 w-full max-w-sm px-2 relative z-30 shrink-0">
                                        {!authUser && (
                                            <button 
                                                onClick={() => {
                                                    Swal.fire({
                                                        title: '<span class="music-name-font uppercase tracking-tighter">Login Necessário</span>',
                                                        html: '<p class="text-sm text-slate-400 font-bold uppercase tracking-tight">Efetue login agora para ouvir o refrão inteiro desta música e descobrir todo o seu potencial artístico.</p>',
                                                        icon: 'info',
                                                        showCancelButton: true,
                                                        confirmButtonText: 'FAZER LOGIN',
                                                        cancelButtonText: 'CONTINUAR OUVINDO',
                                                        confirmButtonColor: '#ef4444',
                                                        cancelButtonColor: '#475569',
                                                        background: '#0f172a',
                                                        color: '#fff',
                                                        customClass: {
                                                            popup: 'rounded-[30px] border border-white/10 shadow-2xl',
                                                            confirmButton: 'rounded-xl font-black px-6 py-3',
                                                            cancelButton: 'rounded-xl font-black px-6 py-3'
                                                        }
                                                    }).then((result) => {
                                                        if (result.isConfirmed) {
                                                            setAuthModalView('login');
                                                            setShowLoginModal(true);
                                                        }
                                                    });
                                                }}
                                                className="w-full py-2.5 sm:py-3 px-4 rounded-full bg-gradient-to-r from-emerald-500 to-green-600 text-white font-black text-[10px] sm:text-[11px] uppercase tracking-[0.1em] shadow-[0_8px_20px_rgba(16,185,129,0.35)] active:scale-95 transition-all flex items-center justify-center gap-2 border border-white/20 whitespace-nowrap"
                                            >
                                                <i className="fas fa-play-circle text-lg opacity-90"></i>
                                                <span>ouvir refrão inteiro</span>
                                            </button>
                                        )}

                                        {canTransact && (
                                            <div className="grid grid-cols-2 gap-2 w-full">
                                                <button 
                                                    onClick={() => {
                                                        const track = currentPlaylist.find(m => m.id === playingId);
                                                        if (track) toggleAudition(track);
                                                    }}
                                                    className="w-full py-2.5 sm:py-3 px-2 rounded-full bg-gradient-to-r from-orange-500 to-amber-600 text-white font-black text-[10px] sm:text-[11px] uppercase tracking-[0.04em] shadow-[0_8px_20px_rgba(249,115,22,0.3)] active:scale-95 transition-all flex items-center justify-center gap-1.5 border border-white/20 whitespace-nowrap min-w-0"
                                                >
                                                    <IconAudicao className="w-4 h-4 sm:w-5 sm:h-5 opacity-90 text-white shrink-0" />
                                                    <span className="truncate">+ A Audição {activeOpenAudition?.items?.length > 0 && `(${activeOpenAudition?.items?.length})`}</span>
                                                </button>

                                                <button 
                                                    disabled={!sacola.find(m => String(m.id) === String(playingId)) && sacola.length >= maxItems}
                                                    onClick={() => {
                                                        if (!sacola.find(m => String(m.id) === String(playingId)) && sacola.length >= maxItems) return;
                                                        const track = currentPlaylist.find(m => String(m.id) === String(playingId));
                                                        if (track) toggleSacola(track);
                                                    }}
                                                    title={!sacola.find(m => String(m.id) === String(playingId)) && sacola.length >= maxItems ? `Sacola cheia (máx. ${maxItems} músicas por pacote)` : ""}
                                                    className={`w-full py-2.5 sm:py-3 px-2 rounded-full font-black text-[10px] sm:text-[11px] uppercase tracking-[0.04em] backdrop-blur-md active:scale-95 transition-all flex items-center justify-center gap-1.5 border border-white/20 whitespace-nowrap min-w-0 ${
                                                        !sacola.find(m => String(m.id) === String(playingId)) && sacola.length >= 4 ? 'opacity-35 cursor-not-allowed' : ''
                                                    }`}
                                                    style={{
                                                        backgroundColor: isLightTheme ? 'rgba(0, 0, 0, 0.06)' : 'rgba(255, 255, 255, 0.12)',
                                                        color: isLightTheme ? '#0f172a' : '#ffffff',
                                                        border: isLightTheme ? '1px solid rgba(0, 0, 0, 0.15)' : '1px solid rgba(255, 255, 255, 0.2)'
                                                    }}
                                                >
                                                    <IconSacolaHits 
                                                        className="w-4 h-4 sm:w-[18px] sm:h-[18px] opacity-90 shrink-0" 
                                                        style={{ 
                                                            color: sacola.find(m => String(m.id) === String(playingId)) 
                                                                ? '#fbbf24' 
                                                                : (isLightTheme ? '#0f172a' : 'white')
                                                        }} 
                                                    />
                                                    <span className="truncate">{sacola.find(m => String(m.id) === String(playingId)) ? 'Na Sacola' : '+ Sacola de Hits'}</span>
                                                </button>
                                            </div>
                                        )}

                                        <button 
                                            type="button"
                                            onClick={(e) => {
                                                e.preventDefault();
                                                e.stopPropagation();
                                                const currentTrack = currentPlaylist.find(m => m.id === playingId);
                                                if (currentTrack) toggleWishlist(currentTrack);
                                            }}
                                            className={`w-full max-w-[260px] py-2 sm:py-2.5 px-4 rounded-full text-white font-black text-[10px] sm:text-[11px] uppercase tracking-[0.06em] active:scale-95 transition-all flex items-center justify-center gap-2 border border-white/20 whitespace-nowrap shadow-md ${wishlist.find(m => m.id == playingId) ? 'bg-red-600 shadow-red-600/30' : 'bg-[#ac22e0] shadow-purple-600/30'}`}
                                        >
                                            <i className={`fas fa-heart text-sm opacity-90 ${wishlist.find(m => m.id == playingId) ? 'text-white' : ''}`}></i>
                                            <span>{wishlist.find(m => m.id == playingId) ? 'Remover dos Desejos' : 'Hits De Desejo'}</span>
                                        </button>
                                    </div>
                                </div>
                            );
                        })()}
                </div>
            )}

            {/* BOTTOM NAV (FLOATING CAPSULE) (Ocultada quando no modo vitrola/retro) */}
            {viewMode !== 'retro' && (
            <nav 
                className="fixed bottom-[13px] left-4 right-4 z-[120] pointer-events-none flex items-center justify-center px-2"
                style={{ '--nav-hover-bg': currentTheme.baseColor || currentTheme.accentColor }}
            >
                {/* Wrapper com altura da cápsula para ancorar o botão de busca centralmente */}
                <div className="relative w-full max-w-[360px] sm:max-w-[400px] h-[54px] pointer-events-none">
                    {/* Cápsula da nav (Barra Translúcida) */}
                    <div 
                        className="relative h-full floating-nav-capsule rounded-full flex items-center justify-between px-2 sm:px-3 pointer-events-auto shadow-md backdrop-blur-xl bg-white/45 border border-white/35"
                        style={{
                            background: 'rgba(255, 255, 255, 0.45)',
                            backdropFilter: 'blur(16px)',
                            WebkitBackdropFilter: 'blur(16px)',
                            border: '1px solid rgba(255, 255, 255, 0.35)'
                        }}
                    >
                        
                        {/* 1. Vinyl / Mode Toggle */}
                        <div className="relative group/nav z-10" style={{ left: '-4px' }}>
                            <button 
                                type="button"
                                onClick={() => { if (!user?.is_blocked) setViewMode(prev => prev === 'standard' ? 'retro' : 'standard'); }}
                                className="w-11 h-11 flex items-center justify-center active:scale-90 hover:scale-105 transition-all focus:outline-none bg-white rounded-full shadow-sm cursor-pointer"
                                title="Vitrola"
                            >
                                <IconVinil 
                                    className={`w-6 h-6 transition-all duration-300 ${viewMode === 'retro' ? 'scale-110' : ''}`}
                                    style={{ color: currentTheme.baseColor || currentTheme.accentColor || '#3B82F6' }}
                                />
                            </button>
                            <span className="nav-tooltip absolute bottom-[54px] left-1/2 -translate-x-1/2 bg-slate-900/95 text-white text-[9px] font-black uppercase tracking-wide px-2 py-1 rounded-lg whitespace-nowrap opacity-0 group-hover/nav:opacity-100 pointer-events-none transition-all duration-200 shadow-xl border">Vitrola</span>
                        </div>

                        {/* 2. Heart (Favorites) */}
                        <div className="relative group/navheart z-10">
                            <button 
                                id="nav-heart"
                                type="button"
                                onClick={() => { if (!user?.is_blocked) setShowWishlistModal(true); }}
                                className="w-11 h-11 flex items-center justify-center active:scale-90 hover:scale-105 transition-all focus:outline-none relative bg-white rounded-full shadow-sm cursor-pointer"
                                title="Favoritos"
                            >
                                <i 
                                    className="fas fa-heart text-xl transition-all"
                                    style={{ color: wishlist.length > 0 ? '#ef4444' : (currentTheme.baseColor || currentTheme.accentColor || '#3B82F6') }}
                                ></i>
                                {wishlist.length > 0 && (
                                    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-green-500 text-white text-[9px] font-black flex items-center justify-center shadow-lg animate-in zoom-in duration-300">
                                        {wishlist.length}
                                    </span>
                                )}
                            </button>
                            <span className="nav-tooltip absolute bottom-[54px] left-1/2 -translate-x-1/2 bg-slate-900/95 text-white text-[9px] font-black uppercase tracking-wide px-2 py-1 rounded-lg whitespace-nowrap opacity-0 group-hover/navheart:opacity-100 pointer-events-none transition-all duration-200 shadow-xl border">Favoritos</span>
                        </div>

                        {/* 3. Spacer central para o botão de busca */}
                        <div className="w-[66px] sm:w-[72px] shrink-0"></div>

                        {/* 4. Headphones (Audição de Hits) */}
                        <div className="relative group/navaud z-10">
                            <button 
                                id="nav-audition"
                                type="button"
                                onClick={() => { 
                                    if (!user?.is_blocked && canTransact) {
                                        setViewingAuditionId(null);
                                        setPaymentView('summary');
                                        setShowAuditionModal(true);
                                    }
                                }}
                                className={`w-11 h-11 flex items-center justify-center transition-all focus:outline-none relative bg-white rounded-full shadow-sm ${
                                    canTransact 
                                        ? 'active:scale-90 hover:scale-105 cursor-pointer' 
                                        : 'opacity-40 cursor-not-allowed saturate-0 shadow-none'
                                }`}
                                disabled={!canTransact}
                                title="Audição de Hits"
                            >
                                <IconAudicao 
                                    className="w-6 h-6 transition-all duration-300 relative z-10"
                                    style={{ color: currentTheme.baseColor || currentTheme.accentColor || '#3B82F6' }}
                                />
                                {canTransact && activeOpenAudition?.items?.length > 0 && (
                                    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-blue-500 text-white text-[9px] font-black flex items-center justify-center shadow-lg animate-in zoom-in duration-300 z-20">
                                        <div className="absolute inset-0 rounded-full animate-radar-slow opacity-70 bg-blue-400 pointer-events-none"></div>
                                        <div className="absolute inset-0 rounded-full animate-radar-fast opacity-40 bg-blue-300 pointer-events-none"></div>
                                        <span className="relative z-10">{activeOpenAudition?.items?.length}</span>
                                    </span>
                                )}
                            </button>
                            {canTransact && (
                                <span className="nav-tooltip absolute bottom-[54px] left-1/2 -translate-x-1/2 bg-slate-900/95 text-white text-[9px] font-black uppercase tracking-wide px-2 py-1 rounded-lg whitespace-nowrap opacity-0 group-hover/navaud:opacity-100 pointer-events-none transition-all duration-200 shadow-xl border">Audição de Hits</span>
                            )}
                        </div>

                        {/* 5. Profile / Bio */}
                        <div className="relative group/navuser z-10" style={{ right: '-4px' }}>
                            <button 
                                type="button"
                                onClick={() => {
                                    if (!user?.is_blocked) {
                                        if (authUser) setShowBioModal(true);
                                        else setShowLoginModal(true);
                                    }
                                }}
                                className="w-11 h-11 flex items-center justify-center active:scale-90 hover:scale-105 transition-all focus:outline-none bg-white rounded-full shadow-sm cursor-pointer"
                                title="Perfil"
                            >
                                <IconUser 
                                    className="w-7 h-7"
                                    style={{ color: currentTheme.baseColor || currentTheme.accentColor || '#3B82F6' }}
                                />
                            </button>
                            <span className="nav-tooltip absolute bottom-[54px] left-1/2 -translate-x-1/2 bg-slate-900/95 text-white text-[9px] font-black uppercase tracking-wide px-2 py-1 rounded-lg whitespace-nowrap opacity-0 group-hover/navuser:opacity-100 pointer-events-none transition-all duration-200 shadow-xl border">Perfil</span>
                        </div>
                    </div>

                    {/* Botão de Busca: centralizado verticalmente na cápsula e horizontalmente */}
                    <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 group/search pointer-events-auto">
                        <button 
                            type="button"
                            className="w-[66px] h-[66px] sm:w-[70px] sm:h-[70px] rounded-full border-[3.5px] border-white shadow-xl transition-all duration-300 cursor-pointer hover:scale-105 active:scale-95 flex items-center justify-center overflow-hidden group-hover/search:shadow-2xl"
                            style={{ backgroundColor: currentTheme.baseColor || currentTheme.accentColor || '#2055d2' }}
                            onClick={() => { 
                                if (!user?.is_blocked) { 
                                    if (showSearchModal) {
                                        setShowSearchModal(false);
                                    } else {
                                        setPendingFilters(appliedFilters); 
                                        setShowSearchModal(true); 
                                    }
                                } 
                            }}
                            title="Buscar Músicas"
                        >
                            <IconLupa className="w-7 h-7 sm:w-8 sm:h-8 text-white transition-transform duration-300 group-hover/search:scale-110" />
                        </button>
                        <span className="nav-tooltip absolute bottom-[76px] left-1/2 -translate-x-1/2 bg-slate-900/95 text-white text-[9px] font-black uppercase tracking-wide px-2 py-1 rounded-lg whitespace-nowrap opacity-0 group-hover/search:opacity-100 pointer-events-none transition-all duration-200 shadow-xl border">Buscar Músicas</span>
                    </div>
                </div>
            </nav>
            )}

            {/* ── BACKDROP DE BUSCA (Abaixo do modal de filtros z-[130] e abaixo da bottom bar z-[120]) ── */}
            {showSearchModal && (
                <div 
                    className="fixed inset-0 bg-black/60 backdrop-blur-md z-[115] pointer-events-auto transition-opacity duration-300 cursor-pointer"
                    onClick={() => setShowSearchModal(false)}
                />
            )}

            {/* ── MODAL DE FILTROS DE PESQUISA (Acima de todos os elementos z-[130]) ── */}
            {showSearchModal && (
                <div 
                    className="fixed inset-x-0 bottom-[91px] sm:bottom-[93px] z-[130] flex items-end justify-center px-3 pointer-events-none animate-in slide-in-from-bottom-5 duration-300"
                >
                    {/* Painel — slideUp, fundo branco, acima da bottom bar */}
                    <div 
                        className="search-modal-panel relative w-full max-w-sm rounded-3xl shadow-2xl pointer-events-auto"
                        style={{ background: '#ffffff', border: '1px solid #e5e7eb' }}
                    >
                        {/* Header */}
                        <div className="flex items-center justify-between px-5 pt-5 pb-3">
                            <h3 className="font-black text-base text-gray-800">Filtros de pesquisa</h3>
                            <button
                                onClick={() => setShowSearchModal(false)}
                                className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-500 hover:text-gray-700 flex items-center justify-center transition-all active:scale-90 cursor-pointer"
                                title="Fechar"
                            >
                                <i className="fas fa-times text-xs" />
                            </button>
                        </div>

                        {/* Campos com divisores */}
                        <div className="px-5 overflow-y-auto" style={{ maxHeight: '52vh' }}>

                            {/* Título */}
                            <div className="search-filter-row">
                                <div className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `${currentTheme.baseColor || currentTheme.accentColor || '#6366f1'}18`, border: `1px solid ${currentTheme.baseColor || currentTheme.accentColor || '#6366f1'}30` }}>
                                    <i className="fas fa-music text-xs" style={{ color: currentTheme.baseColor || currentTheme.accentColor || '#6366f1' }} />
                                </div>
                                <span className="search-field-label">Título</span>
                                <div className="flex-1 relative">
                                    <input 
                                        type="text" 
                                        placeholder="Ex: Teu nome é santo" 
                                        value={pendingFilters.title} 
                                        onChange={e => setPendingFilters(f => ({...f, title: e.target.value}))} 
                                        className="w-full px-3 py-1.5 text-xs bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:border-indigo-500 focus:bg-white transition-all placeholder:text-gray-400 text-gray-700" 
                                    />
                                    {pendingFilters.title && (
                                        <button 
                                            type="button" 
                                            onClick={() => setPendingFilters(f => ({...f, title: ''}))} 
                                            className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-[10px] p-0.5 cursor-pointer"
                                        >
                                            <i className="fas fa-times" />
                                        </button>
                                    )}
                                </div>
                            </div>

                            {/* Letra */}
                            <div className="search-filter-row">
                                <div className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `${currentTheme.baseColor || currentTheme.accentColor || '#6366f1'}18`, border: `1px solid ${currentTheme.baseColor || currentTheme.accentColor || '#6366f1'}30` }}>
                                    <i className="fas fa-file-alt text-xs" style={{ color: currentTheme.baseColor || currentTheme.accentColor || '#6366f1' }} />
                                </div>
                                <span className="search-field-label">Letra</span>
                                <div className="flex-1 relative">
                                    <input 
                                        type="text" 
                                        placeholder="Ex: santo, glória, aleluia" 
                                        value={pendingFilters.lyrics} 
                                        onChange={e => setPendingFilters(f => ({...f, lyrics: e.target.value}))} 
                                        className="w-full px-3 py-1.5 text-xs bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:border-indigo-500 focus:bg-white transition-all placeholder:text-gray-400 text-gray-700" 
                                    />
                                    {pendingFilters.lyrics && (
                                        <button 
                                            type="button" 
                                            onClick={() => setPendingFilters(f => ({...f, lyrics: ''}))} 
                                            className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-[10px] p-0.5 cursor-pointer"
                                        >
                                            <i className="fas fa-times" />
                                        </button>
                                    )}
                                </div>
                            </div>

                            {/* Gênero */}
                            <div className="flex flex-col border-b border-gray-100 last:border-0">
                                <div className="flex items-center gap-3 py-2 w-full cursor-pointer" onClick={() => setShowGenreAccordion(!showGenreAccordion)}>
                                    <div className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `${currentTheme.baseColor || currentTheme.accentColor || '#6366f1'}18`, border: `1px solid ${currentTheme.baseColor || currentTheme.accentColor || '#6366f1'}30` }}>
                                        <i className="fas fa-guitar text-xs" style={{ color: currentTheme.baseColor || currentTheme.accentColor || '#6366f1' }} />
                                    </div>
                                    <span className="text-xs font-semibold text-gray-700 uppercase tracking-widest flex-1">Gênero</span>
                                    <div className="flex items-center gap-2">
                                        {pendingFilters.genre && pendingFilters.genre.length > 0 && (
                                            <span className="text-[9px] px-1.5 py-0.5 rounded font-black" style={{ backgroundColor: `${currentTheme.baseColor || currentTheme.accentColor || '#6366f1'}20`, color: currentTheme.baseColor || currentTheme.accentColor || '#6366f1' }}>
                                                {pendingFilters.genre.length} ativos
                                            </span>
                                        )}
                                        <i className={`fas fa-chevron-down text-[10px] text-gray-400 transition-transform ${showGenreAccordion ? 'rotate-180' : ''}`} />
                                    </div>
                                </div>
                                
                                {showGenreAccordion && (
                                    <div className="pl-10 pr-2 pb-3 flex flex-col gap-2">
                                        {/* Campo de filtro rápido de gêneros fixo no topo */}
                                        <div className="relative mb-0.5">
                                            <i className="fas fa-search absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 text-[10px]" />
                                            <input 
                                                type="text"
                                                value={genreFilterSearch}
                                                onChange={e => setGenreFilterSearch(e.target.value)}
                                                placeholder="Filtrar gêneros..."
                                                className="w-full pl-7 pr-7 py-1 text-[11px] bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:border-indigo-500 focus:bg-white transition-all placeholder:text-gray-400 text-gray-700" 
                                            />
                                            {genreFilterSearch && (
                                                <button 
                                                    type="button" 
                                                    onClick={() => setGenreFilterSearch('')} 
                                                    className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-[10px] p-0.5 cursor-pointer"
                                                >
                                                    <i className="fas fa-times" />
                                                </button>
                                            )}
                                        </div>

                                        {/* Lista rolável de gêneros */}
                                        <div className="flex flex-col gap-2 max-h-44 sm:max-h-48 overflow-y-auto pr-1">
                                            {filteredGlobalGenres?.map(parent => {
                                                const isParentActive = pendingFilters.genre?.includes(parent.name);
                                                const isSearching = !!genreFilterSearch.trim();
                                                const themeActiveColor = currentTheme.baseColor || currentTheme.accentColor || '#6366f1';
                                                return (
                                                    <details key={parent.id} open={isSearching ? true : undefined} className="group bg-gray-50 rounded-lg border border-gray-100 [&_summary::-webkit-details-marker]:hidden">
                                                        <summary className="flex items-center justify-between px-3 py-2 text-[10px] font-bold text-gray-600 uppercase tracking-widest cursor-pointer list-none select-none hover:bg-gray-100">
                                                            <div className="flex items-center gap-2 flex-1" onClick={(e) => { 
                                                                e.preventDefault(); 
                                                                setPendingFilters(f => ({
                                                                    ...f, 
                                                                    genre: f.genre?.includes(parent.name) ? f.genre.filter(g => g !== parent.name) : [...(f.genre || []), parent.name]
                                                                })); 
                                                            }}>
                                                                <div 
                                                                    className={`w-3.5 h-3.5 rounded border flex items-center justify-center flex-shrink-0 transition-colors ${isParentActive ? 'border-transparent' : 'bg-white border-gray-300'}`}
                                                                    style={isParentActive ? { backgroundColor: themeActiveColor } : {}}
                                                                >
                                                                    {isParentActive && <i className="fas fa-check text-white text-[8px]" />}
                                                                </div>
                                                                <span className="flex-1 font-bold" style={isParentActive ? { color: themeActiveColor, fontWeight: 900 } : { color: '#4b5563' }}>
                                                                    {parent.name} ({parent.count} música(s))
                                                                </span>
                                                            </div>
                                                            {parent.subgenres && parent.subgenres.length > 0 && (
                                                                <div className="p-1"><i className="fas fa-chevron-down text-gray-400 group-open:rotate-180 transition-transform" /></div>
                                                            )}
                                                        </summary>
                                                        {parent.subgenres && parent.subgenres.length > 0 && (
                                                            <div className="px-3 pb-3 flex flex-col gap-1.5 border-t border-gray-100 pt-2">
                                                                {parent.subgenres.map(sub => {
                                                                    const isSubActive = pendingFilters.genre?.includes(sub.name);
                                                                    return (
                                                                        <div key={sub.id} 
                                                                            className="flex items-center gap-2 text-[10px] py-1 cursor-pointer hover:text-indigo-500 transition-colors pl-6"
                                                                            onClick={() => setPendingFilters(f => ({
                                                                                ...f, 
                                                                                genre: f.genre?.includes(sub.name) ? f.genre.filter(g => g !== sub.name) : [...(f.genre || []), sub.name]
                                                                            }))}
                                                                        >
                                                                            <div 
                                                                                className={`w-3.5 h-3.5 rounded border flex items-center justify-center flex-shrink-0 transition-colors ${isSubActive ? 'border-transparent' : 'bg-white border-gray-300'}`}
                                                                                style={isSubActive ? { backgroundColor: themeActiveColor } : {}}
                                                                            >
                                                                                {isSubActive && <i className="fas fa-check text-white text-[8px]" />}
                                                                            </div>
                                                                            <span className="font-semibold" style={isSubActive ? { color: themeActiveColor, fontWeight: 900 } : { color: '#6b7280' }}>
                                                                                {sub.name} ({sub.count} música(s))
                                                                            </span>
                                                                        </div>
                                                                    );
                                                                })}
                                                            </div>
                                                        )}
                                                    </details>
                                                );
                                            })}
                                            {filteredGlobalGenres?.length === 0 && (
                                                <div className="text-[10px] text-gray-400 text-center py-3 italic">
                                                    Nenhum gênero encontrado
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Duração */}
                            <div className="search-filter-row">
                                <div className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `${currentTheme.baseColor || currentTheme.accentColor || '#6366f1'}18`, border: `1px solid ${currentTheme.baseColor || currentTheme.accentColor || '#6366f1'}30` }}>
                                    <i className="fas fa-clock text-xs" style={{ color: currentTheme.baseColor || currentTheme.accentColor || '#6366f1' }} />
                                </div>
                                <span className="search-field-label">Duração</span>
                                <div className="flex-1">
                                    <select 
                                        value={pendingFilters.duration} 
                                        onChange={e => setPendingFilters(f => ({...f, duration: e.target.value}))} 
                                        className="w-full px-3 py-1.5 text-xs bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:border-indigo-500 focus:bg-white transition-all text-gray-700 cursor-pointer"
                                    >
                                        <option value="">Todos</option>
                                        <option value="short">Menos de 60 segundos</option>
                                        <option value="medium">60 a 90 segundos</option>
                                        <option value="long">Mais de 90 segundos</option>
                                    </select>
                                </div>
                            </div>

                            {/* Mood */}
                            <div className="flex flex-col border-b border-gray-100 last:border-0">
                                <div className="flex items-center gap-3 py-2 w-full cursor-pointer" onClick={() => setShowMoodAccordion(!showMoodAccordion)}>
                                    <div className="w-7 h-7 rounded-full bg-yellow-100 flex items-center justify-center flex-shrink-0 border border-yellow-200">
                                        <span className="text-sm">😃</span>
                                    </div>
                                    <span className="text-xs font-semibold text-gray-700 uppercase tracking-widest flex-1">Mood</span>
                                    <div className="flex items-center gap-2">
                                        {Object.values(pendingFilters.mood).some(v => v > 0) && (
                                            <span className="text-[9px] bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded font-black">
                                                {Object.values(pendingFilters.mood).filter(v => v > 0).length} ativos
                                            </span>
                                        )}
                                        <div className="p-1"><i className={`fas fa-chevron-down text-[10px] text-gray-400 transition-transform ${showMoodAccordion ? 'rotate-180' : ''}`} /></div>
                                    </div>
                                </div>
                                
                                {showMoodAccordion && (
                                    <div className="pl-9 pr-2 pb-3 flex flex-col gap-2">
                                        {MOOD_CATEGORIES.map(category => {
                                            const visibleMoods = category.moods;
                                            if (visibleMoods.length === 0) return null;

                                            const activeCount = visibleMoods.filter(m => pendingFilters.mood[m.key] > 0).length;
                                            return (
                                                <details key={category.name} className="group bg-gray-50 rounded-lg border border-gray-100 [&_summary::-webkit-details-marker]:hidden">
                                                    <summary className="flex items-center justify-between px-3 py-2 text-[10px] font-bold text-gray-600 uppercase tracking-widest cursor-pointer list-none select-none hover:bg-gray-100">
                                                        <div className="flex items-center gap-2">
                                                            {category.name}
                                                            {activeCount > 0 && <span className="bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded font-black">{activeCount}</span>}
                                                        </div>
                                                        <i className="fas fa-chevron-down text-gray-400 group-open:rotate-180 transition-transform pointer-events-none" />
                                                    </summary>
                                                    <div className="px-3 pb-3 flex flex-col gap-3 border-t border-gray-100 pt-3">
                                                        {visibleMoods.map(mood => (
                                                            <div key={mood.key} className="flex flex-col gap-1">
                                                                <div className="flex items-center justify-between">
                                                                    <span className="text-[10px] font-bold text-gray-600">{mood.icon} {mood.label} ({availableEmotions[mood.key] || 0})</span>
                                                                    <span className="text-[10px] font-black text-gray-400">{pendingFilters.mood[mood.key]}%</span>
                                                                </div>
                                                                <input 
                                                                    type="range" 
                                                                    min="0" max="100" step="10" 
                                                                    value={pendingFilters.mood[mood.key] || 0} 
                                                                    onChange={e => setPendingFilters(f => ({
                                                                        ...f, 
                                                                        mood: { ...f.mood, [mood.key]: parseInt(e.target.value) }
                                                                    }))}
                                                                    className="w-full accent-emerald-500 h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                                                                />
                                                            </div>
                                                        ))}
                                                    </div>
                                                </details>
                                            );
                                        })}
                                        <p className="text-[9px] text-gray-400 mt-1 leading-tight">
                                            Defina o limite <strong className="text-gray-500">mínimo</strong> desejado para cada emoção.
                                        </p>
                                    </div>
                                )}
                            </div>

                            {/* Energia */}
                            <div className="search-filter-row">
                                <div className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `${currentTheme.baseColor || currentTheme.accentColor || '#6366f1'}18`, border: `1px solid ${currentTheme.baseColor || currentTheme.accentColor || '#6366f1'}30` }}>
                                    <i className="fas fa-bolt text-xs" style={{ color: currentTheme.baseColor || currentTheme.accentColor || '#6366f1' }} />
                                </div>
                                <span className="search-field-label">Energia</span>
                                <div className="flex-1">
                                    <select 
                                        value={pendingFilters.energy} 
                                        onChange={e => setPendingFilters(f => ({...f, energy: e.target.value}))} 
                                        className="w-full px-3 py-1.5 text-xs bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:border-indigo-500 focus:bg-white transition-all text-gray-700 cursor-pointer"
                                    >
                                        <option value="">Todos</option>
                                        <option value="Alta">Alta (explosiva)</option>
                                        <option value="Baixa">Baixa (intimista)</option>
                                    </select>
                                </div>
                            </div>

                            {/* Voz */}
                            <div className="flex flex-col border-b border-gray-100 last:border-0">
                                <div className="flex items-center gap-3 py-2 w-full cursor-pointer" onClick={() => setShowVocalAccordion(!showVocalAccordion)}>
                                    <div className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `${currentTheme.baseColor || currentTheme.accentColor || '#6366f1'}18`, border: `1px solid ${currentTheme.baseColor || currentTheme.accentColor || '#6366f1'}30` }}>
                                        <i className="fas fa-microphone text-xs" style={{ color: currentTheme.baseColor || currentTheme.accentColor || '#6366f1' }} />
                                    </div>
                                    <span className="text-xs font-semibold text-gray-700 uppercase tracking-widest flex-1">Voz</span>
                                    <div className="flex items-center gap-2">
                                        {Array.isArray(pendingFilters.vocal) && pendingFilters.vocal.length > 0 && (
                                            <span className="text-[9px] px-1.5 py-0.5 rounded font-black" style={{ backgroundColor: `${currentTheme.baseColor || currentTheme.accentColor || '#6366f1'}20`, color: currentTheme.baseColor || currentTheme.accentColor || '#6366f1' }}>
                                                {pendingFilters.vocal.length} {pendingFilters.vocal.length === 1 ? 'ativa' : 'ativas'}
                                            </span>
                                        )}
                                        <div className="p-1"><i className={`fas fa-chevron-down text-[10px] text-gray-400 transition-transform ${showVocalAccordion ? 'rotate-180' : ''}`} /></div>
                                    </div>
                                </div>

                                {showVocalAccordion && (
                                    <div className="pl-10 pr-2 pb-3 flex flex-wrap gap-2">
                                        {['Masculina','Feminina','Dueto','Grupo','Coral','Infantil','Falada'].map(opt => {
                                            const current = Array.isArray(pendingFilters.vocal) ? pendingFilters.vocal : [];
                                            const isOn = current.includes(opt);
                                            const themeActiveColor = currentTheme.baseColor || currentTheme.accentColor || '#6366f1';
                                            return (
                                                <button
                                                    key={opt}
                                                    type="button"
                                                    onClick={() => setPendingFilters(f => {
                                                        const cur = Array.isArray(f.vocal) ? f.vocal : [];
                                                        return { ...f, vocal: isOn ? cur.filter(v => v !== opt) : [...cur, opt] };
                                                    })}
                                                    className={`text-[11px] font-bold px-3 py-1.5 rounded-full transition-all cursor-pointer ${ isOn ? 'text-white shadow-sm' : 'bg-gray-100 text-gray-500 hover:bg-gray-200' }`}
                                                    style={isOn ? { backgroundColor: themeActiveColor } : {}}
                                                >{opt}</button>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>

                            {/* Complexidade */}
                            <div className="search-filter-row">
                                <div className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `${currentTheme.baseColor || currentTheme.accentColor || '#6366f1'}18`, border: `1px solid ${currentTheme.baseColor || currentTheme.accentColor || '#6366f1'}30` }}>
                                    <i className="fas fa-sitemap text-xs" style={{ color: currentTheme.baseColor || currentTheme.accentColor || '#6366f1' }} />
                                </div>
                                <span className="search-field-label">Complexidade</span>
                                <div className="flex-1">
                                    <select 
                                        value={pendingFilters.complexity} 
                                        onChange={e => setPendingFilters(f => ({...f, complexity: e.target.value}))} 
                                        className="w-full px-3 py-1.5 text-xs bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:border-indigo-500 focus:bg-white transition-all text-gray-700 cursor-pointer"
                                    >
                                        <option value="">Todos</option>
                                        <option value="Simples">Simples / Chiclete</option>
                                        <option value="Poetica">Poético / Complexo</option>
                                    </select>
                                </div>
                            </div>

                            {/* Refrão */}
                            <div className="search-filter-row">
                                <div className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `${currentTheme.baseColor || currentTheme.accentColor || '#6366f1'}18`, border: `1px solid ${currentTheme.baseColor || currentTheme.accentColor || '#6366f1'}30` }}>
                                    <i className="fas fa-redo text-xs" style={{ color: currentTheme.baseColor || currentTheme.accentColor || '#6366f1' }} />
                                </div>
                                <span className="search-field-label">Refrão (duração)</span>
                                <div className="flex-1">
                                    <select 
                                        value={pendingFilters.chorus} 
                                        onChange={e => setPendingFilters(f => ({...f, chorus: e.target.value}))} 
                                        className="w-full px-3 py-1.5 text-xs bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:border-indigo-500 focus:bg-white transition-all text-gray-700 cursor-pointer"
                                    >
                                        <option value="">Todos</option>
                                        <option value="small">Pequeno (&lt; 20s)</option>
                                        <option value="medium">Médio (20 - 40s)</option>
                                        <option value="large">Longo (&gt; 40s)</option>
                                    </select>
                                </div>
                            </div>

                            {/* Licenciamento */}
                            <div className="search-filter-row">
                                <div className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `${currentTheme.baseColor || currentTheme.accentColor || '#6366f1'}18`, border: `1px solid ${currentTheme.baseColor || currentTheme.accentColor || '#6366f1'}30` }}>
                                    <i className="fas fa-microphone-alt text-xs" style={{ color: currentTheme.baseColor || currentTheme.accentColor || '#6366f1' }} />
                                </div>
                                <span className="search-field-label">Licenciamento</span>
                                <div className="flex-1">
                                    <select 
                                        value={pendingFilters.licensing} 
                                        onChange={e => setPendingFilters(f => ({...f, licensing: e.target.value}))} 
                                        className="w-full px-3 py-1.5 text-xs bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:border-indigo-500 focus:bg-white transition-all text-gray-700 cursor-pointer"
                                    >
                                        <option value="">Todas</option>
                                        <option value="virgin">Nunca Licenciadas</option>
                                        <option value="licensed">Já Licenciadas</option>
                                    </select>
                                </div>
                            </div>

                        </div>

                        {/* Botões */}
                        <div className="flex gap-3 px-5 py-4">
                            <button
                                onClick={() => setPendingFilters(EMPTY_SEARCH_FILTERS)}
                                className="flex-1 py-3 rounded-2xl text-sm font-bold transition-all active:scale-95 cursor-pointer"
                                style={{ background: '#fff', border: '1.5px solid #d1d5db', color: '#374151' }}
                            >
                                Limpar filtros
                            </button>
                            <button
                                onClick={() => {
                                    handleApplySearch();
                                }}
                                className="flex-1 py-3 rounded-2xl text-sm font-black text-white shadow-lg transition-all active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
                                style={{ background: currentTheme.baseColor || currentTheme.accentColor }}
                            >
                                <i className="fas fa-search text-xs" />
                                Achar Meu Hit
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* MODALS */}
            {showBioModal && (
                <div className="absolute inset-0 z-[90] flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/40 backdrop-blur-md" onClick={() => setShowBioModal(false)}></div>
                    <div 
                        className="relative w-full max-w-sm p-8 rounded-[40px] border-2 animate-in zoom-in-95 duration-300 shadow-2xl backdrop-blur-xl"
                        style={{ backgroundColor: currentTheme.cardBg, borderColor: currentTheme.cardBorder }}
                    >
                        <button 
                            onClick={() => setShowBioModal(false)}
                            className="absolute top-6 right-6 btn-close-modal btn-rotate-x"
                        >
                            <i className="fas fa-times"></i>
                        </button>
                        <div 
                            className="w-32 h-32 rounded-full overflow-hidden border-4 shadow-2xl mx-auto mb-6 bg-white"
                            style={{ borderColor: currentTheme.accentBg }}
                        >
                            <div className="relative w-full h-full">
                                <UserProfileImage 
                                    user={user} 
                                    className="w-full h-full object-cover relative z-10" 
                                    sizes="128px"
                                />
                            </div>
                        </div>
                        <h2 className="text-2xl font-black text-center mb-2 italic tracking-tighter uppercase">{user.name}</h2>
                        <p className="text-sm leading-relaxed text-center opacity-80 mb-8 max-h-[200px] overflow-y-auto no-scrollbar">
                            Música é vida. Bem-vindo a minha vitrine musical.
                        </p>
                        {isOwner && (
                            <div className="flex flex-col gap-4 mt-2">
                                <a 
                                    href="/escritorio-virtual"
                                    target="_blank"
                                    rel="noopener"
                                    className="w-full py-4 rounded-full font-bold text-xs uppercase tracking-[0.2em] active:scale-95 transition-all flex items-center justify-center gap-3 border border-white/10 no-underline cursor-pointer" 
                                    style={{ 
                                        backgroundColor: currentTheme.accentBg, 
                                        color: currentTheme.accentText,
                                        boxShadow: `0 10px 20px ${currentTheme.accentBg}40`
                                    }}
                                    onClick={(e) => {
                                        const userAgent = window.navigator?.userAgent || '';
                                        const isMobile = /Android|iPhone|iPad|iPod/i.test(userAgent);
                                        if (isMobile) {
                                            e.preventDefault();
                                            openExternalOrApp('/escritorio-virtual');
                                        }
                                    }}
                                >
                                    <i className="fas fa-desktop opacity-70"></i>
                                    <span>Acessar Escritório Virtual</span>
                                </a>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {showLogoModal && (
                <div className="absolute inset-0 z-[90] flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/40 backdrop-blur-md" onClick={() => setShowLogoModal(false)}></div>
                    <div className={`relative w-full max-w-sm p-10 rounded-[40px] bg-white border border-slate-100 animate-in zoom-in-95 duration-500 shadow-2xl text-slate-800`}>
                        <button 
                            onClick={() => setShowLogoModal(false)}
                            className="absolute top-6 right-6 btn-close-modal btn-rotate-x"
                        >
                            <i className="fas fa-times"></i>
                        </button>
                        <a 
                            href={app_url} 
                            target="_blank" 
                            rel="noopener noreferrer" 
                            onClick={(e) => {
                                e.preventDefault();
                                openExternalOrApp(app_url || '/');
                            }}
                            className="block mb-8"
                        >
                            <img 
                                src={projectLogoHorizontal || projectLogoIcon || "/images/logocompositortop.svg"} 
                                className="w-48 max-h-16 object-contain mx-auto" 
                                alt={projectData?.name || "Compositor.top"} 
                            />
                        </a>
                        <p className="text-sm leading-relaxed text-center text-slate-500 mb-8 font-medium">
                            {projectData?.description || "A plataforma definitiva para compositores profissionais apresentarem suas obras com qualidade premium e segurança."}
                        </p>
                        <a 
                            href="/escritorio-virtual" 
                            target="_blank"
                            rel="noopener"
                            onClick={(e) => {
                                const userAgent = window.navigator?.userAgent || '';
                                const isMobile = /Android|iPhone|iPad|iPod/i.test(userAgent);
                                if (isMobile) {
                                    e.preventDefault();
                                    openExternalOrApp('/escritorio-virtual');
                                }
                            }}
                            className="flex items-center justify-center gap-3 w-full py-4 rounded-2xl bg-indigo-600 text-white font-black uppercase tracking-widest shadow-xl shadow-indigo-600/20 active:scale-95 transition-all text-[13px] no-underline cursor-pointer"
                        >
                            <i className="fas fa-laptop-code text-lg"></i>
                            Meu Escritório Virtual
                        </a>
                        
                        {authUser && (
                            <button 
                                onClick={() => {
                                    const logoutUrl = route('logout.acesso') === '#' || route('logout.acesso') === window.location.href ? '/logout-acesso' : route('logout.acesso');
                                    router.post(logoutUrl);
                                }}
                                className="w-full py-4 mt-4 rounded-2xl bg-red-50 text-red-600 font-black uppercase tracking-widest text-[11px] active:scale-95 transition-all flex items-center justify-center gap-2"
                            >
                                <i className="fas fa-sign-out-alt"></i> Sair da Conta
                            </button>
                        )}
                    </div>
                </div>
            )}

            {showGenresModal && (
                <div className="absolute inset-0 z-[90] flex items-end justify-center">
                    <div className="absolute inset-0 bg-black/20 backdrop-blur-sm" onClick={() => setShowGenresModal(false)}></div>
                    <div 
                        className="relative flex-1 rounded-[40px] border-t-2 overflow-hidden flex flex-col mt-20 shadow-2xl backdrop-blur-xl"
                        style={{ backgroundColor: currentTheme.cardBg, borderColor: currentTheme.cardBorder }}
                    >
                        <div className="p-8 border-b border-white/5 flex items-center justify-between">
                            <h2 className="text-xl font-black uppercase tracking-tighter italic">Navegar por Estilo</h2>
                            <button 
                                onClick={() => setShowGenresModal(false)} 
                                className="btn-close-modal btn-rotate-x"
                            >
                                <i className="fas fa-times"></i>
                            </button>
                        </div>
                        <div className="flex-1 overflow-y-auto p-4 space-y-3 no-scrollbar">
                            {genreGroups.map(group => (
                                <div key={group.name} className="p-5 rounded-3xl bg-white/5 border border-white/10 flex items-center justify-between group active:bg-indigo-600 transition-all">
                                    <div>
                                        <h4 className="font-black uppercase text-sm tracking-tight group-active:text-white">{group.name}</h4>
                                        <p className="text-[10px] font-bold text-slate-500 group-active:text-indigo-200 uppercase tracking-widest">{group.count} Obras Registradas</p>
                                    </div>
                                    <button 
                                        onClick={(e) => { e.stopPropagation(); playGenre(group.name); }}
                                        className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-lg group-active:bg-white group-active:text-indigo-600"
                                    >
                                        <i className="fas fa-play text-[10px]"></i>
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {showThemePicker && (
                <div className="fixed inset-0 z-[1500] flex items-center justify-center p-4 sm:p-6 animate-in fade-in zoom-in duration-300">
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-md" onClick={() => setShowThemePicker(false)}></div>
                    <div className="relative w-full max-w-[340px] sm:max-w-md p-5 sm:p-6 rounded-[32px] bg-white text-slate-900 shadow-2xl overflow-hidden flex flex-col max-h-[48vh] sm:max-h-[55vh] border border-white/20">
                        <div className="flex items-center justify-between mb-3 px-1 shrink-0">
                            <h2 className="text-sm sm:text-base font-black italic tracking-tighter uppercase leading-none">Escolha sua Atmosfera</h2>
                            <button 
                                onClick={() => setShowThemePicker(false)} 
                                className="btn-close-modal btn-rotate-x"
                                title="Fechar"
                            >
                                <i className="fas fa-times text-xs"></i>
                            </button>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-2.5 sm:gap-3 overflow-y-auto pr-1 no-scrollbar p-1 flex-1">
                            {Object.entries(themeStyles).map(([key, style]) => (
                                <button
                                    key={key}
                                    onClick={() => {
                                        setThemeKey(key);
                                        setShowThemePicker(false);
                                    }}
                                    className={`relative p-3 sm:p-4 rounded-[22px] border-2 transition-all flex flex-col items-center gap-2 active:scale-95 cursor-pointer ${themeKey === key ? 'border-indigo-600 bg-indigo-50/80 shadow-md ring-2 ring-indigo-500/20' : 'border-slate-100 hover:border-slate-200 hover:bg-slate-50'}`}
                                >
                                    <div 
                                        className="w-10 h-10 sm:w-11 sm:h-11 rounded-full border-[2.5px] border-white shadow-md overflow-hidden shrink-0 flex items-center justify-center relative" 
                                        style={{ backgroundColor: style.preview || '#000' }}
                                    >
                                        <div className="absolute inset-0 bg-gradient-to-br opacity-40 pointer-events-none" style={{ backgroundImage: `linear-gradient(to bottom right, ${style.accentColor}, transparent)` }}></div>
                                        <img 
                                            src="/images/icon-pincel-theme.svg" 
                                            className="w-4.5 h-4.5 sm:w-5 sm:h-5 object-contain relative z-10 drop-shadow-sm" 
                                            alt="Pincel" 
                                        />
                                    </div>
                                    <span className={`text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-center ${themeKey === key ? 'text-indigo-700' : 'text-slate-500'}`}>
                                        {style.name}
                                    </span>
                                    {themeKey === key && (
                                        <div className="absolute top-2 right-2 w-4.5 h-4.5 bg-indigo-600 rounded-full flex items-center justify-center text-[8px] text-white shadow-md">
                                            <i className="fas fa-check"></i>
                                        </div>
                                    )}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* LOGIN MODAL */}
            {isDeepLinkLoading && (
                <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/80 backdrop-blur-2xl animate-in fade-in duration-500">
                    <div className="text-center flex flex-col items-center gap-8">
                        <div className="w-24 h-24 relative">
                             <div className="absolute inset-0 border-4 border-white/5 rounded-full"></div>
                             <div className="absolute inset-0 border-4 border-indigo-500 rounded-full border-t-transparent animate-spin"></div>
                             <div className="absolute inset-4 rounded-full bg-indigo-500/20 flex items-center justify-center animate-pulse">
                                <i className="fas fa-music text-white text-3xl"></i>
                             </div>
                        </div>
                        <div className="space-y-3">
                            <h2 className="text-2xl sm:text-3xl font-black italic text-white uppercase tracking-tighter leading-tight">Já tô carregando sua música...</h2>
                            <p className="text-indigo-400 text-[10px] font-black uppercase tracking-[0.5em] animate-pulse">Prepare o fone de ouvido</p>
                        </div>
                    </div>
                </div>
            )}

            {showLoginModal && (
                <AuthCard 
                    mode="modal"
                    onClose={() => {
                        // Se estiver em seleção de perfil e for obrigatório, não permite fechar sem escolher ou deslogar
                        if (authUser && !auth?.activeRole) {
                            // Poderíamos mostrar um aviso, mas por ora apenas mantemos aberto
                            return;
                        }
                        setShowLoginModal(false);
                    }}
                    initialView={authModalView}
                    initialEmail={prefilledEmail}
                />
            )}

            <UnlockPreviewModal 
                isOpen={showUnlockModal}
                onClose={() => {
                    showUnlockModalRef.current = false;
                    setShowUnlockModal(false);
                    handleNextTrack();
                }}
                musicTitle={playingTrackRef.current?.title || filteredMusics?.find(m => m.id === playingId)?.title || ''}
                onSubmitEmail={(email) => {
                    setPrefilledEmail(email);
                    showUnlockModalRef.current = false;
                    setShowUnlockModal(false);
                    setAuthModalView('register');
                    showLoginModalRef.current = true;
                    setShowLoginModal(true);
                }}
                onOpenLogin={() => {
                    showUnlockModalRef.current = false;
                    setShowUnlockModal(false);
                    setAuthModalView('login');
                    showLoginModalRef.current = true;
                    setShowLoginModal(true);
                }}
            />

            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Instrument+Sans:ital,wght@0,400..700;1,400..700&display=swap');
                @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@100..900&display=swap');

                .theme-blink-effect { animation: blink 2s infinite; }
                @keyframes blink { 0%, 100% { opacity: 1; } 50% { opacity: 0.3; } }

                .editor-field-flash { animation: editor-flash 2s ease-in-out; }
                @keyframes editor-flash { 
                    0%, 100% { background-color: transparent; } 
                    25%, 75% { background-color: rgba(99, 102, 241, 0.3); border-color: #6366f1; } 
                }

                .music-name-font {
                    font-family: "Instrument Sans", ui-sans-serif, system-ui, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji" !important;
                }
                .wave-mask {
                    background: linear-gradient(to bottom, #886adf, #c084fc, #886adf);
                    -webkit-mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 160 60' preserveAspectRatio='none'%3E%3Crect x='0' y='28' width='3' height='4' fill='black'/%3E%3Crect x='5' y='25' width='3' height='10' fill='black'/%3E%3Crect x='10' y='20' width='3' height='20' fill='black'/%3E%3Crect x='15' y='10' width='3' height='40' fill='black'/%3E%3Crect x='20' y='22' width='3' height='16' fill='black'/%3E%3Crect x='25' y='18' width='3' height='24' fill='black'/%3E%3Crect x='30' y='26' width='3' height='8' fill='black'/%3E%3Crect x='35' y='5' width='3' height='50' fill='black'/%3E%3Crect x='40' y='20' width='3' height='20' fill='black'/%3E%3Crect x='45' y='12' width='3' height='36' fill='black'/%3E%3Crect x='50' y='25' width='3' height='10' fill='black'/%3E%3Crect x='55' y='15' width='3' height='30' fill='black'/%3E%3Crect x='60' y='5' width='3' height='50' fill='black'/%3E%3Crect x='65' y='22' width='3' height='16' fill='black'/%3E%3Crect x='70' y='0' width='3' height='60' fill='black'/%3E%3Crect x='75' y='25' width='3' height='10' fill='black'/%3E%3Crect x='80' y='28' width='3' height='4' fill='black'/%3E%3Crect x='85' y='22' width='3' height='16' fill='black'/%3E%3Crect x='90' y='15' width='3' height='30' fill='black'/%3E%3Crect x='95' y='5' width='3' height='50' fill='black'/%3E%3Crect x='100' y='20' width='3' height='20' fill='black'/%3E%3Crect x='105' y='12' width='3' height='36' fill='black'/%3E%3Crect x='110' y='25' width='3' height='10' fill='black'/%3E%3Crect x='115' y='5' width='3' height='50' fill='black'/%3E%3Crect x='120' y='18' width='3' height='24' fill='black'/%3E%3Crect x='125' y='22' width='3' height='16' fill='black'/%3E%3Crect x='130' y='10' width='3' height='40' fill='black'/%3E%3Crect x='135' y='25' width='3' height='10' fill='black'/%3E%3Crect x='140' y='15' width='3' height='30' fill='black'/%3E%3Crect x='145' y='5' width='3' height='50' fill='black'/%3E%3Crect x='150' y='22' width='3' height='16' fill='black'/%3E%3Crect x='155' y='27' width='3' height='6' fill='black'/%3E%3C/svg%3E");
                mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 160 60' preserveAspectRatio='none'%3E%3Crect x='0' y='28' width='3' height='4' fill='black'/%3E%3Crect x='5' y='25' width='3' height='10' fill='black'/%3E%3Crect x='10' y='20' width='3' height='20' fill='black'/%3E%3Crect x='15' y='10' width='3' height='40' fill='black'/%3E%3Crect x='20' y='22' width='3' height='16' fill='black'/%3E%3Crect x='25' y='18' width='3' height='24' fill='black'/%3E%3Crect x='30' y='26' width='3' height='8' fill='black'/%3E%3Crect x='35' y='5' width='3' height='50' fill='black'/%3E%3Crect x='40' y='20' width='3' height='20' fill='black'/%3E%3Crect x='45' y='12' width='3' height='36' fill='black'/%3E%3Crect x='50' y='25' width='3' height='10' fill='black'/%3E%3Crect x='55' y='15' width='3' height='30' fill='black'/%3E%3Crect x='60' y='5' width='3' height='50' fill='black'/%3E%3Crect x='65' y='22' width='3' height='16' fill='black'/%3E%3Crect x='70' y='0' width='3' height='60' fill='black'/%3E%3Crect x='75' y='25' width='3' height='10' fill='black'/%3E%3Crect x='80' y='28' width='3' height='4' fill='black'/%3E%3Crect x='85' y='22' width='3' height='16' fill='black'/%3E%3Crect x='90' y='15' width='3' height='30' fill='black'/%3E%3Crect x='95' y='5' width='3' height='50' fill='black'/%3E%3Crect x='100' y='20' width='3' height='20' fill='black'/%3E%3Crect x='105' y='12' width='3' height='36' fill='black'/%3E%3Crect x='110' y='25' width='3' height='10' fill='black'/%3E%3Crect x='115' y='5' width='3' height='50' fill='black'/%3E%3Crect x='120' y='18' width='3' height='24' fill='black'/%3E%3Crect x='125' y='22' width='3' height='16' fill='black'/%3E%3Crect x='130' y='10' width='3' height='40' fill='black'/%3E%3Crect x='135' y='25' width='3' height='10' fill='black'/%3E%3Crect x='140' y='15' width='3' height='30' fill='black'/%3E%3Crect x='145' y='5' width='3' height='50' fill='black'/%3E%3Crect x='150' y='22' width='3' height='16' fill='black'/%3E%3Crect x='155' y='27' width='3' height='6' fill='black'/%3E%3C/svg%3E");
                -webkit-mask-repeat: repeat-x;
                mask-repeat: repeat-x;
                -webkit-mask-size: 500px 100%;
                mask-size: 500px 100%;
                animation: waveFlow 25s linear infinite;
                }

                @keyframes waveFlow {
                    from { -webkit-mask-position: 0 center; mask-position: 0 center; }
                    to { -webkit-mask-position: -500px center; mask-position: -500px center; }
                }

                @keyframes dotAppear {
                    0%, 100% { opacity: 0.2; transform: scale(0.6); }
                    30%, 70% { opacity: 1; transform: scale(1); }
                }

                .animate-dot-small { animation: dotAppear 2.4s infinite; animation-delay: 0s; }
                .animate-dot-medium-small { animation: dotAppear 2.4s infinite; animation-delay: 0.3s; }
                .animate-dot-medium-large { animation: dotAppear 2.4s infinite; animation-delay: 0.6s; }
                .animate-dot-large { animation: dotAppear 2.4s infinite; animation-delay: 0.9s; }

                @keyframes sectionIn {
                    from { opacity: 0; transform: translateY(10px); }
                    to { opacity: 1; transform: translateY(0); }
                }

                .auth-modal-content {
                    animation: sectionIn 0.4s ease-out;
                }

                /* GRID CONTAINER - Espaçamento generoso entre os cards para separar as ações com clareza */
                .vitrine-grid-container {
                    display: grid;
                    grid-template-columns: repeat(3, minmax(0, 1fr));
                    column-gap: 22px;
                    row-gap: 28px;
                    padding: 0 16px 36px 16px;
                    justify-items: center;
                    width: 100%;
                    box-sizing: border-box;
                }
                @media (min-width: 480px) {
                    .vitrine-grid-container {
                        column-gap: 28px;
                        row-gap: 32px;
                        padding: 0 24px 36px 24px;
                    }
                }
                @media (min-width: 640px) {
                    .vitrine-grid-container {
                        grid-template-columns: repeat(auto-fill, minmax(var(--desktop-col-width, 240px), 1fr));
                        column-gap: 2.75rem;
                        row-gap: 3rem;
                        padding: 0 32px 48px 32px;
                    }
                }
                @media (min-width: 1024px) {
                    .vitrine-grid-container {
                        column-gap: 3.5rem;
                        row-gap: 3.5rem;
                        padding: 0 40px 52px 40px;
                    }
                }

                /* GRID VINYL MOCKUP - Vitrine Virtual */
                .vinyl-mockup-root-grid {
                    width: 100%;
                    max-width: 300px;
                    margin: 0 auto;
                    perspective: 1200px;
                    overflow: visible;
                    position: relative;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    aspect-ratio: 1 / 1;
                }

                .vinyl-sleeve {
                    position: relative;
                    width: 80%;
                    z-index: 20;
                    margin-left: 20px;
                }

                .vinyl-sleeve-inner {
                    border-radius: 4px;
                    border: 0.3px solid #ffffff73;
                    box-shadow: 0 5px 15px rgba(0, 0, 0, 0.2);
                    display: flex;
                    flex-direction: column;
                }

                .vinyl-disc-wrapper {
                    position: absolute;
                    right: 0;
                    top: 5%;
                    bottom: 5%;
                    width: 78%;
                    aspect-ratio: 1 / 1;
                    z-index: 10;
                    transform: translateX(var(--disc-offset, 10px)) rotate(0deg);
                    transition: all 0.7s cubic-bezier(0.4, 0, 0.2, 1);
                }

                .vinyl-label {
                    position: absolute;
                    top: 50%;
                    left: 50%;
                    transform: translate(-50%, -50%);
                    width: 32%;
                    height: 32%;
                    border-radius: 50%;
                    z-index: 15;
                    overflow: hidden;
                    container-type: size;
                    container-name: vinyl-label;
                }

                /* O disco só gira se a classe is-playing estiver presente */
                .is-playing .vinyl-disc-wrapper {
                    animation: spinDiscListing 20s linear infinite;
                    --disc-offset: 35px !important;
                    transform: translateX(var(--disc-offset)) rotate(25deg);
                }

                .is-playing .vinyl-sleeve {
                    transform: translateX(-45px) !important;
                }

                @keyframes spinDiscListing {
                    from { transform: translateX(var(--disc-offset, 10px)) rotate(0deg); }
                    to { transform: translateX(var(--disc-offset, 10px)) rotate(360deg); }
                }

                .no-scrollbar::-webkit-scrollbar { display: none; }
                .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }

                #app > div > div.w-full {
                    min-height: calc(100vh - 106px) !important;
                    margin: 53px;
                }
                @media (max-width: 1023px) {
                    #app > div > div.w-full {
                        margin: 0px !important;
                        min-height: 100vh !important;
                    }
                }

                nav.fixed {
                    margin-bottom: 13px;
                }

                .floating-nav-capsule {
                    background: rgba(255, 255, 255, 0.45) !important;
                    background-color: rgba(255, 255, 255, 0.45) !important;
                    backdrop-filter: blur(16px) !important;
                    -webkit-backdrop-filter: blur(16px) !important;
                    border: 1px solid rgba(255, 255, 255, 0.35) !important;
                    border-radius: 9999px !important;
                    box-shadow: 0 10px 30px -5px rgba(0, 0, 0, 0.15) !important;
                }

                .btn-close-modal:active { transform: scale(0.9); }
            `}</style>
        </div>
    );

    // Auto-play first song ONLY when player modal opens explicitly in vitrine and nothing is playing
    useEffect(() => {
        if (showPlayerModal && !playingId && !showAuditionModal && !viewingAuditionId && playSourceRef.current === 'vitrine') {
            // Se houver músicas filtradas ou na lista geral, toca a primeira
            const targetPlaylist = (filteredMusics && filteredMusics.length > 0) ? filteredMusics : musics;
            if (targetPlaylist && targetPlaylist.length > 0) {
                handlePlayToggle(targetPlaylist[0], false, null, null, 'vitrine');
            }
        }
    }, [showPlayerModal, playingId, filteredMusics, musics, handlePlayToggle, showAuditionModal, viewingAuditionId]);

    return (
        <div 
            className="h-screen w-screen bg-white flex flex-col items-center justify-start bg-fixed overflow-hidden" 
            style={{ 
                backgroundImage: `url('/images/login/background-form-login-home.svg')`,
                backgroundSize: '370px'
            }}
        >
            <ConsentBlocker />
            <ImageCropModal />
            <input 
                type="file" 
                id="profilePhotoInput" 
                className="hidden" 
                accept="image/*" 
                onChange={(e) => {
                    const file = e.target.files[0];
                    if (file) {
                        const event = new CustomEvent('openImageCropModal', { detail: { file } });
                        window.dispatchEvent(event);
                    }
                    e.target.value = '';
                }}
            />
            {showAmplifiedPhoto && (
                <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-slate-900/90 backdrop-blur-md" onClick={() => setShowAmplifiedPhoto(false)}></div>
                    <div className="relative w-full max-w-sm rounded-[40px] overflow-hidden animate-in fade-in zoom-in-95 duration-300 flex flex-col items-center p-6 bg-slate-800">
                        <button 
                            onClick={() => setShowAmplifiedPhoto(false)}
                            className="absolute top-8 right-8 w-10 h-10 flex items-center justify-center bg-slate-900/50 hover:bg-slate-900/80 text-white rounded-full backdrop-blur-md transition-all z-10"
                        >
                            <i className="fas fa-times"></i>
                        </button>
                        <UserProfileImage 
                            user={authUser || user} 
                            className="w-full aspect-square object-cover rounded-3xl shadow-2xl mb-6 bg-white" 
                            sizes="(max-width: 640px) 100vw, 400px"
                            loading="eager"
                        />
                        <button 
                            onClick={() => {
                                setShowAmplifiedPhoto(false);
                                document.getElementById('profilePhotoInput').click();
                            }}
                            className="w-full py-4 rounded-full font-black text-white bg-indigo-600 hover:bg-indigo-700 shadow-xl shadow-indigo-600/30 transition-all flex items-center justify-center gap-2"
                        >
                            <i className="fas fa-camera"></i>
                            Alterar Foto
                        </button>
                    </div>
                </div>
            )}
            <Head title={`${user.name} — Identidade Artística`} />

            {/* THEME EDITOR LAB PANEL (Only for Owner and in Dev mode) */}
            {isOwner && import.meta.env.DEV && (
                <div 
                    className={`fixed top-4 right-4 z-[500] transition-all duration-500 ${showThemeEditor ? 'translate-x-0' : 'translate-x-[calc(100%+20px)]'}`}
                >
                    <button 
                        onClick={() => setShowThemeEditor(!showThemeEditor)}
                        className="absolute -left-12 top-0 w-10 h-10 bg-indigo-600 text-white rounded-l-xl flex items-center justify-center shadow-lg"
                        title="Theme Editor Lab"
                    >
                        <i className={`fas ${showThemeEditor ? 'fa-chevron-right' : 'fa-paint-brush'}`}></i>
                    </button>

                    <div className="w-80 h-[90vh] bg-slate-900 border border-white/10 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-white font-sans">
                        <div className="p-4 bg-indigo-600 flex items-center justify-between">
                            <h3 className="font-bold text-sm uppercase tracking-wider">Theme Editor Lab</h3>
                            <span className="text-[10px] bg-black/20 px-2 py-1 rounded">Real-time</span>
                        </div>

                        <div className="flex-1 overflow-y-auto p-4 space-y-6 no-scrollbar">
                            {/* Selector */}
                            <div>
                                <label className="text-[10px] uppercase font-bold text-slate-400 mb-2 block">Base Theme</label>
                                <select 
                                    value={themeKey}
                                    onChange={(e) => setThemeKey(e.target.value)}
                                    className="w-full bg-slate-800 border-none rounded-lg text-sm p-2 outline-none focus:ring-2 focus:ring-indigo-500"
                                >
                                    {themeKeys.map(k => (
                                        <option key={k} value={k}>{themeStyles[k].name}</option>
                                    ))}
                                </select>
                            </div>

                            {/* Export */}
                            <div className="bg-white/5 p-3 rounded-xl border border-white/10">
                                <label className="text-[10px] uppercase font-bold text-indigo-400 mb-2 block">Configuration JSON</label>
                                <button 
                                    onClick={() => copyToClipboard(JSON.stringify({ theme: themeKey, ...editorValues }, null, 2))}
                                    className="w-full bg-indigo-600 hover:bg-indigo-500 text-[10px] font-bold uppercase py-2 rounded-lg transition-colors"
                                >
                                    Copy Export String
                                </button>
                            </div>

                            {/* Controls */}
                            {editorValues && (
                                <>
                                    <section className="space-y-4">
                                        <h4 className="text-[11px] font-black uppercase tracking-widest text-white/50 border-b border-white/5 pb-1">Environment</h4>
                                        <div id="editor-field-wrapperBg" className={`p-2 rounded-xl transition-all ${getEditorFlashClass('wrapperBg')}`} onFocus={() => setFocusedField('wrapperBg')} onBlur={() => setFocusedField(null)}>
                                            <ProColorPicker label="Page Background" value={editorValues.wrapperBg} onChange={(v) => setEditorValues({...editorValues, wrapperBg: v})} />
                                            <p className="text-[9px] text-slate-500 mt-1">Geral background da página.</p>
                                        </div>
                                        <div id="editor-field-wrapperText" className={`p-2 rounded-xl transition-all ${getEditorFlashClass('wrapperText')}`} onFocus={() => setFocusedField('wrapperText')} onBlur={() => setFocusedField(null)}>
                                            <ProColorPicker label="Texto Principal" value={editorValues.wrapperText} onChange={(v) => setEditorValues({...editorValues, wrapperText: v})} />
                                            <p className="text-[9px] text-slate-500 mt-1">Cor base dos textos.</p>
                                        </div>
                                        <div id="editor-field-gradientStart" className={`p-2 rounded-xl transition-all ${getEditorFlashClass('gradientStart')}`} onFocus={() => setFocusedField('gradientStart')} onBlur={() => setFocusedField(null)}>
                                            <ProColorPicker label="Luz Atmosférica" value={editorValues.gradientStart} onChange={(v) => setEditorValues({...editorValues, gradientStart: v})} />
                                            <p className="text-[9px] text-slate-500 mt-1">Cor do glow de fundo (Alpha recomendado).</p>
                                        </div>
                                    </section>

                                    <section className="space-y-4">
                                        <h4 className="text-[11px] font-black uppercase tracking-widest text-white/50 border-b border-white/5 pb-1">Typography & Accents</h4>
                                        <div id="editor-field-accentColor" className={`p-2 rounded-xl transition-all ${getEditorFlashClass('accentColor')}`} onFocus={() => setFocusedField('accentColor')} onBlur={() => setFocusedField(null)}>
                                            <ProColorPicker label="Highlight Primary" value={editorValues.accentColor} onChange={(v) => setEditorValues({...editorValues, accentColor: v})} />
                                            <p className="text-[9px] text-slate-500 mt-1">Cor de destaque (ícones e detalhes).</p>
                                        </div>
                                        <div id="editor-field-accentText" className={`p-2 rounded-xl transition-all ${getEditorFlashClass('accentText')}`} onFocus={() => setFocusedField('accentText')} onBlur={() => setFocusedField(null)}>
                                            <ProColorPicker label="Texto de Destaque" value={editorValues.accentText} onChange={(v) => setEditorValues({...editorValues, accentText: v})} />
                                            <p className="text-[9px] text-slate-500 mt-1">Cor de nomes e títulos importantes.</p>
                                        </div>
                                        <div id="editor-field-textMuted" className={`p-2 rounded-xl transition-all ${getEditorFlashClass('textMuted')}`} onFocus={() => setFocusedField('textMuted')} onBlur={() => setFocusedField(null)}>
                                            <ProColorPicker label="Texto Suave" value={editorValues.textMuted} onChange={(v) => setEditorValues({...editorValues, textMuted: v})} />
                                            <p className="text-[9px] text-slate-500 mt-1">Textos secundários e gêneros.</p>
                                        </div>
                                    </section>

                                    <section className="space-y-4">
                                        <h4 className="text-[11px] font-black uppercase tracking-widest text-white/50 border-b border-white/5 pb-1">Cards & Buttons</h4>
                                        <div id="editor-field-cardBg" className={`p-2 rounded-xl transition-all ${getEditorFlashClass('cardBg')}`} onFocus={() => setFocusedField('cardBg')} onBlur={() => setFocusedField(null)}>
                                            <ProColorPicker label="Fundo do Card" value={editorValues.cardBg} onChange={(v) => setEditorValues({...editorValues, cardBg: v})} />
                                            <p className="text-[9px] text-slate-500 mt-1">Cor do card (Blur ativo).</p>
                                        </div>
                                        <div id="editor-field-cardBorder" className={`p-2 rounded-xl transition-all ${getEditorFlashClass('cardBorder')}`} onFocus={() => setFocusedField('cardBorder')} onBlur={() => setFocusedField(null)}>
                                            <ProColorPicker label="Borda do Card" value={editorValues.cardBorder} onChange={(v) => setEditorValues({...editorValues, cardBorder: v})} />
                                            <p className="text-[9px] text-slate-500 mt-1">Borda fina dos elementos.</p>
                                        </div>
                                        <div id="editor-field-buttonBg" className={`p-2 rounded-xl transition-all ${getEditorFlashClass('buttonBg')}`} onFocus={() => setFocusedField('buttonBg')} onBlur={() => setFocusedField(null)}>
                                            <ProColorPicker label="Fundo Botão" value={editorValues.buttonBg} onChange={(v) => setEditorValues({...editorValues, buttonBg: v})} />
                                            <p className="text-[9px] text-slate-500 mt-1">Botão de busca/ação.</p>
                                        </div>
                                    </section>

                                    <section className="space-y-4">
                                        <h4 className="text-[11px] font-black uppercase tracking-widest text-white/50 border-b border-white/5 pb-1">Player & Tracks</h4>
                                        <div id="editor-field-trackBg" className={`p-2 rounded-xl transition-all ${getEditorFlashClass('trackBg')}`} onFocus={() => setFocusedField('trackBg')} onBlur={() => setFocusedField(null)}>
                                            <ProColorPicker label="Trilha Inativa" value={editorValues.trackBg} onChange={(v) => setEditorValues({...editorValues, trackBg: v})} />
                                            <p className="text-[9px] text-slate-500 mt-1">Fundo da música na lista.</p>
                                        </div>
                                        <div id="editor-field-trackActiveBg" className={`p-2 rounded-xl transition-all ${getEditorFlashClass('trackActiveBg')}`} onFocus={() => setFocusedField('trackActiveBg')} onBlur={() => setFocusedField(null)}>
                                            <ProColorPicker label="Trilha Ocupada" value={editorValues.trackActiveBg} onChange={(v) => setEditorValues({...editorValues, trackActiveBg: v})} />
                                            <p className="text-[9px] text-slate-500 mt-1">Fundo da música quando tocando.</p>
                                        </div>
                                        <div id="editor-field-progressColor" className={`p-2 rounded-xl transition-all ${getEditorFlashClass('progressColor')}`} onFocus={() => setFocusedField('progressColor')} onBlur={() => setFocusedField(null)}>
                                            <ProColorPicker label="Barra Progresso" value={editorValues.progressColor} onChange={(v) => setEditorValues({...editorValues, progressColor: v})} />
                                            <p className="text-[9px] text-slate-500 mt-1">Cor do preenchimento do tempo.</p>
                                        </div>
                                        <div id="editor-field-trackCounterColor" className={`p-2 rounded-xl transition-all ${getEditorFlashClass('trackCounterColor')}`} onFocus={() => setFocusedField('trackCounterColor')} onBlur={() => setFocusedField(null)}>
                                            <ProColorPicker label="Cor do Contador" value={editorValues.trackCounterColor} onChange={(v) => setEditorValues({...editorValues, trackCounterColor: v})} />
                                            <p className="text-[9px] text-slate-500 mt-1">Cor do selo que mostra o total de faixas.</p>
                                        </div>
                                        <div id="editor-field-timerBadgeBg" className={`p-2 rounded-xl transition-all ${getEditorFlashClass('timerBadgeBg')}`} onFocus={() => setFocusedField('timerBadgeBg')} onBlur={() => setFocusedField(null)}>
                                            <ProColorPicker label="Fundo do Timer" value={editorValues.timerBadgeBg} onChange={(v) => setEditorValues({...editorValues, timerBadgeBg: v})} />
                                            <p className="text-[9px] text-slate-500 mt-1">Fundo do selo "RESTA: 00:00" (use Alpha).</p>
                                        </div>
                                        <div id="editor-field-timerBadgeText" className={`p-2 rounded-xl transition-all ${getEditorFlashClass('timerBadgeText')}`} onFocus={() => setFocusedField('timerBadgeText')} onBlur={() => setFocusedField(null)}>
                                            <ProColorPicker label="Texto do Timer" value={editorValues.timerBadgeText} onChange={(v) => setEditorValues({...editorValues, timerBadgeText: v})} />
                                            <p className="text-[9px] text-slate-500 mt-1">Cor do texto do cronômetro.</p>
                                        </div>
                                    </section>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            )}

            <div className={`w-full max-w-[1023px] h-full min-h-full relative shadow-2xl overflow-hidden flex flex-col lg:rounded-[48px] lg:shadow-[0_40px_100px_rgba(0,0,0,0.4)] lg:border-[7px] lg:border-white bg-white`}>
                {renderMobilePlayer()}
            </div>
            {/* WISHLIST MODAL (Meus Favoritos) */}
            {showWishlistModal && (
                <div className="fixed inset-0 z-[1000] flex items-end sm:items-center justify-center p-0 sm:p-4">
                    <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setShowWishlistModal(false)}></div>
                    <div className="relative w-full max-w-2xl h-[85vh] sm:h-auto sm:max-h-[80vh] bg-[#f8f9fa] rounded-t-[40px] sm:rounded-[40px] overflow-hidden flex flex-col shadow-2xl animate-in slide-in-from-bottom duration-500 border border-white">
                        {/* Modal Header */}
                        <div className="px-8 pt-8 pb-4 flex items-center justify-between border-slate-100 bg-white/50 backdrop-blur-md">
                            <div className="flex items-center gap-4">
                                {viewingWishlistId ? (
                                    <button 
                                        onClick={() => setViewingWishlistId(null)}
                                        className="w-10 h-10 rounded-full bg-white border border-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-800 transition-all active:scale-90 shadow-sm"
                                    >
                                        <i className="fas fa-arrow-left text-xs"></i>
                                    </button>
                                ) : null}
                                <div className="flex flex-col">
                                    <h2 className="text-2xl font-black text-slate-800 uppercase tracking-tighter">
                                        {!viewingWishlistId ? 'Favoritos' : (wishlists.find(w => w.id === viewingWishlistId)?.name || 'Coleção')}
                                    </h2>
                                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.2em]">
                                        {!viewingWishlistId ? `${wishlists.length} coleções criadas` : `${wishlists.find(w => w.id === viewingWishlistId)?.items?.length || 0} hits nesta coleção`}
                                    </p>
                                </div>
                            </div>
                            <button 
                                onClick={() => setShowWishlistModal(false)} 
                                className="btn-close-modal btn-rotate-x"
                                title="Fechar"
                            >
                                <i className="fas fa-times"></i>
                            </button>
                        </div>

                        {/* Modal Content */}
                        <div className="flex-1 overflow-y-auto px-8 py-6 no-scrollbar bg-[#f8f9fa] relative">
                            
                            {/* FOLDERS LIST VIEW */}
                            {!viewingWishlistId && (
                                <div className="grid grid-cols-2 sm:grid-cols-3 gap-6 py-4 animate-in fade-in zoom-in duration-500">
                                    {wishlists.map((w, idx) => {
                                        const colors = ['bg-pink-500', 'bg-purple-500', 'bg-indigo-500', 'bg-blue-500', 'bg-cyan-500', 'bg-teal-500', 'bg-emerald-500', 'bg-rose-500'];
                                        const color = colors[idx % colors.length];
                                        const initials = (w?.name || '??').substring(0, 2).toUpperCase();
                                        
                                        return (
                                            <div 
                                                key={w.id}
                                                className="group relative flex flex-col items-center gap-3 p-4 rounded-[32px] hover:bg-white hover:shadow-2xl hover:shadow-slate-200 transition-all active:scale-95 cursor-pointer"
                                                onClick={() => {
                                                    setViewingWishlistId(w.id);
                                                    setActiveWishlistId(w.id);
                                                }}
                                            >
                                                {/* Action Buttons Overlay */}
                                                <div className="absolute top-4 right-4 flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-opacity z-20">
                                                    <button 
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            Swal.fire({
                                                                title: 'Renomear Coleção',
                                                                input: 'text',
                                                                inputValue: w?.name || '',
                                                                showCancelButton: true,
                                                                confirmButtonText: 'Salvar',
                                                                cancelButtonText: 'Cancelar'
                                                            }).then(result => {
                                                                if (result.isConfirmed && result.value) {
                                                                    axios.put(`/api/wishlist/${w.id}`, { name: result.value }).then(res => {
                                                                        setWishlists(prev => prev.map(list => list.id === w.id ? res.data : list));
                                                                    });
                                                                }
                                                            });
                                                        }}
                                                        className="w-8 h-8 rounded-full bg-white shadow-md flex items-center justify-center text-slate-400 hover:text-blue-500 transition-colors"
                                                    >
                                                        <i className="fas fa-pencil-alt text-[10px]"></i>
                                                    </button>
                                                    <button 
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            if (wishlists.length <= 1) {
                                                                Swal.fire('Aviso', 'Você precisa manter pelo menos uma lista de favoritos.', 'warning');
                                                                return;
                                                            }
                                                            Swal.fire({
                                                                title: 'Excluir Coleção?',
                                                                text: "Esta ação não poderá ser desfeita.",
                                                                icon: 'warning',
                                                                showCancelButton: true,
                                                                confirmButtonColor: '#ef4444',
                                                                confirmButtonText: 'Sim, excluir',
                                                                cancelButtonText: 'Cancelar'
                                                            }).then(result => {
                                                                if (result.isConfirmed) {
                                                                    axios.delete(`/api/wishlist/${w.id}`).then(() => {
                                                                        setWishlists(prev => prev.filter(list => list.id !== w.id));
                                                                        if (activeWishlistId === w.id) setActiveWishlistId(wishlists.find(list => list.id !== w.id)?.id);
                                                                    });
                                                                }
                                                            });
                                                        }}
                                                        className="w-8 h-8 rounded-full bg-white shadow-md flex items-center justify-center text-slate-400 hover:text-red-500 transition-colors"
                                                    >
                                                        <i className="fas fa-trash-alt text-[10px]"></i>
                                                    </button>
                                                </div>

                                                <div className={`w-20 h-20 rounded-full ${color} shadow-lg flex items-center justify-center text-white text-2xl font-black tracking-tighter group-hover:rotate-6 transition-transform relative`}>
                                                    {initials}
                                                    {activeWishlistId === w.id && (
                                                        <div className="absolute -top-1 -right-1 w-7 h-7 rounded-full bg-red-500 border-2 border-white flex items-center justify-center text-[10px]">
                                                            <i className="fas fa-heart"></i>
                                                        </div>
                                                    )}
                                                </div>
                                                <div className="text-center">
                                                    <h3 className="text-[11px] font-black text-slate-800 uppercase truncate max-w-[120px]">{w?.name || 'Sem Nome'}</h3>
                                                    <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">{w?.items?.length || 0} hits</p>
                                                </div>
                                            </div>
                                        );
                                    })}

                                    <button 
                                        onClick={() => {
                                            if (!authUser) {
                                                Swal.fire({
                                                    title: '<span class="music-name-font uppercase tracking-tighter">Login Necessário</span>',
                                                    html: '<p class="text-sm text-slate-400 font-bold uppercase tracking-tight">Efetue login agora para organizar seus hits preferidos em coleções ilimitadas e nunca perder sua seleção.</p>',
                                                    icon: 'info',
                                                    showCancelButton: true,
                                                    confirmButtonText: 'FAZER LOGIN',
                                                    cancelButtonText: 'CONTINUAR OUVINDO',
                                                    confirmButtonColor: '#ef4444',
                                                    cancelButtonColor: '#475569',
                                                    background: '#0f172a',
                                                    color: '#fff',
                                                    customClass: {
                                                        popup: 'rounded-[30px] border border-white/10 shadow-2xl',
                                                        confirmButton: 'rounded-xl font-black px-6 py-3',
                                                        cancelButton: 'rounded-xl font-black px-6 py-3'
                                                    }
                                                }).then((result) => {
                                                    if (result.isConfirmed) {
                                                        setAuthModalView('login');
                                                        setShowLoginModal(true);
                                                    }
                                                });
                                                return;
                                            }
                                            Swal.fire({
                                                title: 'Nome da Nova Coleção',
                                                input: 'text',
                                                inputPlaceholder: 'Ex: Meus Lançamentos 2025...',
                                                showCancelButton: true,
                                                confirmButtonText: 'Criar Pasta',
                                                cancelButtonText: 'Cancelar'
                                            }).then((result) => {
                                                if (result.isConfirmed && result.value) {
                                                    axios.post('/api/wishlist', { name: result.value }).then(res => {
                                                        setWishlists(prev => [res.data, ...prev]);
                                                        setViewingWishlistId(res.data.id);
                                                        setActiveWishlistId(res.data.id);
                                                        localStorage.setItem(`active_wishlist_${landpage.slug}_${authUser.id}`, res.data.id);
                                                    });
                                                }
                                            });
                                        }}
                                        className="group flex flex-col items-center gap-3 p-4 rounded-[32px] border-2 border-dashed border-slate-200 hover:border-slate-400 hover:bg-slate-50 transition-all active:scale-95"
                                    >
                                        <div className="w-20 h-20 rounded-full bg-slate-100 flex items-center justify-center text-slate-300 text-3xl group-hover:scale-110 transition-transform">
                                            <i className="fas fa-plus"></i>
                                        </div>
                                        <div className="text-center">
                                            <h3 className="text-[11px] font-black text-slate-400 uppercase">Nova Pasta</h3>
                                        </div>
                                    </button>
                                </div>
                            )}

                            {/* FOLDER DETAIL VIEW */}
                            {viewingWishlistId && (
                                <div className="space-y-4 animate-in slide-in-from-right duration-500">
                                    {(!wishlists.find(w => w.id === viewingWishlistId)?.items?.length) ? (
                                        <div className="h-64 flex flex-col items-center justify-center text-center opacity-20">
                                            <i className="fas fa-heart-broken text-5xl mb-4"></i>
                                            <p className="text-sm font-bold uppercase tracking-widest">Nenhum favorito nesta coleção</p>
                                        </div>
                                    ) : (
                                        <>
                                            <div className="grid grid-cols-2 gap-x-12 gap-y-10 pb-20 px-2">
                                                {(wishlists.find(w => w && w.id === viewingWishlistId)?.items || []).map((item) => {
                                                    const music = item?.music || item;
                                                    if (!music || !music.id) return null;
                                                    const isPlaying = playingId === music.id && isAudioPlaying;
                                                    return (
                                                        <div key={item.id} className="flex flex-col items-center">
                                                            {/* Vinyl Mockup Container (Dinâmico) */}
                                                            <div className="relative w-32 h-32 sm:w-40 sm:h-40 mb-4 group cursor-pointer">
                                                                {/* Vinyl Disc (Dinâmico: 10% -> 20% -> 50%) */}
                                                                <div 
                                                                    className={`absolute top-1/2 -translate-y-1/2 left-0 w-[95%] h-[95%] transition-all duration-700 z-0 flex items-center justify-center
                                                                        ${isPlaying ? 'translate-x-[50%]' : 'group-hover:translate-x-[20%] translate-x-[10%]'}
                                                                    `}
                                                                >
                                                                    <img 
                                                                        src="/images/disco-vinil.svg" 
                                                                        className={`w-full h-full object-contain drop-shadow-lg ${isPlaying ? 'animate-spin-slow' : ''}`} 
                                                                        style={{ animationDuration: '6s' }}
                                                                    />
                                                                    {/* Disc Label (Photo) */}
                                                                    <div className={`absolute w-[32%] h-[32%] rounded-full bg-white z-10 border-2 border-slate-100 shadow-inner overflow-hidden ${isPlaying ? 'animate-spin-slow' : ''}`} style={{ animationDuration: '6s' }}>
                                                                        <MusicCoverImage track={music} className="w-full h-full object-cover" sizes="120px" />
                                                                    </div>
                                                                </div>
                                                                
                                                                {/* Sleeve (Quadrado Perfeito) */}
                                                                <div 
                                                                    onClick={() => handlePlayToggle(music)}
                                                                    className="relative w-full h-full z-10 rounded-xl overflow-hidden shadow-[0_10px_25px_rgba(0,0,0,0.15)] border border-white group-hover:shadow-red-500/10 transition-all duration-500 bg-white"
                                                                >
                                                                    <MusicCoverImage 
                                                                        track={music} 
                                                                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" 
                                                                        sizes="(max-width: 640px) 200px, (max-width: 1024px) 400px, 800px" 
                                                                    />
                                                                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-40"></div>
                                                                    
                                                                    {/* Play / Pause Button Overlay - Sempre Visível */}
                                                                    <div className="absolute inset-0 flex items-center justify-center z-20 pointer-events-none">
                                                                        <button 
                                                                            type="button"
                                                                            onClick={(e) => { 
                                                                                e.preventDefault(); 
                                                                                e.stopPropagation(); 
                                                                                handlePlayToggle(music); 
                                                                            }}
                                                                            className={`w-11 h-11 sm:w-12 sm:h-12 rounded-full flex items-center justify-center shadow-2xl transition-all duration-300 active:scale-90 pointer-events-auto cursor-pointer border-2 border-white/90 backdrop-blur-md ${
                                                                                isPlaying 
                                                                                    ? 'bg-red-600 text-white shadow-red-600/50 scale-105 ring-4 ring-red-500/30' 
                                                                                    : 'bg-black/55 hover:bg-red-600 text-white shadow-black/40 hover:scale-110'
                                                                            }`}
                                                                            title={isPlaying ? "Pausar música" : "Tocar música"}
                                                                        >
                                                                            <i className={`fas ${isPlaying ? 'fa-pause' : 'fa-play'} ${isPlaying ? 'text-sm' : 'text-sm ml-0.5'}`}></i>
                                                                        </button>
                                                                    </div>

                                                                    {/* Remove Button */}
                                                                    <button 
                                                                        type="button"
                                                                        onClick={(e) => {
                                                                            e.preventDefault();
                                                                            e.stopPropagation();
                                                                            toggleWishlist(music);
                                                                        }}
                                                                        className="absolute top-2 right-2 w-7 h-7 rounded-full bg-white/70 hover:bg-red-600 text-slate-600 hover:text-white backdrop-blur-md transition-all flex items-center justify-center border border-white/40 z-30 shadow-sm active:scale-90"
                                                                        title="Remover dos favoritos"
                                                                    >
                                                                        <i className="fas fa-trash-alt text-[10px]"></i>
                                                                    </button>

                                                                    {/* + AUDIÇÃO Button */}
                                                                    {canTransact && (
                                                                        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 w-full px-3 z-30">
                                                                            <button 
                                                                                onClick={(e) => {
                                                                                    e.stopPropagation();
                                                                                    toggleAudition(music);
                                                                                }}
                                                                                className="w-full py-2 rounded-full bg-[#1ed760] hover:bg-[#1db954] text-white font-black text-[9px] uppercase tracking-wider shadow-lg flex items-center justify-center gap-2 active:scale-95 transition-all"
                                                                            >
                                                                                <i className="fas fa-headphones text-[10px]"></i>
                                                                                + Audição
                                                                            </button>
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </div>
                                                            <h3 className={`font-black uppercase text-[10px] text-center w-full truncate music-name-font px-2 tracking-tighter mb-1 transition-colors ${isPlaying ? 'text-red-500' : 'text-slate-800'}`}>{music.title}</h3>
                                                        </div>
                                                    );
                                                })}
                                            </div>

                                            {/* Action Footer for Wishlist - CTA Estilo Premium */}
                                            <div className="mt-8 pt-4 pb-6 border-t border-slate-100 flex flex-col items-center gap-5 w-full">
                                                <button 
                                                    type="button"
                                                    onClick={async () => {
                                                        const currentList = wishlists.find(w => w.id === viewingWishlistId);
                                                        if (!currentList?.items?.length) return;
                                                        
                                                        const openAuditions = auditions.filter(a => a.status === 'open');
                                                        
                                                        if (openAuditions.length > 0) {
                                                            const { value: auditionId } = await Swal.fire({
                                                                title: 'Escolha o destino',
                                                                text: 'Deseja adicionar estes hits a uma audição existente ou criar uma nova?',
                                                                input: 'select',
                                                                inputOptions: {
                                                                    'new': '+ Criar Nova Audição',
                                                                    ...Object.fromEntries(openAuditions.map(a => [a.id, a.name]))
                                                                },
                                                                inputPlaceholder: 'Selecione uma pasta...',
                                                                showCancelButton: true,
                                                                confirmButtonText: 'Converter',
                                                                cancelButtonText: 'Cancelar',
                                                                confirmButtonColor: '#ef4444'
                                                            });

                                                            if (auditionId) {
                                                                handleConvertWishlist(viewingWishlistId, auditionId === 'new' ? null : auditionId);
                                                            }
                                                        } else {
                                                            handleConvertWishlist(viewingWishlistId);
                                                        }
                                                    }}
                                                    disabled={isConvertingList}
                                                    className="group relative w-full rounded-[44px] bg-gradient-to-b from-[#ff2344] via-[#e50914] to-[#bd0612] text-white p-2.5 pr-6 sm:p-3 sm:pr-8 flex items-center justify-between shadow-[0_20px_45px_-8px_rgba(229,9,20,0.55)] hover:shadow-[0_25px_50px_-5px_rgba(229,9,20,0.7)] border-t border-white/40 border-b border-black/20 hover:scale-[1.02] active:scale-[0.98] transition-all duration-300 disabled:opacity-60 cursor-pointer overflow-hidden"
                                                >
                                                    {/* Brilho Glossy Superior */}
                                                    <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/30 to-transparent rounded-t-[44px] pointer-events-none"></div>

                                                    {/* Ícone de Fones com Ondas Sonoras dentro de círculo escuro com relevo */}
                                                    <div className="relative z-10 w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-gradient-to-b from-[#a8000f] to-[#610008] border-2 border-white/20 shadow-[inset_0_4px_8px_rgba(0,0,0,0.4)] flex items-center justify-center shrink-0">
                                                        {/* Ondas Sonoras à esquerda */}
                                                        <div className="flex flex-col gap-1 items-end -mr-0.5 text-white/90">
                                                            <span className="w-2.5 h-[2px] bg-white/80 rounded-full rotate-45 transform origin-right"></span>
                                                            <span className="w-3.5 h-[2px] bg-white rounded-full"></span>
                                                            <span className="w-2.5 h-[2px] bg-white/80 rounded-full -rotate-45 transform origin-right"></span>
                                                        </div>
                                                        <i className="fas fa-headphones text-2xl sm:text-3xl text-white drop-shadow-md ml-1"></i>
                                                    </div>

                                                    {/* Texto Central */}
                                                    <div className="relative z-10 flex flex-col items-center justify-center flex-1 px-3 text-center">
                                                        <span className="text-[10px] sm:text-xs font-black uppercase tracking-[0.18em] text-white/95 leading-tight drop-shadow-sm">
                                                            Converter Tudo em
                                                        </span>
                                                        <span className="text-2xl sm:text-[32px] font-black uppercase tracking-wider text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.35)] leading-none mt-0.5">
                                                            Audição
                                                        </span>
                                                    </div>

                                                    {/* Seta para a Direita ou Spinner */}
                                                    <div className="relative z-10 w-9 h-9 sm:w-11 sm:h-11 rounded-full flex items-center justify-center shrink-0 text-white group-hover:translate-x-1.5 transition-transform duration-300">
                                                        {isConvertingList ? (
                                                            <i className="fas fa-spinner fa-spin text-xl"></i>
                                                        ) : (
                                                            <i className="fas fa-arrow-right text-2xl sm:text-3xl drop-shadow-sm"></i>
                                                        )}
                                                    </div>
                                                </button>

                                                {/* 3 Pilares de Benefício (Rápido, Qualidade, Praticidade) */}
                                                <div className="w-full max-w-sm grid grid-cols-3 divide-x divide-slate-200/80 pt-2 pb-1 text-center select-none mx-auto">
                                                    {/* RÁPIDO */}
                                                    <div className="flex flex-col items-center justify-center px-2">
                                                        <i className="fas fa-bolt text-slate-500 text-sm mb-1.5"></i>
                                                        <span className="text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-slate-700 leading-tight">
                                                            Rápido
                                                        </span>
                                                        <span className="text-[9px] text-slate-400 font-medium leading-tight mt-0.5">
                                                            Em segundos
                                                        </span>
                                                    </div>

                                                    {/* QUALIDADE */}
                                                    <div className="flex flex-col items-center justify-center px-2">
                                                        <i className="fas fa-headphones text-slate-500 text-sm mb-1.5"></i>
                                                        <span className="text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-slate-700 leading-tight">
                                                            Qualidade
                                                        </span>
                                                        <span className="text-[9px] text-slate-400 font-medium leading-tight mt-0.5">
                                                            Som original
                                                        </span>
                                                    </div>

                                                    {/* PRATICIDADE */}
                                                    <div className="flex flex-col items-center justify-center px-2">
                                                        <i className="fas fa-heart text-slate-500 text-sm mb-1.5"></i>
                                                        <span className="text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-slate-700 leading-tight">
                                                            Praticidade
                                                        </span>
                                                        <span className="text-[9px] text-slate-400 font-medium leading-tight mt-0.5">
                                                            Onde você estiver
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                        </>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
            {/* AUDITION MODAL (Sacola de Hits) */}
            {showAuditionModal && (
                <div className="fixed inset-0 z-[1000] flex items-end sm:items-center justify-center p-0 sm:p-4">
                    <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-md" onClick={() => closeModalWithConfirmation(setShowAuditionModal)}></div>
                    <div 
                        id="checkout-modal-container"
                        className={`relative w-full max-w-2xl ${(viewingAudition && viewingAudition?.status === 'paid') ? 'h-[90vh]' : 'h-[85vh] sm:h-auto sm:max-h-[80vh]'} rounded-t-[40px] sm:rounded-[40px] overflow-hidden flex flex-col shadow-2xl animate-in slide-in-from-bottom duration-500 transition-all duration-700`}
                        style={{ 
                            backgroundColor: currentTheme.wrapperBg, 
                            color: currentTheme.wrapperText 
                        }}
                    >
                        {/* Modal Header */}
                        <div className={`px-[30px] pt-[30px] pb-4 flex items-center justify-between transition-colors duration-700 ${(viewingAudition && viewingAudition?.status === 'paid') ? '' : 'border-b border-slate-100 bg-white'}`}>
                            <div className="flex items-center gap-4">
                                {paymentView !== 'summary' || viewingAuditionId ? (
                                    <button 
                                        onClick={() => {
                                            if (paymentView !== 'summary') resetPaymentState();
                                            else { setViewingAuditionId(null); setPaymentView('summary'); }
                                        }}
                                        className={`w-10 h-10 rounded-full flex items-center justify-center transition-all active:scale-90 shadow-sm ${(viewingAudition && viewingAudition?.status === 'paid') ? 'bg-white/10 hover:bg-white/20' : 'bg-white border border-slate-100 text-slate-400 hover:text-slate-800'}`}
                                    >
                                        <i className="fas fa-arrow-left text-xs"></i>
                                    </button>
                                ) : null}
                                <div className="flex flex-col">
                                    <h2 className={`text-2xl font-black uppercase tracking-tighter transition-colors ${(viewingAudition && viewingAudition?.status === 'paid') ? 'text-white' : 'text-slate-800'}`}>
                                        {!viewingAudition ? 'Minhas Audições' : (paymentView !== 'summary' ? 'Checkout de Pagamento' : viewingAudition?.name)}
                                    </h2>
                                    <p className={`text-[10px] font-bold uppercase tracking-[0.2em] opacity-50 transition-colors ${(viewingAudition && viewingAudition?.status === 'paid') ? 'text-white' : 'text-slate-500'}`}>
                                        {!viewingAudition ? `${auditions.length} pastas criadas` : (paymentView !== 'summary' ? 'Finalize seu pedido com segurança' : `${viewingAudition?.items?.length || 0} hits nesta pasta`)}
                                    </p>
                                </div>
                            </div>
                            <button 
                                onClick={() => closeModalWithConfirmation(setShowAuditionModal)} 
                                className={(viewingAudition && viewingAudition?.status === 'paid') 
                                    ? 'w-10 h-10 rounded-full flex items-center justify-center active:scale-90 transition-all bg-white/10 hover:bg-white/20 text-white btn-rotate-x' 
                                    : 'btn-close-modal btn-rotate-x'
                                }
                            >
                                <i className="fas fa-times text-lg"></i>
                            </button>
                        </div>

                        {/* Audition Content */}
                        <div className={`flex-1 min-h-0 transition-colors duration-700 ${viewingAudition && viewingAudition?.status === 'paid' ? 'flex flex-col p-0 bg-transparent overflow-hidden' : 'flex flex-col overflow-y-auto px-4 sm:px-[30px] py-4 sm:py-[30px] bg-[#f6f6f5]'} no-scrollbar relative overscroll-contain`}>
                            {/* Backdrop Blur Overlay when payment view is active */}
                            {paymentView !== 'summary' && viewingAudition?.status !== 'paid' && (
                                <div className="absolute inset-0 z-[60] bg-slate-950/40 backdrop-blur-md animate-in fade-in duration-500 flex flex-col items-center justify-center p-4 text-center">
                                    <div className="flex flex-col items-center gap-1.5 text-white">
                                        <div className="w-10 h-10 rounded-full bg-white/10 border border-white/20 flex items-center justify-center mb-1 shadow-lg">
                                            <i className="fas fa-lock text-sm text-[#1ed760]"></i>
                                        </div>
                                        <span className="text-xs font-black uppercase tracking-wider">Checkout em Andamento</span>
                                        <span className="text-[10px] text-white/80 font-medium">Finalize o pagamento abaixo para liberar seu acesso</span>
                                    </div>
                                </div>
                            )}

                            {/* FOLDERS LIST VIEW */}
                            {!viewingAudition && (
                                <div className="grid grid-cols-2 sm:grid-cols-3 gap-6 py-4 animate-in fade-in zoom-in duration-500">
                                    {auditions.map((aud, idx) => {
                                        const colors = ['bg-blue-500', 'bg-red-500', 'bg-amber-500', 'bg-purple-500', 'bg-green-500', 'bg-cyan-500', 'bg-pink-500', 'bg-indigo-500'];
                                        const color = colors[idx % colors.length];
                                        const initials = (aud?.name || '??').substring(0, 2).toUpperCase();
                                        
                                        return (
                                            <div 
                                                key={aud.id}
                                                className="group relative flex flex-col items-center gap-3 p-4 rounded-[32px] hover:bg-white hover:shadow-2xl hover:shadow-slate-200 transition-all active:scale-95 cursor-pointer"
                                                onClick={() => {
                                                    setPaymentView('summary');
                                                    if (aud.status === 'open') {
                                                        setActiveAudition(aud.id);
                                                    } else {
                                                        setViewingAuditionId(aud.id);
                                                    }
                                                }}
                                            >
                                                 {/* Action Buttons Overlay - Hidden for PAID */}
                                                 {aud.status !== 'paid' && (
                                                    <div className="absolute top-4 right-4 flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-opacity z-20">
                                                        <button 
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                Swal.fire({
                                                                    title: 'Renomear Pasta',
                                                                    input: 'text',
                                                                    inputValue: aud?.name || '',
                                                                    showCancelButton: true,
                                                                    confirmButtonText: 'Salvar',
                                                                    cancelButtonText: 'Cancelar'
                                                                }).then(result => {
                                                                    if (result.isConfirmed && result.value) {
                                                                        axios.put(`/api/audition/${aud.id}`, { name: result.value }).then(res => {
                                                                            setAuditions(prev => prev.map(a => a.id === aud.id ? res.data.audition : a));
                                                                        });
                                                                    }
                                                                });
                                                            }}
                                                            className="w-8 h-8 rounded-full bg-white shadow-md flex items-center justify-center text-slate-400 hover:text-blue-500 transition-colors"
                                                        >
                                                            <i className="fas fa-pencil-alt text-[10px]"></i>
                                                        </button>
                                                        <button 
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                Swal.fire({
                                                                    title: 'Excluir Pasta?',
                                                                    text: "Esta ação não poderá ser desfeita.",
                                                                    icon: 'warning',
                                                                    showCancelButton: true,
                                                                    confirmButtonColor: '#ef4444',
                                                                    confirmButtonText: 'Sim, excluir',
                                                                    cancelButtonText: 'Cancelar'
                                                                }).then(result => {
                                                                    if (result.isConfirmed) {
                                                                        axios.delete(`/api/audition/${aud.id}`).then(() => {
                                                                            setAuditions(prev => prev.filter(a => a.id !== aud.id));
                                                                            if (viewingAuditionId === aud.id) setViewingAuditionId(null);
                                                                            if (activeAuditionId === aud.id) setActiveAuditionId(null);
                                                                        });
                                                                    }
                                                                });
                                                            }}
                                                            className="w-8 h-8 rounded-full bg-white shadow-md flex items-center justify-center text-slate-400 hover:text-red-500 transition-colors"
                                                        >
                                                            <i className="fas fa-trash-alt text-[10px]"></i>
                                                        </button>
                                                    </div>
                                                 )}

                                                {/* Folder Circle */}
                                                <div className={`w-20 h-20 rounded-full flex items-center justify-center text-white text-2xl font-black shadow-lg group-hover:scale-110 transition-all relative ${
                                                    aud.status === 'paid' 
                                                    ? 'bg-gradient-to-br from-emerald-400 to-teal-600 ring-4 ring-emerald-100 shadow-[0_0_20px_rgba(16,185,129,0.3)]' 
                                                    : `${color} bg-gradient-to-br from-white/20 to-transparent ring-4 ring-amber-400/40 shadow-[0_0_20px_rgba(245,158,11,0.25)]`
                                                } ${activeAuditionId === aud.id ? 'ring-4 ring-blue-400 shadow-[0_0_25px_rgba(59,130,246,0.5)] scale-105' : ''}`}>
                                                    
                                                    {/* Radar Pulse Effect for open audition cart */}
                                                    {aud.status !== 'paid' && (
                                                        <>
                                                            <div className="absolute inset-0 rounded-full animate-radar-slow opacity-60 bg-amber-400 pointer-events-none"></div>
                                                            <div className="absolute inset-0 rounded-full animate-radar-fast opacity-30 bg-amber-300 pointer-events-none"></div>
                                                        </>
                                                    )}

                                                    {/* Active Indicator Glow */}
                                                    {activeAuditionId === aud.id && (
                                                        <div className="absolute inset-0 rounded-full animate-ping bg-blue-400/20 pointer-events-none"></div>
                                                    )}

                                                    <span className="relative z-10 drop-shadow-md">{initials}</span>
                                                    
                                                    {aud.status === 'paid' ? (
                                                        <div className="absolute -top-1 -right-1 w-8 h-8 bg-white rounded-full flex items-center justify-center shadow-xl z-20 animate-in zoom-in duration-300">
                                                            <i className="fas fa-check-circle text-emerald-500 text-xl"></i>
                                                        </div>
                                                    ) : (
                                                        <div 
                                                            className="absolute -top-2.5 left-1/2 -translate-x-1/2 px-2.5 py-0.5 bg-amber-500 text-white font-black text-[9px] uppercase tracking-wider rounded-full shadow-md border-2 border-white flex items-center gap-1 z-20 whitespace-nowrap"
                                                            title="Carrinho em Aberto"
                                                        >
                                                            <i className="fas fa-shopping-cart text-[8px]"></i>
                                                            <span className="text-[8px]">Aberto</span>
                                                        </div>
                                                    )}
                                                </div>

                                                <div className="text-center relative flex flex-col items-center">
                                                    <h3 className={`text-[11px] font-black uppercase truncate max-w-[120px] transition-colors ${activeAuditionId === aud.id ? 'text-blue-600' : 'text-slate-800'}`}>
                                                        {aud?.name || 'Sem Nome'}
                                                    </h3>
                                                    {aud.status === 'paid' ? (
                                                        <div className="flex flex-col items-center mt-1">
                                                            <span className="text-[7px] font-black bg-emerald-500 text-white px-2 py-0.5 rounded-full tracking-widest uppercase shadow-sm">Adquirido</span>
                                                        </div>
                                                    ) : (
                                                        <div className="flex flex-col items-center mt-1">
                                                            <span className="text-[8px] font-black bg-slate-100 text-slate-500 border border-slate-200/60 px-2.5 py-0.5 rounded-full tracking-wider uppercase shadow-2xs font-mono">
                                                                {aud?.items?.length || 0} hits
                                                            </span>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })}

                                    <button 
                                        onClick={() => {
                                            Swal.fire({
                                                title: 'Nome da Nova Audição',
                                                input: 'text',
                                                inputPlaceholder: 'Ex: Hits Sertanejos 2024...',
                                                showCancelButton: true,
                                                confirmButtonText: 'Criar Pasta',
                                                cancelButtonText: 'Cancelar'
                                            }).then((result) => {
                                                if (result.isConfirmed && result.value) {
                                                    axios.post('/api/audition', { name: result.value }).then(res => {
                                                        const newAud = res.data.audition;
                                                        setAuditions(prev => [newAud, ...prev]);
                                                        setActiveAuditionId(newAud.id);
                                                        setViewingAuditionId(newAud.id);
                                                    });
                                                }
                                            });
                                        }}
                                        className="group flex flex-col items-center gap-3 p-4 rounded-[32px] border-2 border-dashed border-slate-200 hover:border-slate-400 hover:bg-slate-50 transition-all active:scale-95"
                                    >
                                        <div className="w-20 h-20 rounded-full bg-slate-100 flex items-center justify-center text-slate-300 text-3xl group-hover:scale-110 transition-transform">
                                            <i className="fas fa-plus"></i>
                                        </div>
                                        <div className="text-center">
                                            <h3 className="text-[11px] font-black text-slate-400 uppercase">Nova Pasta</h3>
                                        </div>
                                    </button>
                                </div>
                            )}

                            {/* FOLDER DETAIL VIEW */}
                            {viewingAudition && (
                                <div className={`${viewingAudition.status === 'paid' ? 'pb-0 flex-1 min-h-0 flex flex-col overflow-hidden' : 'space-y-4 pb-10'} animate-in slide-in-from-right duration-500`}>
                                    {/* PREMIUM PLAYER INTERFACE (IMMERSIVE THEME) */}
                                    {viewingAudition.status === 'paid' ? (
                                        <div 
                                            className="relative flex flex-col h-full overflow-hidden animate-in fade-in duration-700"
                                            style={{ backgroundColor: currentTheme.wrapperBg, color: currentTheme.wrapperText }}
                                        >
                                            
                                            {/* BACKGROUND BLUR COVER */}
                                            <div className="absolute inset-0 opacity-50 blur-[60px] pointer-events-none scale-125 transition-all duration-1000">
                                                <MusicCoverImage track={viewingAudition.items[currentFolderIndex]?.music} className="w-full h-full object-cover" sizes="200px" />
                                            </div>

                                            {/* FLOATING ACTION BUTTONS (Lateral Direita Absoluto) */}
                                            {!showFullLyrics && (
                                                <div className="absolute top-3 sm:top-4 right-3 sm:right-6 z-30 flex flex-col gap-2.5 sm:gap-3 pointer-events-auto">
                                                    {canTransact && (
                                                        <button 
                                                            id="header-sacola-audition"
                                                            onClick={() => {
                                                                if (user?.is_blocked) return;
                                                                if (sacola.length === 0) {
                                                                    Swal.fire({
                                                                        title: 'Sua sacola está vazia! 🎵',
                                                                        html: '<p style="color:#64748b;font-size:14px;">Você ainda não escolheu nenhum hit para licenciar.<br><strong style="color:#1e293b;">Explore o catálogo e adicione os hits que você quer trabalhar!</strong></p>',
                                                                        icon: 'info',
                                                                        confirmButtonText: 'Ok',
                                                                        confirmButtonColor: '#6366f1',
                                                                        customClass: {
                                                                            popup: 'rounded-[32px]',
                                                                            title: 'font-black text-slate-800',
                                                                            confirmButton: 'rounded-full px-8 py-3 uppercase tracking-widest text-[11px] font-black'
                                                                        }
                                                                    });
                                                                    return;
                                                                }
                                                                setShowSacolaModal(true);
                                                            }} 
                                                            className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 transition-all shadow-lg animate-in zoom-in duration-300 relative group backdrop-blur-sm"
                                                            style={{ color: currentTheme.wrapperText }}
                                                            title="Ver Sacola"
                                                        >
                                                            {luckyDiscount > 0 && luckyExpiry > 0 && (
                                                                <div className="absolute -left-20 top-1/2 -translate-y-1/2 bg-slate-900/90 backdrop-blur-sm px-2 py-0.5 rounded-full shadow-sm border border-white/20 flex items-center gap-1.5 pointer-events-none">
                                                                    <div className="text-[8px]">
                                                                        <LuckyMiniTimer expiry={luckyExpiry} onExpire={() => setLuckyDiscount(0)} />
                                                                    </div>
                                                                </div>
                                                            )}
                                                            <div className="relative">
                                                                <i className="fas fa-shopping-bag opacity-80 text-sm"></i>
                                                                {sacola.length > 0 && (
                                                                    <span className="absolute -top-2 -right-2 w-4 h-4 bg-green-500 text-[8px] font-black rounded-full flex items-center justify-center text-white border border-white shadow-sm">
                                                                        {/* Radar Pulse Effect on Sacola badge */}
                                                                        <div className="absolute inset-0 rounded-full animate-radar-slow opacity-70 bg-emerald-400 pointer-events-none"></div>
                                                                        <div className="absolute inset-0 rounded-full animate-radar-fast opacity-40 bg-emerald-300 pointer-events-none"></div>
                                                                        <span className="relative z-10">{sacola.length}</span>
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </button>
                                                    )}
                                                    <button 
                                                        onClick={() => setShowTracklistModal(true)} 
                                                        className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 transition-all shadow-lg backdrop-blur-sm" 
                                                        style={{ color: currentTheme.wrapperText }}
                                                        title="Músicas da Audição"
                                                    >
                                                        <i className="fas fa-list-ul opacity-60 text-sm"></i>
                                                    </button>
                                                </div>
                                            )}

                                            {/* AUDIO TYPE SELECTORS */}
                                            <div className="relative z-10 flex justify-center gap-1.5 sm:gap-2 pt-3 sm:pt-4 mb-3 sm:mb-4 w-full max-w-[240px] sm:max-w-[280px] md:max-w-[320px] mx-auto px-0">
                                                {[
                                                    { id: 'pre', label: 'Pré-guia', icon: 'fas fa-microphone-alt' },
                                                    { id: 'playback', label: 'Playback', icon: 'fas fa-music' },
                                                    { id: 'prod', label: 'Guia Produzida', icon: 'fas fa-compact-disc' }
                                                ].map(mode => (
                                                    <button 
                                                        key={mode.id}
                                                        onClick={() => {
                                                            handleAudioTypeChange(mode.id);
                                                            if (mode.id === 'pre') setShowFullLyrics(false);
                                                        }}
                                                        className={`flex-1 flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-2xl text-[6px] sm:text-[7px] font-black uppercase tracking-widest transition-all ${
                                                            playerAudioType === mode.id 
                                                            ? 'shadow-xl scale-105' 
                                                            : 'bg-white/5 opacity-40 hover:opacity-100 hover:bg-white/10'
                                                        }`}
                                                        style={{ 
                                                            backgroundColor: playerAudioType === mode.id ? currentTheme.buttonBg : 'rgba(255,255,255,0.05)',
                                                            color: playerAudioType === mode.id ? currentTheme.buttonText : currentTheme.wrapperText,
                                                            border: playerAudioType === mode.id ? `1px solid ${currentTheme.accentColor}44` : 'none'
                                                        }}
                                                    >
                                                        <i className={`${mode.icon} text-[9px]`}></i>
                                                        <span className="truncate w-full text-center">{mode.label}</span>
                                                    </button>
                                                ))}
                                            </div>

                                            {/* MAIN VIEWPORT: COVER & LYRICS */}
                                            <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 sm:px-8 pb-2 sm:pb-5 overflow-hidden">
                                                {/* COVER IMAGE WITH SCROLL SENSOR */}
                                                <div 
                                                    onWheel={handleCoverScroll}
                                                    className={`relative w-full max-w-[240px] sm:max-w-[280px] md:max-w-[320px] aspect-square rounded-[36px] sm:rounded-[40px] overflow-hidden shadow-2xl shadow-black/50 group transition-transform duration-500 hover:scale-[1.02] animate-sway ${playerAudioType !== 'prod' ? 'mb-2 sm:mb-4' : ''}`}
                                                >
                                                    <MusicCoverImage 
                                                        track={viewingAudition.items[currentFolderIndex]?.music} 
                                                        className="w-full h-full object-cover" 
                                                        sizes="(max-width: 640px) 240px, 320px"
                                                    />
                                                </div>

                                                 {playerAudioType !== 'pre' && (
                                                     <div className="mt-2 sm:mt-3 min-h-[3.5rem] sm:min-h-[4.5rem] flex flex-col items-center justify-center cursor-pointer group" onClick={() => setShowFullLyrics(true)}>
                                                         {(() => {
                                                             const music = viewingAudition.items[currentFolderIndex]?.music;
                                                             const transcription = music?.metadata?.transcription;
                                                             
                                                             // PRIORIDADE 1: Transcrição Profissional (Palavra por Palavra ou Frase)
                                                             if (transcription && Array.isArray(transcription)) {
                                                                 const currentPhrase = transcription.find(p => currentTime >= p.startTime && currentTime <= p.endTime) || transcription[0];
                                                                 if (!currentPhrase) return <p className="opacity-30">Sem letra disponível</p>;
 
                                                                 return (
                                                                     <p className="text-base sm:text-lg font-black text-center transition-colors px-6 flex flex-wrap justify-center items-center gap-x-2 gap-y-1" style={{ color: currentTheme.wrapperText }}>
                                                                         {currentPhrase.words ? currentPhrase.words.map((word, idx) => {
                                                                             const isWordActive = currentTime >= word.start && currentTime <= word.end;
                                                                             
                                                                             // Por Palavra: Mostra apenas a ativa
                                                                             if (playerLyricsMode === 'word' && !isWordActive) return null;
 
                                                                             return (
                                                                                 <span 
                                                                                     key={idx} 
                                                                                     className={`inline-block transition-all duration-300 ${isWordActive ? 'scale-110 text-white' : ''}`}
                                                                                     style={{ 
                                                                                        opacity: isWordActive ? 1 : (playerLyricsMode === 'phrase' ? 0.5 : 1),
                                                                                        textShadow: isWordActive ? '0 0 15px rgba(255,255,255,0.5)' : 'none'
                                                                                     }}
                                                                                 >
                                                                                     {word.text}
                                                                                 </span>
                                                                             );
                                                                         }) : (
                                                                             <span className="opacity-100 transition-opacity duration-300">{currentPhrase.text}</span>
                                                                         )}
                                                                     </p>
                                                                 );
                                                             }
 
                                                             // FALLBACK: Sincronia Estimada ou LRC
                                                             const lyrics = parseLyrics(music?.lyrics, duration);
                                                             const currentLine = lyrics.find((l, i) => currentTime >= l.time && (!lyrics[i+1] || currentTime < lyrics[i+1].time)) || lyrics[0];
                                                             
                                                             if (!currentLine) return <p className="opacity-30">Sem letra disponível</p>;
 
                                                             const nextTime = lyrics[lyrics.indexOf(currentLine) + 1]?.time || duration;
                                                             const lineDuration = nextTime - currentLine.time;
                                                             const lineProgress = lineDuration > 0 ? ((currentTime - currentLine.time) / lineDuration) * 100 : 0;
 
                                                             return (
                                                                 <p 
                                                                     className="text-base font-black text-center transition-colors px-6 lyrics-highlight" 
                                                                     style={{ '--progress': `${lineProgress}%`, color: currentTheme.wrapperText }}
                                                                 >
                                                                     {currentLine.text}
                                                                 </p>
                                                             );
                                                         })()}
                                                          <div className="flex items-center justify-center gap-1.5 sm:gap-2 mt-2.5 sm:mt-3 pointer-events-auto">
                                                              <button 
                                                                  type="button"
                                                                  onClick={(e) => { e.stopPropagation(); setPlayerLyricsMode('word'); }} 
                                                                  className={`px-2.5 py-1 rounded-full text-[8px] sm:text-[9px] font-black uppercase tracking-wider transition-all active:scale-95 flex items-center gap-1 shadow-xs ${
                                                                      playerLyricsMode === 'word' 
                                                                          ? 'bg-white/20 text-white border border-white/30 shadow-white/10' 
                                                                          : 'bg-white/5 text-white/50 hover:text-white hover:bg-white/10 border border-white/10'
                                                                  }`}
                                                                  style={{ color: playerLyricsMode === 'word' ? '#ffffff' : undefined }}
                                                                  title="Exibir legenda palavra por palavra"
                                                              >
                                                                  <i className="fas fa-font text-[7px] opacity-70"></i>
                                                                  <span>Por Palavra</span>
                                                              </button>
                                                              <button 
                                                                  type="button"
                                                                  onClick={(e) => { e.stopPropagation(); setPlayerLyricsMode('phrase'); }} 
                                                                  className={`px-2.5 py-1 rounded-full text-[8px] sm:text-[9px] font-black uppercase tracking-wider transition-all active:scale-95 flex items-center gap-1 shadow-xs ${
                                                                      playerLyricsMode === 'phrase' 
                                                                          ? 'bg-white/20 text-white border border-white/30 shadow-white/10' 
                                                                          : 'bg-white/5 text-white/50 hover:text-white hover:bg-white/10 border border-white/10'
                                                                  }`}
                                                                  style={{ color: playerLyricsMode === 'phrase' ? '#ffffff' : undefined }}
                                                                  title="Exibir legenda frase por frase"
                                                              >
                                                                  <i className="fas fa-bars-staggered text-[7px] opacity-70"></i>
                                                                  <span>Por Frase</span>
                                                              </button>
                                                              <button 
                                                                  type="button"
                                                                  onClick={(e) => { e.stopPropagation(); setShowFullLyrics(true); }} 
                                                                  className="px-2.5 py-1 rounded-full text-[8px] sm:text-[9px] font-black uppercase tracking-wider transition-all active:scale-95 bg-white/10 hover:bg-white/20 text-white/80 hover:text-white border border-white/15 flex items-center gap-1 shadow-xs backdrop-blur-sm"
                                                                  title="Abrir Letra Completa"
                                                              >
                                                                  <i className="fas fa-align-left text-[7px] opacity-70"></i>
                                                                  <span>Letra Completa</span>
                                                              </button>
                                                          </div>
                                                     </div>
                                                 )}

                                                 {/* Botão Praticar Sempre Visível (Desabilitado para Músicas Instrumentais) */}
                                                 {(() => {
                                                     const activeMusic = viewingAudition?.items?.[currentFolderIndex]?.music 
                                                         || currentPlaylist.find(m => m.id === playingId) 
                                                         || playingTrackRef.current;
                                                     const isInstrumental = Boolean(
                                                         activeMusic?.is_instrumental && 
                                                         activeMusic.is_instrumental !== '0' && 
                                                         activeMusic.is_instrumental !== 'false'
                                                     );

                                                     return (
                                                         <div 
                                                             style={{ marginTop: '20px' }}
                                                             className="flex items-center justify-center pointer-events-auto animate-in fade-in zoom-in-95 duration-200"
                                                         >
                                                             <button 
                                                                 type="button"
                                                                 disabled={isInstrumental}
                                                                 onClick={(e) => {
                                                                     e.stopPropagation();
                                                                     if (isInstrumental) return;

                                                                     // Interrompe imediatamente qualquer reprodução em andamento antes de abrir o Karaokê
                                                                     if (audioRef.current) {
                                                                         audioRef.current.onloadedmetadata = null;
                                                                         audioRef.current.pause();
                                                                         try {
                                                                             audioRef.current.currentTime = 0;
                                                                         } catch (_) {}
                                                                     }
                                                                     setIsAudioPlaying(false);
                                                                     setCurrentTime(0);

                                                                     setPlayerAudioType('playback');
                                                                     playerAudioTypeRef.current = 'playback';
                                                                     setKaraokeAudioMode('playback');
                                                                     karaokeAudioModeRef.current = 'playback';

                                                                     if (activeMusic) {
                                                                         handleOpenKaraokeMode(activeMusic);
                                                                     }
                                                                 }}
                                                                 style={{ 
                                                                     border: isInstrumental ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid #caae87' 
                                                                 }}
                                                                 className={`px-5 py-2 rounded-full flex items-center justify-center gap-2 transition-all font-black text-xs uppercase tracking-wider ${
                                                                     isInstrumental
                                                                         ? 'opacity-40 grayscale cursor-not-allowed bg-white/10 text-white/40 shadow-none pointer-events-auto'
                                                                         : 'bg-gradient-to-tr from-amber-500 via-orange-500 to-rose-500 hover:scale-105 active:scale-95 shadow-xl text-white cursor-pointer'
                                                                 }`}
                                                                 title={isInstrumental ? "Indisponível para músicas instrumentais" : "Praticar no Karaokê"}
                                                             >
                                                                 <i className={`fas fa-microphone-lines text-sm ${isInstrumental ? 'text-white/30' : 'text-yellow-200'}`}></i>
                                                                 <span>Praticar</span>
                                                             </button>
                                                         </div>
                                                     );
                                                 })()}
                                            </div>

                                            {/* PLAYER FOOTER: METADATA, PROGRESS & CONTROLS */}
                                            <div className="relative z-10 px-4 sm:px-8 pb-2 sm:pb-4 space-y-3 sm:space-y-4 flex flex-col justify-end flex-shrink-0">
                                                
                                                {/* METADATA */}
                                                <div className="flex items-center justify-between gap-4">
                                                    <div className="flex-1 min-w-0">
                                                        <h1 className="text-xl sm:text-2xl font-black tracking-tighter leading-tight break-words music-name-font" style={{ color: currentTheme.wrapperText }} title={viewingAudition.items[currentFolderIndex]?.music?.title}>
                                                            {viewingAudition.items[currentFolderIndex]?.music?.title}
                                                        </h1>
                                                        <p className="text-[10px] sm:text-xs font-bold opacity-40 truncate mt-0.5 uppercase tracking-widest" style={{ color: currentTheme.wrapperText }}>
                                                            {formatComposers(null, viewingAudition.items[currentFolderIndex]?.music)}
                                                        </p>
                                                    </div>
                                                    <div className="flex gap-5">
                                                        <button 
                                                            onClick={() => {
                                                                const music = viewingAudition.items[currentFolderIndex]?.music;
                                                                const shareUrl = `${window.location.origin}/p/${landpage.slug}?play=${music.id}&type=${playerAudioType}`;
                                                                navigator.clipboard.writeText(shareUrl);
                                                                Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'Link de compartilhamento copiado!', showConfirmButton: false, timer: 2000 });
                                                            }}
                                                            className="opacity-40 hover:opacity-100 transition-all"
                                                            style={{ color: currentTheme.wrapperText }}
                                                        >
                                                            <i className="fas fa-share-alt text-lg"></i>
                                                        </button>
                                                    </div>
                                                </div>

                                                {/* PROGRESS BAR WITH DRAG SUPPORT */}
                                                <div className="space-y-2">
                                                    <div 
                                                        onClick={handleSeek}
                                                        onPointerDown={(e) => { e.stopPropagation(); handleSeekPointerDown(e); }}
                                                        onPointerMove={handleSeekPointerMove}
                                                        onPointerUp={handleSeekPointerUp}
                                                        onPointerCancel={handleSeekPointerUp}
                                                        className="relative h-5 w-full flex items-center cursor-pointer group select-none"
                                                        style={{ touchAction: 'none' }}
                                                    >
                                                        {/* Track rail */}
                                                        <div className="h-2 w-full bg-white/10 rounded-full overflow-hidden relative">
                                                            <div 
                                                                className="h-full rounded-full transition-all duration-100"
                                                                style={{ width: `${Math.min(100, (currentTime / (duration || 1)) * 100)}%`, backgroundColor: currentTheme.accentColor }}
                                                            />
                                                        </div>
                                                        {/* Bolinha de drag visual (circular completa sem corte) */}
                                                        <div 
                                                            className="absolute top-1/2 -translate-y-1/2 w-4 h-4 bg-white rounded-full shadow-lg border border-slate-200 cursor-grab active:cursor-grabbing z-[30] pointer-events-auto transition-transform hover:scale-125"
                                                            style={{ left: `calc(${Math.min(100, (currentTime / (duration || 1)) * 100)}% - 8px)` }}
                                                        />
                                                    </div>
                                                    <div className="flex justify-between text-[10px] font-black font-mono opacity-40 tracking-widest" style={{ color: currentTheme.wrapperText }}>
                                                        <span>{formatTime(currentTime)}</span>
                                                        <span>{formatTime(duration)}</span>
                                                    </div>
                                                </div>

                                                {/* MAIN CONTROLS */}
                                                <div className="flex items-center justify-between -mt-4">
                                                    <button 
                                                        onClick={() => setPlayerRepeatMode(playerRepeatMode === 'all' ? 'one' : (playerRepeatMode === 'one' ? 'none' : 'all'))}
                                                        className={`p-2 transition-all ${playerRepeatMode !== 'none' ? 'opacity-100' : 'opacity-20'}`}
                                                        style={{ color: currentTheme.wrapperText }}
                                                    >
                                                        <i className={`fas ${playerRepeatMode === 'one' ? 'fa-redo-alt' : 'fa-redo'} text-sm`}></i>
                                                        {playerRepeatMode === 'one' && <span className="text-[6px] absolute ml-0.5 mt-2 font-black">1</span>}
                                                    </button>

                                                    <div className="flex items-center gap-6 sm:gap-8">
                                                        <button 
                                                            onClick={() => {
                                                                setCurrentFolderIndex(0);
                                                                const nextMusic = viewingAudition.items[0]?.music;
                                                                if (nextMusic) {
                                                                    handlePlayToggle(nextMusic, true, null, playerAudioType, 'audition');
                                                                }
                                                            }} 
                                                            className="opacity-40 hover:opacity-100 transition-all" 
                                                            style={{ color: currentTheme.wrapperText }} 
                                                            title="Primeira"
                                                        >
                                                            <i className="fas fa-step-backward text-xs"></i>
                                                        </button>
                                                        <button 
                                                            onClick={() => {
                                                                const newIdx = (currentFolderIndex - 1 + viewingAudition.items.length) % viewingAudition.items.length;
                                                                setCurrentFolderIndex(newIdx);
                                                                const nextMusic = viewingAudition.items[newIdx]?.music;
                                                                if (nextMusic) {
                                                                    handlePlayToggle(nextMusic, true, null, playerAudioType, 'audition');
                                                                }
                                                            }} 
                                                            className="hover:scale-110 transition-transform" 
                                                            style={{ color: currentTheme.wrapperText }}
                                                        >
                                                            <i className="fas fa-backward text-lg"></i>
                                                        </button>
                                                        
                                                        <button 
                                                            onClick={() => handlePlayToggle(viewingAudition.items[currentFolderIndex]?.music, false, null, null, 'audition')}
                                                            className={`w-16 h-16 rounded-full flex items-center justify-center shadow-[0_10px_30px_rgba(0,0,0,0.2)] hover:scale-105 active:scale-90 transition-all ${isAudioPlaying ? 'ring-4 ring-white/20' : ''}`}
                                                            style={{ 
                                                                backgroundColor: isAudioPlaying ? currentTheme.accentColor : currentTheme.buttonBg, 
                                                                color: isAudioPlaying ? '#ffffff' : currentTheme.buttonText 
                                                            }}
                                                        >
                                                            <i className={`fas ${isAudioPlaying ? 'fa-pause' : 'fa-play'} text-xl ${!isAudioPlaying ? 'ml-1' : ''}`}></i>
                                                        </button>
 
                                                        <button 
                                                            onClick={() => {
                                                                const newIdx = (currentFolderIndex + 1) % viewingAudition.items.length;
                                                                setCurrentFolderIndex(newIdx);
                                                                const nextMusic = viewingAudition.items[newIdx]?.music;
                                                                if (nextMusic) {
                                                                    handlePlayToggle(nextMusic, true, null, playerAudioType, 'audition');
                                                                }
                                                            }} 
                                                            className="hover:scale-110 transition-transform" 
                                                            style={{ color: currentTheme.wrapperText }}
                                                        >
                                                            <i className="fas fa-forward text-lg"></i>
                                                        </button>
                                                        <button 
                                                            onClick={() => {
                                                                const lastIdx = viewingAudition.items.length - 1;
                                                                setCurrentFolderIndex(lastIdx);
                                                                const nextMusic = viewingAudition.items[lastIdx]?.music;
                                                                if (nextMusic) {
                                                                    handlePlayToggle(nextMusic, true, null, playerAudioType, 'audition');
                                                                }
                                                            }} 
                                                            className="opacity-40 hover:opacity-100 transition-all" 
                                                            style={{ color: currentTheme.wrapperText }} 
                                                            title="Última"
                                                        >
                                                            <i className="fas fa-step-forward text-xs"></i>
                                                        </button>
                                                    </div>

                                                    {/* Volume Control */}
                                                    <div className="relative group/volume flex items-center justify-center p-2">
                                                        <button 
                                                            onClick={(e) => { 
                                                                e.stopPropagation(); 
                                                                const audio = audioRef.current;
                                                                if (audio) {
                                                                    const newVol = (audio.volume === 0 || uiVolume === 0) ? 1 : 0;
                                                                    userVolumeRef.current = newVol;
                                                                    audio.muted = (newVol === 0);
                                                                    audio.volume = newVol;
                                                                    audioPitchEngine.setVolume(newVol);
                                                                    setUiVolume(newVol);
                                                                }
                                                            }} 
                                                            className="opacity-40 hover:opacity-100 transition-all active:scale-90"
                                                            style={{ color: currentTheme.wrapperText }}
                                                            title="Volume"
                                                        >
                                                            <i className={`fas ${uiVolume === 0 ? 'fa-volume-mute' : uiVolume < 0.5 ? 'fa-volume-down' : 'fa-volume-up'} text-sm`}></i>
                                                        </button>
                                                        
                                                        {/* Volume Slider Dropdown */}
                                                        <div className="volume-tooltip absolute bottom-full left-1/2 -translate-x-1/2 pb-4 hidden group-hover/volume:flex z-50">
                                                            <div 
                                                                className="flex items-center justify-center bg-black/80 backdrop-blur-md rounded-xl w-8 h-24 shadow-xl border border-white/10"
                                                                onClick={(e) => e.stopPropagation()}
                                                                onPointerDown={(e) => e.stopPropagation()}
                                                            >
                                                                <input 
                                                                    type="range" 
                                                                    min="0" max="1" step="0.01"
                                                                    value={uiVolume}
                                                                    onChange={(e) => {
                                                                        e.stopPropagation();
                                                                        const val = parseFloat(e.target.value);
                                                                        userVolumeRef.current = val;
                                                                        if (audioRef.current) {
                                                                            audioRef.current.muted = (val === 0);
                                                                            audioRef.current.volume = val;
                                                                        }
                                                                        audioPitchEngine.setVolume(val);
                                                                        setUiVolume(val);
                                                                    }}
                                                                    className="w-16 h-1 bg-white/20 rounded-full appearance-none outline-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:rounded-full -rotate-90 origin-center"
                                                                />
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* TRACK CAROUSEL (MINI THUMBNAILS) */}
                                                <div className="relative group/carousel">
                                                    <div 
                                                        id="track-carousel-scroll"
                                                        className="flex items-center gap-3 overflow-x-auto no-scrollbar scroll-smooth py-2 px-1"
                                                    >
                                                        {viewingAudition.items.map((item, idx) => {
                                                            const music = item.music;
                                                            const isActive = currentFolderIndex === idx;
                                                            const isInSacola = music ? sacola.some(m => m.id === music.id) : false;
                                                            const ringClass = isInSacola 
                                                                ? 'ring-2 ring-[#1ed760] ring-inset' 
                                                                : (isActive ? 'ring-2 ring-white ring-inset' : '');
                                                            const activeClass = isActive 
                                                                ? 'scale-110 z-10 shadow-lg shadow-black/40 opacity-100' 
                                                                : 'opacity-40 hover:opacity-100 hover:scale-105';
                                                            return (
                                                                <button 
                                                                    key={item.id}
                                                                    onClick={() => {
                                                                        setCurrentFolderIndex(idx);
                                                                        handlePlayToggle(music, true, null, playerAudioType, 'audition');
                                                                    }}
                                                                    className={`flex-shrink-0 w-12 h-12 rounded-xl overflow-hidden transition-all duration-300 relative ${ringClass} ${activeClass}`}
                                                                >
                                                                    <MusicCoverImage track={music} className="w-full h-full object-cover" sizes="48px" />
                                                                    {isActive && (
                                                                        <div className="absolute inset-0 bg-white/10 backdrop-blur-[1px] flex items-center justify-center">
                                                                            <div className="w-1.5 h-1.5 bg-white rounded-full animate-pulse"></div>
                                                                        </div>
                                                                    )}
                                                                    {isInSacola && (
                                                                        <div className="absolute top-0.5 right-0.5 w-4 h-4 bg-[#1ed760] rounded-full flex items-center justify-center shadow border border-white z-20 animate-in zoom-in duration-300">
                                                                            <i className="fas fa-shopping-bag text-white text-[6px]"></i>
                                                                        </div>
                                                                    )}
                                                                </button>
                                                            );
                                                        })}
                                                    </div>
                                                    
                                                    {viewingAudition.items.length > 5 && (
                                                        <>
                                                            <button 
                                                                onClick={() => document.getElementById('track-carousel-scroll').scrollBy({left: -150, behavior: 'smooth'})}
                                                                className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-4 w-8 h-8 rounded-full bg-black/40 backdrop-blur-md flex items-center justify-center text-white opacity-0 group-hover/carousel:opacity-100 transition-all hover:bg-black/60"
                                                            >
                                                                <i className="fas fa-chevron-left text-[10px]"></i>
                                                            </button>
                                                            <button 
                                                                onClick={() => document.getElementById('track-carousel-scroll').scrollBy({left: 150, behavior: 'smooth'})}
                                                                className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-4 w-8 h-8 rounded-full bg-black/40 backdrop-blur-md flex items-center justify-center text-white opacity-0 group-hover/carousel:opacity-100 transition-all hover:bg-black/60"
                                                            >
                                                                <i className="fas fa-chevron-right text-[10px]"></i>
                                                            </button>
                                                        </>
                                                    )}
                                                </div>
                                            </div>

                                            {/* FULL LYRICS OVERLAY (ABOVE ALL CONTROLS EXCEPT BOTAR NA SACOLA) */}
                                            <div 
                                                className={`absolute inset-0 z-50 bg-[#0a0a0c] transition-all duration-500 ease-out flex flex-col ${
                                                    showFullLyrics ? 'opacity-100 pointer-events-auto translate-x-0' : 'opacity-0 pointer-events-none -translate-x-full'
                                                }`}
                                            >
                                                {/* LYRICS HEADER (FIXO NO TOPO) */}
                                                <div className="sticky top-0 z-30 flex items-center justify-between px-4 sm:px-8 py-3.5 sm:py-4 border-b border-white/10 flex-shrink-0 bg-[#0a0a0c] shadow-lg">
                                                    <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                                                        <h3 className="text-xs sm:text-sm font-black uppercase tracking-widest text-white/50 truncate">Letra Completa</h3>
                                                        <button 
                                                            type="button"
                                                            onClick={() => {
                                                                const currentMusic = viewingAudition.items[currentFolderIndex]?.music;
                                                                if (!currentMusic) return;
                                                                const formattedLyrics = formatLyricsClean(currentMusic?.lyrics);
                                                                const composersStr = formatComposers(null, currentMusic);
                                                                let data = `TÍTULO: ${currentMusic?.title}\n`;
                                                                if (composersStr) data += `COMPOSITORES: ${composersStr}\n`;
                                                                data += `\nLETRA:\n${formattedLyrics || 'Sem letra disponível'}`;
                                                                copyToClipboard(data, 'Letra copiada!');
                                                            }}
                                                            className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-blue-400 hover:text-blue-300 transition-colors bg-white/10 px-2.5 sm:px-3 py-1.5 rounded-full flex-shrink-0"
                                                            title="Copiar letra formatada"
                                                        >
                                                            <i className="fas fa-copy text-xs"></i>
                                                            <span className="hidden xs:inline sm:inline">Copiar Letra</span>
                                                        </button>
                                                    </div>

                                                    {/* FONT SIZE CONTROLS & CLOSE BUTTON */}
                                                    <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
                                                        {/* DOIS BOTÕES COM ÍCONES PARA AJUSTAR TAMANHO DA FONTE (ATÉ 2X) */}
                                                        <div className="flex items-center bg-white/10 rounded-full p-1 border border-white/15 gap-1 backdrop-blur-md shadow-sm">
                                                            <button 
                                                                type="button"
                                                                onClick={() => setLyricsFontScale(prev => Math.max(1, Number((prev - 0.25).toFixed(2))))}
                                                                disabled={lyricsFontScale <= 1}
                                                                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-25 disabled:pointer-events-none flex items-center justify-center text-white transition-all active:scale-90"
                                                                title="Diminuir tamanho da fonte"
                                                            >
                                                                <i className="fas fa-minus text-xs"></i>
                                                            </button>
                                                            <button 
                                                                type="button"
                                                                onClick={() => setLyricsFontScale(1)}
                                                                className="text-[10px] sm:text-[11px] font-black font-mono px-1.5 text-white/90 min-w-[32px] text-center hover:text-blue-400 transition-colors select-none"
                                                                title="Redefinir para 1x (tamanho padrão)"
                                                            >
                                                                {lyricsFontScale}x
                                                            </button>
                                                            <button 
                                                                type="button"
                                                                onClick={() => setLyricsFontScale(prev => Math.min(2, Number((prev + 0.25).toFixed(2))))}
                                                                disabled={lyricsFontScale >= 2}
                                                                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-25 disabled:pointer-events-none flex items-center justify-center text-white transition-all active:scale-90"
                                                                title="Aumentar tamanho da fonte (até 2x)"
                                                            >
                                                                <i className="fas fa-plus text-xs"></i>
                                                            </button>
                                                        </div>

                                                        {/* FECHAR LETRA */}
                                                        <button 
                                                            type="button"
                                                            onClick={() => setShowFullLyrics(false)} 
                                                            className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-all active:scale-90 border border-white/15 shadow-sm"
                                                            title="Fechar letra completa"
                                                        >
                                                            <i className="fas fa-times text-sm"></i>
                                                        </button>
                                                    </div>
                                                </div>

                                                {/* SCROLLING LYRICS BODY */}
                                                <div 
                                                    id="full-lyrics-container"
                                                    className={`flex-1 overflow-y-auto no-scrollbar px-6 sm:px-12 py-8 pb-32 scroll-smooth transition-all duration-700 ${playerAudioType === 'pre' ? 'opacity-0 pointer-events-none scale-95' : 'opacity-100 scale-100'}`}
                                                >
                                                    {playerAudioType !== 'pre' && (
                                                        <div className="space-y-6 sm:space-y-8 py-10 max-w-2xl mx-auto">
                                                            {(() => {
                                                                const music = viewingAudition.items[currentFolderIndex]?.music;
                                                                const transcription = music?.metadata?.transcription;
                                                                
                                                                if (transcription && Array.isArray(transcription)) {
                                                                    return transcription.map((phrase, i) => {
                                                                        const isActive = currentTime >= phrase.startTime && currentTime <= phrase.endTime;
                                                                        return (
                                                                            <p 
                                                                                key={i} 
                                                                                id={isActive ? 'active-lyric-line' : undefined}
                                                                                className={`font-black leading-tight transition-all duration-300 cursor-pointer break-words ${isActive ? 'text-white opacity-100 font-extrabold' : 'text-white/25 hover:text-white/60'}`}
                                                                                style={{
                                                                                    fontSize: `clamp(18px, ${1.25 * lyricsFontScale}rem, 48px)`,
                                                                                    lineHeight: 1.28,
                                                                                    ...(isActive ? { textShadow: '0 0 25px rgba(255,255,255,0.45)' } : {})
                                                                                }}
                                                                                onClick={() => { audioRef.current.currentTime = phrase.startTime; setCurrentTime(phrase.startTime); }}
                                                                                title="Clique para reproduzir a partir deste trecho"
                                                                            >
                                                                                {phrase.text}
                                                                            </p>
                                                                        );
                                                                    });
                                                                }

                                                                return parseLyrics(music?.lyrics, duration).map((line, i, arr) => {
                                                                    const isActive = currentTime >= line.time && (!arr[i+1] || currentTime < arr[i+1].time);
                                                                    return (
                                                                        <p 
                                                                            key={i} 
                                                                            id={isActive ? 'active-lyric-line' : undefined}
                                                                            className={`font-black leading-tight transition-all duration-300 cursor-pointer break-words ${isActive ? 'text-white opacity-100 font-extrabold' : 'text-white/25 hover:text-white/60'}`}
                                                                            style={{
                                                                                fontSize: `clamp(18px, ${1.25 * lyricsFontScale}rem, 48px)`,
                                                                                lineHeight: 1.28,
                                                                                ...(isActive ? { textShadow: '0 0 25px rgba(255,255,255,0.45)' } : {})
                                                                            }}
                                                                            onClick={() => { audioRef.current.currentTime = line.time; setCurrentTime(line.time); }}
                                                                            title="Clique para reproduzir a partir deste trecho"
                                                                        >
                                                                            {line.text}
                                                                        </p>
                                                                    );
                                                                });
                                                            })()}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    ) : (
                                        /* LIST VIEW FOR OPEN FOLDERS */
                                        <div className="grid grid-cols-1 gap-6">
                                            {viewingAudition.items.map((item, idx) => {
                                                const music = item.music;
                                                if (!music) return null;
                                                return (
                                                    <div key={item.id} className="flex items-center gap-5 bg-white p-5 rounded-[32px] shadow-sm border border-slate-100/60 group hover:shadow-md transition-all">
                                                        <div 
                                                            className="w-20 h-20 rounded-[24px] overflow-hidden shadow-md flex-shrink-0 cursor-pointer active:scale-95 transition-transform"
                                                            onClick={() => handlePlayToggle(music, false, null, null, 'audition')}
                                                        >
                                                            <MusicCoverImage track={music} className="w-full h-full object-cover" sizes="80px" />
                                                        </div>
                                                        <div 
                                                            className="flex-1 min-w-0 cursor-pointer flex items-center gap-3"
                                                            onClick={() => handlePlayToggle(music, false, null, null, 'audition')}
                                                        >
                                                            {Boolean(music?.is_instrumental && music.is_instrumental !== '0' && music.is_instrumental !== 'false') && (
                                                                <div className="shrink-0 flex items-center justify-center pointer-events-none" title="Música Instrumental">
                                                                    <img 
                                                                        src="/images/icon-musica-instrumental.svg" 
                                                                        alt="Instrumental" 
                                                                        className="w-4 h-5 object-contain"
                                                                        style={{ filter: 'brightness(0) opacity(0.75)' }}
                                                                    />
                                                                </div>
                                                            )}
                                                            <div className="flex-1 min-w-0">
                                                                <h3 className={`font-black uppercase text-sm truncate music-name-font transition-colors tracking-tight ${playingId === music.id ? 'text-blue-600' : 'text-slate-800'}`}>{music.title}</h3>
                                                                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">{getMainGenresString(music)}</p>
                                                                <div className="flex items-center gap-2 mt-2">
                                                                    <span className="text-[12px] font-black text-[#55BAAE]">R$ {item.credits},00</span>
                                                                </div>
                                                            </div>
                                                        </div>
                                                        <button 
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                toggleAudition(music);
                                                            }}
                                                            className="w-11 h-11 rounded-full bg-red-50 text-red-500 hover:bg-red-600 hover:text-white transition-all flex items-center justify-center shadow-sm active:scale-90"
                                                            title="Remover da Audição"
                                                        >
                                                            <i className="fas fa-trash-alt text-sm"></i>
                                                        </button>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                            {/* TRACKLIST MODAL (CENTERED) */}
                            {showTracklistModal && viewingAudition && (
                                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-300">
                                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowTracklistModal(false)}></div>
                                    <div className="relative w-full max-w-2xl max-h-[85vh] bg-white rounded-[40px] shadow-2xl animate-in zoom-in duration-300 flex flex-col overflow-hidden">
                                        <div className="p-8 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                                            <div>
                                                <h3 className="text-lg font-black uppercase tracking-widest text-slate-800">Músicas da Audição</h3>
                                                <div className="flex items-center gap-4 mt-1">
                                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em]">{viewingAudition.items.length} faixas encontradas</p>
                                                    <button 
                                                        onClick={() => downloadAuditionTxt(viewingAudition)}
                                                        className="flex items-center gap-2 text-[9px] font-black uppercase tracking-widest text-blue-600 hover:text-blue-800 transition-colors"
                                                    >
                                                        <i className="fas fa-file-download"></i> Baixar TXT
                                                    </button>
                                                </div>
                                            </div>
                                            <button 
                                                onClick={() => setShowTracklistModal(false)} 
                                                className="btn-close-modal btn-rotate-x"
                                                title="Fechar"
                                            >
                                                <i className="fas fa-times"></i>
                                            </button>
                                        </div>
                                        <div className="flex-1 overflow-y-auto p-4 space-y-3">
                                            {viewingAudition.items.map((item, idx) => {
                                                const music = item.music;
                                                const isActive = currentFolderIndex === idx;
                                                return (
                                                    <div 
                                                        key={item.id} 
                                                        onClick={() => { 
                                                            setCurrentFolderIndex(idx); 
                                                            if (music) {
                                                                handlePlayToggle(music, true, null, playerAudioType, 'audition');
                                                            }
                                                        }}
                                                        className={`flex items-center gap-4 p-3 rounded-2xl border transition-all cursor-pointer group ${
                                                            isActive 
                                                            ? 'bg-blue-50 border-blue-200 ring-2 ring-blue-100' 
                                                            : 'bg-white border-slate-100 hover:border-slate-300'
                                                        }`}
                                                    >
                                                        <div className="w-12 h-12 rounded-xl overflow-hidden shadow-sm flex-shrink-0 relative">
                                                            <MusicCoverImage track={music} className="w-full h-full object-cover" sizes="48px" />
                                                            {isActive && (
                                                                <div className="absolute inset-0 bg-blue-500/40 flex items-center justify-center">
                                                                    <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
                                                                </div>
                                                            )}
                                                        </div>
                                                        <div className="flex-1 min-w-0 flex items-center gap-2">
                                                            {Boolean(music?.is_instrumental && music.is_instrumental !== '0' && music.is_instrumental !== 'false') && (
                                                                <div className="shrink-0 flex items-center justify-center pointer-events-none" title="Música Instrumental">
                                                                    <img 
                                                                        src="/images/icon-musica-instrumental.svg" 
                                                                        alt="Instrumental" 
                                                                        className="w-3.5 h-4.5 object-contain"
                                                                        style={{ filter: 'brightness(0) opacity(0.75)' }}
                                                                    />
                                                                </div>
                                                            )}
                                                            <div className="flex-1 min-w-0">
                                                                <h4 className={`text-[11px] font-black uppercase truncate ${isActive ? 'text-blue-700' : 'text-slate-800'}`}>
                                                                    {music?.title}
                                                                </h4>
                                                                <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest truncate">
                                                                    {formatComposers(null, music)}
                                                                </p>
                                                            </div>
                                                        </div>
                                                        <button 
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                const formattedLyrics = formatLyricsClean(music?.lyrics);
                                                                const composersStr = formatComposers(null, music);
                                                                let data = `TÍTULO: ${music?.title}\n`;
                                                                if (composersStr) data += `COMPOSITORES: ${composersStr}\n`;
                                                                data += `\nLETRA:\n${formattedLyrics || 'Sem letra disponível'}`;
                                                                copyToClipboard(data, 'Dados da música copiados!');
                                                            }}
                                                            className="w-8 h-8 rounded-lg bg-slate-50 text-slate-400 hover:bg-slate-800 hover:text-white transition-all flex items-center justify-center"
                                                            title="Copiar dados da música"
                                                        >
                                                            <i className="fas fa-copy text-[10px]"></i>
                                                        </button>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                </div>
                            )}

                        {/* Checkout Footer — uses unified Checkout component (FIXED BOTTOM) */}
                            {viewingAudition && viewingAudition?.status === 'open' && viewingAudition?.items?.length > 0 && (
                                <div className="p-4 sm:p-8 bg-white flex flex-col border-t border-slate-100 flex-shrink-0 max-h-[75vh] overflow-y-auto no-scrollbar">
                                    <Checkout
                                        termsAccepted={auditionTermsAccepted}
                                        setTermsAccepted={setAuditionTermsAccepted}
                                        contextKey="TERMO_DE_ACEITE_PARA_AUDICAO_INTEGRAL_DE_MUSICAS"
                                        termsLabel={handleOpenTermsModal => (
                                            <>
                                                Declaro que concordo com os <button type="button" onClick={() => handleOpenTermsModal('contract')} className="text-[#32B568] font-bold hover:underline">termos para audição integral de músicas</button>
                                            </>
                                        )}
                                        paymentView={paymentView}
                                        setPaymentView={setPaymentView}
                                        total={viewingAudition.total_credits * 100}
                                        pricing={calculatedPricing}
                                        isPricingLoading={isPricingLoading}
                                        productLabel="Produto: Audição da Pasta"
                                        productName={viewingAudition?.name || 'Coleção'}
                                        ctaLabel="Comprar Audição"
                                        cardCtaLabel="Iniciar Audição Agora"
                                        releaseLabel="Seu acesso será liberado instantaneamente"
                                        paymentData={paymentData}
                                        pixLoading={pixLoading}
                                        paymentProcessing={paymentProcessing}
                                        onPaymentRequest={(method, cardDataArg) => {
                                            handlePaymentRequest('AUDITION', method, cardDataArg);
                                        }}
                                    />
                                </div>
                            )}


                        {viewingAudition && viewingAudition?.status === 'paid' && (() => {
                            const currentTrack = viewingAudition.items[currentFolderIndex]?.music;
                            const isCurrentTrackInSacola = currentTrack ? sacola.some(m => m.id === currentTrack.id) : false;
                            
                            return (
                                <>
                                    {canTransact && (
                                        <div className="px-4 py-2.5 sm:py-4 sm:px-8 flex flex-col items-center gap-2 sm:gap-3 transition-colors duration-700 flex-shrink-0" style={{ backgroundColor: 'transparent' }}>
                                            <button 
                                                disabled={!isCurrentTrackInSacola && sacola.length >= maxItems}
                                                onClick={(e) => {
                                                    if (!isCurrentTrackInSacola && sacola.length >= maxItems) return;
                                                    window._lastClickPos = { x: e.clientX, y: e.clientY };
                                                    toggleSacola(currentTrack);
                                                }}
                                                className={`rounded-full font-black uppercase hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-between relative overflow-hidden group w-[92%] sm:w-[68%] ${
                                                    isCurrentTrackInSacola 
                                                        ? 'shadow-[0_0_20px_5px_rgba(239,68,68,0.4)]' 
                                                        : 'shadow-[0_0_20px_5px_rgba(44,198,75,0.4)]'
                                                }`}
                                                style={{
                                                    height: '68px',
                                                    border: '5px solid #ffffffe3',
                                                    paddingRight: '26px',
                                                    paddingLeft: '26px',
                                                    color: isCurrentTrackInSacola ? '#ffebeb' : '#f5ffbc',
                                                    background: isCurrentTrackInSacola 
                                                        ? 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)' 
                                                        : 'linear-gradient(135deg, #11cd37 0%, #0e9f2a 100%)'
                                                }}
                                            >
                                                <div className="flex items-center gap-4 relative z-10">
                                                    <div className="w-11 h-11 rounded-full bg-white/20 flex items-center justify-center backdrop-blur-md">
                                                        <i className={`fas ${isCurrentTrackInSacola ? 'fa-trash-alt' : 'fa-shopping-bag'} text-white text-lg`}></i>
                                                    </div>
                                                    <div className="flex flex-col items-start leading-tight">
                                                        <span className="text-[12px] sm:text-[14px] tracking-[0.1em] text-white">
                                                            {isCurrentTrackInSacola ? 'Remover Da Sacola De Hits' : 'Botar Na Sacola De Hits'}
                                                        </span>
                                                        <span className={`text-[8px] sm:text-[9px] opacity-70 tracking-[0.2em] font-black ${isCurrentTrackInSacola ? 'text-[#ffebeb]' : 'text-[#f5ffbc]'}`}>
                                                            {isCurrentTrackInSacola ? 'Retirar deste licenciamento' : 'Garanta já seu licenciamento'}
                                                        </span>
                                                    </div>
                                                </div>
                                                <div className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center group-hover:translate-x-2 transition-transform">
                                                    <i className="fas fa-chevron-right text-white"></i>
                                                </div>
                                                {/* Glass reflection / Shine effect */}
                                                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:animate-shine pointer-events-none"></div>
                                            </button>
                                            <p className="text-[9px] font-black uppercase tracking-[0.3em] opacity-30 text-slate-400">Licenciamento imediata após o pagamento</p>
                                        </div>
                                    )}
                                </>
                            );
                        })()}
                    </div>
                </div>
            )}

            {/* SACOLA MODAL (Licenciamento Centralizado) */}
            {showSacolaModal && (
                <div className="fixed inset-0 z-[1000] flex items-end sm:items-center justify-center p-0 sm:p-4">
                    <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-md" onClick={() => closeModalWithConfirmation(setShowSacolaModal)}></div>
                    <div id="sacola-modal-container" className={`relative w-full max-w-2xl ${paymentView === 'summary' ? 'h-auto max-h-[90vh]' : 'h-[90vh] sm:h-auto max-h-[90vh]'} rounded-t-[40px] sm:rounded-[40px] overflow-hidden flex flex-col shadow-2xl animate-in slide-in-from-bottom duration-500 bg-white text-slate-800 sm:my-auto`}>
                        {/* Modal Header */}
                        <div className="px-5 sm:px-[30px] pt-6 sm:pt-[30px] pb-4 sm:pb-6 flex items-center justify-between border-b border-slate-100 bg-white flex-shrink-0 relative">
                            {/* Global Counter Badge (Reference Style) - Hanging from Header */}
                            {sacola.length > 2 && paymentView === 'summary' && (
                                <div 
                                    className="absolute top-full left-1/2 -translate-x-1/2 -translate-y-[1px] z-50 bg-[#6366f1] text-white text-[10px] font-bold rounded-b-[14px] shadow-sm whitespace-nowrap flex items-center justify-center text-center"
                                    style={{ width: '76px', padding: '5px 8px' }}
                                >
                                    + {sacola.length - 2} músicas
                                </div>
                            )}
                            <div className="flex items-center gap-4">
                                <button 
                                    onClick={() => {
                                        if (paymentView !== 'summary') setPaymentView('summary');
                                        else setShowSacolaModal(false);
                                    }}
                                    className="w-10 h-10 rounded-full flex items-center justify-center active:scale-90 transition-all bg-slate-50 text-slate-400 hover:text-slate-600 border border-slate-100"
                                >
                                    <i className={`fas ${paymentView === 'summary' ? 'fa-times' : 'fa-arrow-left'}`}></i>
                                </button>
                                <div>
                                    <h2 className="text-xl font-black uppercase italic italic-font tracking-tighter text-slate-800 leading-none mb-1">
                                        {paymentView === 'items' ? 'Itens na Sacola' : (paymentView === 'summary' ? 'Sacola de Hits' : 'Checkout de Pagamento')}
                                    </h2>
                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none">
                                        {paymentView === 'items' ? 'Confira as músicas selecionadas' : 'Finalize sua compra com segurança'}
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                {paymentView === 'summary' && luckyDiscount === 0 && (
                                    (isLuckyWheelLocked || isLocallyLocked) ? (
                                        <button
                                            type="button"
                                            onClick={handleLuckyWheelClick}
                                            title="Liberar Roleta da Sorte"
                                            className="relative flex flex-col items-center justify-center gap-0.5 w-10 h-10 rounded-full bg-orange-500 hover:bg-orange-600 active:scale-95 transition-all shadow-md group border-2 border-white/40"
                                        >
                                            <div className="absolute inset-0 rounded-full animate-radar-slow opacity-40 bg-orange-400 pointer-events-none"></div>
                                            <div className="relative z-10 flex flex-col items-center pointer-events-none">
                                                <i className="fas fa-gift text-white text-xs"></i>
                                                <span className="text-[5px] font-black uppercase tracking-[0.1em] text-white">LIBERAR</span>
                                            </div>
                                        </button>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={handleLuckyWheelClick}
                                            title="Girar Roleta da Sorte"
                                            className="relative w-10 h-10 rounded-full flex items-center justify-center transition-all active:scale-90 shadow-md group bg-orange-500 hover:bg-orange-600 shadow-orange-500/30 border-2 border-white/40"
                                        >
                                            <div className="absolute inset-0 rounded-full animate-radar-slow opacity-50 bg-orange-400 pointer-events-none"></div>
                                            <div className="absolute inset-0 rounded-full animate-radar-fast opacity-30 bg-orange-300 pointer-events-none"></div>
                                            <i className="fas fa-gift text-white text-base relative z-10 animate-bounce"></i>
                                        </button>
                                    )
                                )}
                                <button 
                                    onClick={() => closeModalWithConfirmation(setShowSacolaModal)} 
                                    className="btn-close-modal btn-rotate-x"
                                >
                                    <i className="fas fa-times"></i>
                                </button>
                            </div>
                        </div>

                        {/* Modal Body */}
                        <div className="flex-1 min-h-0 transition-colors duration-700 flex flex-col items-center justify-start overflow-y-auto px-4 sm:px-[30px] py-4 sm:py-[30px] bg-white no-scrollbar relative overscroll-contain">

                            {paymentView === 'items' ? (
                                <div className="flex-1 flex flex-col min-h-0 w-full">
                                    <div className="flex-1 overflow-y-auto no-scrollbar pr-2 space-y-4 mb-6 w-full py-2">
                                            {sacola.map((music, idx) => (
                                                <div key={music.id} className="w-full flex items-center gap-4 bg-white p-3 rounded-[24px] shadow-sm border border-slate-100/60 group hover:shadow-md transition-all">
                                                    <div className="w-14 h-14 rounded-[18px] overflow-hidden shadow-md flex-shrink-0">
                                                        <MusicCoverImage track={music} className="w-full h-full object-cover" sizes="56px" />
                                                    </div>
                                                    <div className="flex-1 min-w-0 flex items-center gap-2.5">
                                                        {Boolean(music?.is_instrumental && music.is_instrumental !== '0' && music.is_instrumental !== 'false') && (
                                                            <div className="shrink-0 flex items-center justify-center pointer-events-none" title="Música Instrumental">
                                                                <img 
                                                                    src="/images/icon-musica-instrumental.svg" 
                                                                    alt="Instrumental" 
                                                                    className="w-3.5 h-4.5 object-contain"
                                                                    style={{ filter: 'brightness(0) opacity(0.75)' }}
                                                                />
                                                            </div>
                                                        )}
                                                        <div className="flex-1 min-w-0">
                                                            <h3 className="font-black uppercase text-[12px] truncate music-name-font text-slate-800 tracking-tight leading-tight">{music.title}</h3>
                                                            <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">{getMainGenresString(music)}</p>
                                                        <div className="flex items-center gap-2 mt-1 h-4">
                                                            {isPricingLoading ? (
                                                                <div className="w-12 h-3 bg-slate-100 animate-pulse rounded-md"></div>
                                                            ) : (
                                                                <span className="text-[11px] font-black text-[#5BC0B3]">
                                                                    R$ {(() => {
                                                                        const pricingItem = calculatedPricing?.items?.find(i => i.id === music.id);
                                                                        const price = pricingItem ? (pricingItem.applied_price / 100) : pricePerHit;
                                                                        return price.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
                                                                    })()}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                    </div>
                                                    <button 
                                                        onClick={() => toggleSacola(music)}
                                                        className="w-9 h-9 rounded-full bg-red-50 text-red-500 hover:bg-red-500 hover:text-white transition-all flex items-center justify-center shadow-sm active:scale-90"
                                                    >
                                                        <i className="fas fa-trash-alt text-[10px]"></i>
                                                    </button>
                                                </div>
                                            ))}
                                    </div>
                                    <button 
                                        onClick={() => setPaymentView('summary')}
                                        className="w-full h-16 rounded-[28px] bg-slate-800 text-white font-black text-[13px] uppercase tracking-[0.2em] hover:bg-slate-900 transition-all active:scale-95 flex items-center justify-center gap-3 shadow-xl"
                                    >
                                        <i className="fas fa-arrow-left text-xs"></i>
                                        VOLTAR AO CHECKOUT
                                    </button>
                                </div>
                            ) : (
                                <>
                                    {/* Music Summary Section (Grid of Cards) */}
                                    <div className={`w-full max-w-[480px] mx-auto relative flex-shrink-0 transition-all duration-500 ${(paymentView !== 'summary' && paymentView !== 'success' && paymentView !== 'items') ? 'h-[68px] mb-2 overflow-hidden' : 'h-auto mb-4 overflow-visible'}`}>
                                        {(paymentView !== 'summary' && paymentView !== 'success' && paymentView !== 'items') && (
                                            <div className="absolute inset-0 z-50 bg-white/40 backdrop-blur-sm rounded-[22px] animate-in fade-in duration-500 pointer-events-none"></div>
                                        )}
                                        <div className={`grid gap-3 p-1 ${sacola.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                                            {ensureArray(sacola).slice(0, 2).map((music) => (
                                                <div
                                                    key={music.id}
                                                    className="bg-slate-50/80 border border-slate-100 rounded-[22px] p-3 flex items-center gap-3 animate-in slide-in-from-top-4 duration-500"
                                                >
                                                    <div className="w-10 h-10 rounded-xl overflow-hidden shadow-sm flex-shrink-0">
                                                        <MusicCoverImage track={music} className="w-full h-full object-cover" sizes="40px" alt="" />
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <h4 className="text-[11px] font-black text-slate-800 uppercase tracking-tighter truncate leading-none mb-1.5">
                                                            {music.title}
                                                        </h4>
                                                        <div className="inline-flex items-center px-2 py-1 rounded-md bg-blue-100/50 border border-blue-200/30">
                                                            <span className="text-[11px] font-black text-blue-800 uppercase tracking-widest leading-none">Não Exclusiva</span>
                                                        </div>
                                                    </div>
                                                    {sacola.length === 1 && (
                                                        <button
                                                            type="button"
                                                            onClick={() => toggleSacola(music)}
                                                            title="Remover da sacola"
                                                            className="w-9 h-9 rounded-full bg-red-50 text-red-500 hover:bg-red-500 hover:text-white transition-all flex items-center justify-center shadow-sm active:scale-90 flex-shrink-0"
                                                        >
                                                            <i className="fas fa-trash-alt text-[10px]"></i>
                                                        </button>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                        {sacola.length === 1 && paymentView === 'summary' && (
                                            <p className="text-center text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-2 w-full max-w-[480px] mx-auto">
                                                Remova o hit para cancelar a sacola
                                            </p>
                                        )}
                                    </div>

                                    {/* Sacola Card with Conditional Visibility */}
                                    {(sacola.length > 1 && (paymentView === 'summary' || paymentView === 'success' || paymentView === 'items')) && (
                                        <div className="bg-white rounded-[32px] p-5 shadow-[0_20px_40px_-12px_rgba(0,0,0,0.06)] border border-slate-50 flex items-center gap-6 mb-4 w-full max-w-[480px] mx-auto animate-in fade-in zoom-in duration-700 relative overflow-hidden flex-shrink-0">
                                            {(paymentView !== 'summary' && paymentView !== 'success' && paymentView !== 'items') && (
                                                <div className="absolute inset-0 z-50 bg-white/40 backdrop-blur-sm rounded-[32px] animate-in fade-in duration-500 pointer-events-none"></div>
                                            )}

                                            {/* Vinyl Section (Left) - Scaled Down */}
                                            <div className="relative w-24 h-24 flex-shrink-0">
                                                {ensureArray(sacola).slice(0, 2).map((music, idx) => (
                                                    <div 
                                                        key={music.id}
                                                        className="absolute w-20 h-20 rounded-full border-[2.5px] border-slate-900 shadow-xl overflow-hidden transition-transform duration-700 hover:scale-105"
                                                        style={{ 
                                                            left: idx === 0 ? '0' : '14px',
                                                            top: idx === 0 ? '0' : '12px',
                                                            zIndex: 10 + idx,
                                                        }}
                                                    >
                                                        <MusicCoverImage 
                                                            track={music} 
                                                            className="w-full h-full object-cover" 
                                                            sizes="80px"
                                                            style={{ animation: 'spin 20s linear infinite' }}
                                                        />
                                                        <div className="absolute inset-0 m-auto w-6 h-6 bg-slate-900 rounded-full border border-slate-700 flex items-center justify-center">
                                                            <div className="w-1.5 h-1.5 bg-slate-600 rounded-full shadow-inner"></div>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>

                                            {/* Info & Action Section (Right) - Scaled Down */}
                                            <div className="flex flex-col items-center gap-3 flex-1 min-w-0">
                                                <div className="flex items-center gap-4 justify-center">
                                                    {/* Scaled SVG Icon */}
                                                    <div className="w-8 h-12 flex-shrink-0">
                                                        <svg width="100%" height="100%" viewBox="0 0 55 81" fill="none" xmlns="http://www.w3.org/2000/svg">
                                                            <g clipPath="url(#clip0_853_9)">
                                                            <path d="M32.916 0C36.3973 0 39.2196 2.82957 39.2196 6.32004V19.1002C39.2196 19.1845 39.2174 19.2685 39.2142 19.3521C39.4828 19.6472 39.6465 20.0399 39.6465 20.471C39.6465 21.3878 38.9049 22.1312 37.9903 22.1312C37.0758 22.1312 36.3345 21.3878 36.3345 20.471C36.3345 19.6858 36.878 19.0283 37.6085 18.8554V9.80938C37.6085 6.31889 34.7864 3.48918 31.3051 3.48914H23.6699C20.1886 3.48916 17.3665 6.31889 17.3665 9.80938V18.8832C18.044 19.0914 18.5366 19.7235 18.5366 20.471C18.5366 21.3878 17.7952 22.1312 16.8806 22.1312C15.966 22.1312 15.2246 21.3878 15.2246 20.471C15.2246 19.9878 15.4305 19.5529 15.759 19.2495C15.7578 19.1998 15.7572 19.1501 15.7572 19.1002V6.32004C15.7572 2.82961 18.5794 6.32133e-05 22.0606 0H32.916Z" fill="#1ed760"/>
                                                            <path d="M15.2258 18.6505C14.7162 19.1211 14.3967 19.7956 14.3967 20.545C14.3967 21.9672 15.5467 23.1202 16.9652 23.1202C18.3836 23.1202 19.5336 21.9672 19.5337 20.545C19.5337 19.8005 19.2182 19.1301 18.7144 18.6599V14.3141H36.334V18.5944C35.7879 19.0667 35.4418 19.7651 35.4418 20.545C35.4418 21.9672 36.5917 23.1202 38.0102 23.1202C39.4288 23.1202 40.5787 21.9672 40.5787 20.545C40.5787 19.8319 40.2896 19.1866 39.8226 18.7203V14.3141H49.5272L54.9754 80.828H0L5.44822 14.3141H15.2258V18.6505ZM31.4689 30.3534C26.5096 29.3186 21.0241 30.3563 16.686 33.1493C15.2746 34.058 14.5963 34.6266 14.4187 35.05C14.3374 35.2441 13.8282 35.858 13.2873 36.4141C11.0544 38.7098 9.44483 41.5718 8.59906 44.7492C8.12771 46.5199 7.96259 48.1738 7.96358 51.1191L7.96456 53.9139L7.40896 54.5284C6.17382 55.8941 5.76333 57.0857 5.67092 59.5724C5.59251 61.6833 5.80387 62.9027 6.51377 64.4324C7.31927 66.1688 8.70509 67.2193 10.606 67.5353C11.4059 67.6682 11.4269 67.6813 11.674 68.2083C12.7754 70.5575 16.4829 70.3101 17.1633 67.8417C17.2665 67.4678 17.2961 65.2747 17.2699 59.9417C17.2358 52.9765 17.2207 52.5351 17.0022 52.1325C16.1856 50.6293 14.4098 50.1417 12.8446 50.9913C12.3199 51.2759 11.5715 52.1471 11.5058 52.5495C11.4213 53.0666 11.3585 50.6547 11.4227 49.3602C11.6178 45.4247 13.024 41.9181 15.596 38.9532C16.1272 38.3407 16.2895 38.2349 16.9872 38.0456C17.7985 37.8252 18.6437 37.3566 19.3566 36.7316C19.8522 36.2969 21.17 35.6221 22.4392 35.1528C25.5125 34.0166 28.6139 33.9609 32.118 34.9785C33.4333 35.3605 34.6 35.9544 36.1707 37.0415C37.8712 38.2185 37.9164 38.242 38.3576 38.1779C38.67 38.1327 38.8096 38.1953 39.1032 38.512C39.6141 39.0635 40.7528 40.6352 41.1684 41.3628C41.3618 41.7011 41.5548 42.0055 41.5975 42.0393C41.7472 42.1582 42.3695 43.5884 42.707 44.59C43.3529 46.5052 43.5664 48.0157 43.529 50.3998L43.4953 52.5383L43.1093 51.9156C42.4143 50.7937 41.0099 50.2819 39.6639 50.6598C38.8602 50.8854 38.0064 51.7445 37.8104 52.5248C37.6214 53.2764 37.6069 67.227 37.7943 67.9045C37.9552 68.4859 38.4311 69.0537 39.1298 69.4979C39.579 69.7835 39.8142 69.8463 40.4359 69.8463C41.856 69.8463 42.8053 69.2757 43.2987 68.1255L43.5479 67.5446L44.3191 67.465C46.4146 67.249 48.2142 65.6032 48.956 63.2245C49.2949 62.1369 49.3241 61.9008 49.3221 60.2542C49.3187 57.4016 48.8954 56.01 47.5822 54.5349L46.9313 53.8036L46.9722 51.0898C47.0167 48.1439 46.8759 46.7316 46.3148 44.4967C45.873 42.7376 45.0291 40.7422 44.2786 39.6826C44.1515 39.503 44.0475 39.323 44.0475 39.283C44.0473 39.0344 42.7644 37.4554 41.5139 36.1638C41.0991 35.7356 40.6927 35.2231 40.6107 35.0252C40.3243 34.3313 38.471 33.0543 36.1481 31.9496C34.4364 31.1358 33.2061 30.7158 31.4689 30.3534Z" fill="#1ed760"/>
                                                            </g>
                                                            <defs>
                                                            <clipPath id="clip0_853_9">
                                                            <rect width="55" height="81" fill="white"/>
                                                            </clipPath>
                                                            </defs>
                                                        </svg>
                                                    </div>
                                                    
                                                    <div className="flex flex-col min-w-0">
                                                        <span className="text-[8px] font-black text-slate-300 uppercase tracking-[0.2em] mb-0.5">Conteúdo da Sacola</span>
                                                        <h4 className="text-[14px] font-black text-slate-800 uppercase tracking-tighter italic italic-font truncate leading-tight">
                                                            {sacola.length} {sacola.length === 1 ? 'HIT SELECIONADO' : 'HITS SELECIONADOS'}
                                                        </h4>
                                                    </div>
                                                </div>
                                                <button 
                                                    type="button"
                                                    onClick={() => setPaymentView('items')}
                                                    className="flex items-center justify-center gap-3 w-full py-2 bg-white border border-slate-100 rounded-[20px] shadow-sm hover:shadow-md hover:bg-slate-50 transition-all active:scale-95 group"
                                                >
                                                    <div className="w-5 h-5 rounded-full bg-slate-50 flex items-center justify-center text-slate-400 group-hover:bg-[#5BC0B3] group-hover:text-white transition-colors">
                                                        <i className="fas fa-compact-disc text-[9px] group-hover:rotate-180 transition-transform duration-1000"></i>
                                                    </div>
                                                    <span className="text-[8px] font-black text-slate-500 uppercase tracking-[0.15em]">Ver músicas da sacola</span>
                                                </button>
                                            </div>
                                        </div>
                                    )}

                                {(paymentView === 'summary' || paymentView === 'success' || paymentView === 'items') && (
                                    <div className="w-full max-w-[480px] border-b border-slate-100 my-4 mx-auto opacity-60 flex-shrink-0"></div>
                                )}

                                <Checkout
                                    termsAccepted={termsAccepted}
                                    setTermsAccepted={setTermsAccepted}
                                    luckyDiscount={luckyDiscount}
                                    luckyExpiry={luckyExpiry}
                                    onLuckyDiscountExpire={handleLuckyWheelExpiration}
                                    paymentView={paymentView}
                                    setPaymentView={setPaymentView}
                                    total={(() => {
                                        const isAuditionMode = !!viewingAudition && viewingAudition?.status === 'open' && !showSacolaModal;
                                        const fallbackPrice = (isAuditionMode ? (viewingAudition.total_credits || 0) : sacola.length * pricePerHit) * 100;
                                        
                                        if (calculatedPricing && typeof calculatedPricing.total === 'number') {
                                            return calculatedPricing.total;
                                        }

                                        if (calculatedPricing?.subtotal) {
                                            return calculatedPricing.subtotal;
                                        }
                                        
                                        return fallbackPrice;
                                    })()}
                                    pricing={calculatedPricing}
                                    isPricingLoading={isPricingLoading}
                                    productLabel="Produto: Licenciamento de Hits"
                                    productName={`${sacola.length} Hits na Sacola`}
                                    ctaLabel="Licenciar Tudo Agora"
                                    cardCtaLabel="Licenciar Tudo Agora"
                                    releaseLabel="Seu licenciamento será liberado instantaneamente"
                                    paymentData={paymentData}
                                    pixLoading={pixLoading}
                                    paymentProcessing={paymentProcessing}
                                    onPaymentRequest={(method, cardDataArg) => {
                                        handlePaymentRequest('LICENSE', method, cardDataArg);
                                    }}
                                />
                            </>
                        )}
                    </div>
                </div>
            </div>
        )}



            {/* Flying Items Renderer */}
            {flyingItems.map(item => (
                <div 
                    key={item.id}
                    className="flying-item flex items-center gap-2 bg-slate-900/90 backdrop-blur-md p-1.5 rounded-xl border border-white/20 shadow-2xl overflow-hidden min-w-[140px] z-[9999]"
                    style={{
                        '--mid-x': `${item.midX}px`,
                        '--mid-y': `${item.midY}px`,
                        '--end-x': `${item.diffX}px`,
                        '--end-y': `${item.diffY}px`,
                        left: `${item.startX}px`,
                        top: `${item.startY}px`,
                        transformOrigin: 'left top'
                    }}
                >
                    <MusicCoverImage track={item.music} className="w-8 h-8 rounded-lg object-cover shadow-sm" sizes="32px" />
                    <div className="flex flex-col min-w-0 pr-2">
                        <span className="text-[9px] font-black text-white truncate uppercase tracking-tighter">{item.music?.title}</span>
                        <span className="text-[7px] font-bold text-white/40 uppercase tracking-widest">{getMainGenresString(item.music)}</span>
                    </div>
                </div>
            ))}
            {/* Loading Modal Overlay */}
            {isLoadingAudio && (
                <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-slate-900/50 backdrop-blur-md transition-all duration-300 animate-in fade-in">
                    <div className="bg-white/95 backdrop-blur-xl w-[78vw] max-w-[260px] p-5 rounded-[28px] shadow-[0_20px_50px_rgba(0,0,0,0.25)] flex flex-col items-center gap-3.5 text-center border border-white/60 relative overflow-hidden animate-in zoom-in-95 duration-200">
                        {/* Subtle background glow */}
                        <div className="absolute inset-0 bg-gradient-to-br from-blue-50/50 to-indigo-50/50 pointer-events-none"></div>
                        
                        <div className="relative mt-1">
                            <div className="w-12 h-12 border-[3px] border-slate-100 border-t-blue-600 rounded-full animate-spin"></div>
                            <div className="absolute inset-0 flex items-center justify-center">
                                <i className="fas fa-music text-blue-600/70 text-sm animate-pulse"></i>
                            </div>
                        </div>

                        <div className="relative space-y-1">
                            <p className="text-slate-800 font-extrabold text-[13px] tracking-tight">Carregando músicas!</p>
                            <p className="text-slate-400 font-medium text-[11px] leading-tight">Isso leva só uns segundinhos!</p>
                        </div>

                        {/* Subtle Animated Waveform */}
                        <div className="flex gap-1 h-2.5 items-end justify-center mb-0.5">
                            {[1, 2, 3, 4, 5].map(i => (
                                <div key={i} className="w-1 bg-blue-500/40 rounded-full animate-bounce" style={{ animationDelay: `${i * 0.12}s`, height: `${30 + (i % 3) * 30}%` }}></div>
                            ))}
                        </div>
                    </div>
                </div>
            )}
            
            {showLuckyUnlockModal && (
                <div className="fixed inset-0 z-[1050] flex items-center justify-center bg-slate-900/60 backdrop-blur-xl animate-in fade-in duration-300 px-4">
                    <div className="bg-white w-full max-w-lg rounded-[40px] shadow-2xl relative animate-in zoom-in slide-in-from-bottom-10 duration-500 max-h-[95vh] flex flex-col overflow-hidden">
                        <div className="overflow-y-auto flex-1">
                            {/* Header */}
                        <div className="p-8 pb-4 flex items-center justify-between">
                            <div className="flex flex-col">
                                <h3 className="text-xl font-black text-slate-800 uppercase tracking-tighter">Desbloquear Roleta</h3>
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Acesso imediato à sua próxima oportunidade</p>
                            </div>
                            <button 
                                onClick={() => closeModalWithConfirmation(setShowLuckyUnlockModal)}
                                className="btn-close-modal btn-rotate-x"
                                title="Fechar"
                            >
                                <i className="fas fa-times"></i>
                            </button>
                        </div>

                        {/* Banner Ilustrativo */}
                        <div className="px-8 mb-6">
                            <div className="relative h-24 rounded-3xl overflow-hidden bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center px-8">
                                <div className="absolute right-[-20px] top-[-20px] w-32 h-32 bg-white/10 rounded-full blur-2xl"></div>
                                <div className="relative z-10 flex flex-col">
                                    <span className="text-white/60 text-[10px] font-black uppercase tracking-widest">Valor do Acesso:</span>
                                    <span className="text-white text-3xl font-black tracking-tighter">R$ {(luckyWheelSettings.unlockPrice || 10).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                                </div>
                                <div className="absolute right-8">
                                    <i className="fas fa-unlock-alt text-white/20 text-5xl"></i>
                                </div>
                            </div>
                        </div>

                            <Checkout
                                pricing={{ rule_id: 'LUCKY' }}
                                total={(luckyWheelSettings.unlockPrice || 10) * 100}
                                productLabel="Desbloqueio de Oportunidade"
                                productName="Acesso Antecipado à Roleta"
                                user={authUser}
                                paymentView={paymentView}
                                setPaymentView={setPaymentView}
                                paymentData={paymentData}
                                pixLoading={pixLoading}
                                paymentProcessing={paymentProcessing}
                                onPaymentRequest={(method, data) => handlePaymentRequest('LUCKY-UNLOCK', method, data)}
                                cardCtaLabel="DESBLOQUEAR AGORA"
                                showLicensingTerms={false}
                            />
                        </div>
                    </div>
                </div>
            )}
            
            <LuckyWheelModal 
                isOpen={showLuckyWheel} 
                onClose={() => setShowLuckyWheel(false)} 
                isLocked={isLuckyWheelLocked || isLocallyLocked}
                maxSpins={luckyWheelSettings.maxSpins}
                minBonus={luckyWheelSettings.minBonus}
                maxBonus={luckyWheelSettings.maxBonus}
                onApplyDiscount={(val) => {
                    // ✅ GRAVA NO LOCALSTORAGE PRIMEIRO (síncrono) para evitar race condition
                    const expiryTs = Date.now() + (luckyWheelSettings.duration * 60000);
                    localStorage.setItem('lucky_discount', val.toString());
                    localStorage.setItem('lucky_expiry', expiryTs.toString());
                    
                    // ✅ AVISA O BACKEND (IMPORTANTE)
                    // Sem isso, o servidor nunca sabe que o usuário ganhou o bônus
                    axios.post(`/api/v2/lucky-wheel/save-result/${landpage.slug}`, {
                        discount: val,
                        duration: luckyWheelSettings.duration
                    }).catch(err => console.error("Erro ao salvar bônus no servidor:", err));

                    // Depois atualiza o state do React
                    setLuckyDiscount(val);
                    setLuckyExpiry(expiryTs);
                    setShowLuckyWheel(false);
                    // ✅ Reabre a sacola e garante que o usuário está na tela de resumo
                    setShowSacolaModal(true);
                    setPaymentView('summary');
                }} 
            />

            {showReceiptModalUrl && (
                <div className="fixed inset-0 z-[11000] flex items-center justify-center bg-slate-900/80 backdrop-blur-sm p-4 animate-in fade-in duration-200" onClick={handleCloseReceiptModal}>
                    <div className="relative bg-white rounded-3xl overflow-hidden w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl animate-in zoom-in-95 duration-200" onClick={e => e.stopPropagation()}>
                        <div className="flex items-center justify-between px-8 py-5 border-b border-slate-100 bg-slate-50 flex-shrink-0">
                            <div>
                                <h3 className="font-black text-slate-800 flex items-center gap-2.5 text-base sm:text-lg uppercase tracking-tight">
                                    <i className="fas fa-file-invoice text-indigo-600 text-xl"></i>
                                    Comprovante de Licenciamento
                                </h3>
                                <div className="flex items-center gap-2 mt-1">
                                    <span className="px-2 py-0.5 bg-indigo-50 text-indigo-600 text-[9px] font-black uppercase tracking-wider rounded-md border border-indigo-100/50">Documento em PDF</span>
                                    <span className="w-1 h-1 bg-slate-200 rounded-full"></span>
                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Auditoria Verificada</span>
                                </div>
                            </div>
                            <div className="flex items-center gap-3">
                                <a 
                                    href={pdfUrl || `${showReceiptModalUrl}?download=1`}
                                    download="comprovante.pdf"
                                    className="w-9 h-9 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center hover:bg-indigo-100 transition-all border border-indigo-100/50"
                                    title="Baixar PDF"
                                >
                                    <i className="fas fa-download text-sm"></i>
                                </a>
                                <button onClick={handleCloseReceiptModal} className="w-9 h-9 flex items-center justify-center rounded-full bg-slate-100 text-slate-400 hover:bg-slate-200 transition-colors">
                                    <i className="fas fa-times text-sm"></i>
                                </button>
                            </div>
                        </div>
                        <div className="flex-1 overflow-hidden bg-slate-100 p-4 min-h-[50vh] relative">
                            {pdfUrl && (
                                <iframe 
                                    src={pdfUrl} 
                                    className="w-full h-full min-h-[50vh] rounded-2xl border border-slate-200 bg-white animate-in fade-in duration-300" 
                                    title="Comprovante de Licenciamento"
                                />
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Modal de Campanha Promocional / Desconto (Dinâmico por Regra de Preço Vigente) */}
            {showDiscountBannerModal && (
                <div 
                    className="fixed inset-0 z-[10050] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-300 select-none"
                    onClick={() => setShowDiscountBannerModal(false)}
                >
                    <div 
                        className="relative max-w-2xl w-full mx-auto flex flex-col items-center justify-center animate-in zoom-in-95 duration-300"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Botão com X para fechar a imagem */}
                        <button
                            type="button"
                            onClick={() => setShowDiscountBannerModal(false)}
                            className="absolute -top-3 -right-3 md:-top-4 md:-right-4 z-30 w-10 h-10 md:w-11 md:h-11 bg-white text-slate-800 rounded-full shadow-2xl flex items-center justify-center hover:bg-slate-100 hover:scale-110 active:scale-95 transition-all duration-200 border-2 border-slate-200/60 cursor-pointer group"
                            title="Fechar"
                        >
                            <i className="fas fa-times text-base md:text-lg group-hover:rotate-90 transition-transform duration-200 text-slate-700"></i>
                        </button>

                        {/* Imagem do Banner (Desktop & Mobile) com WebP & Skeleton */}
                        <div className="w-full overflow-hidden rounded-3xl shadow-2xl relative min-h-[220px] flex items-center justify-center">
                            {!isBannerImgLoaded && (
                                <div className="absolute inset-0 bg-slate-900/90 border border-white/10 rounded-3xl flex flex-col items-center justify-center p-8 text-center animate-pulse z-10">
                                    <div className="w-14 h-14 rounded-2xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center mb-3">
                                        <i className="fas fa-percentage text-2xl text-amber-400 animate-bounce"></i>
                                    </div>
                                    <p className="text-white font-bold text-base uppercase tracking-tight">
                                        {currentCampaignBanner?.rule_name ? `Carregando ${currentCampaignBanner.rule_name}...` : 'Carregando Campanha Promocional...'}
                                    </p>
                                    <p className="text-slate-400 text-xs mt-1">Mais músicas no carrinho, mais desconto garantido!</p>
                                </div>
                            )}

                            <picture className="w-full h-auto block">
                                {currentCampaignBanner?.mobile_url ? (
                                    <source media="(max-width: 768px)" srcSet={currentCampaignBanner.mobile_url} />
                                ) : (
                                    <>
                                        <source type="image/webp" media="(max-width: 768px)" srcSet="/images/banners/desconto-progressivo-mobile.webp" />
                                        <source media="(max-width: 768px)" srcSet="/images/banners/desconto-progressivo-mobile.png" />
                                    </>
                                )}
                                {currentCampaignBanner?.desktop_url ? (
                                    <source media="(min-width: 769px)" srcSet={currentCampaignBanner.desktop_url} />
                                ) : (
                                    <>
                                        <source type="image/webp" srcSet="/images/banners/desconto-progressivo.webp" />
                                        <source srcSet="/images/banners/desconto-progressivo.png" />
                                    </>
                                )}
                                <img 
                                    src={currentCampaignBanner?.desktop_url || (currentCampaignBanner?.mobile_url ? currentCampaignBanner.mobile_url : "/images/banners/desconto-progressivo.png")} 
                                    alt={currentCampaignBanner?.name || currentCampaignBanner?.rule_name || "Campanha Promocional"} 
                                    loading="eager"
                                    decoding="async"
                                    onLoad={() => setIsBannerImgLoaded(true)}
                                    className={`w-full h-auto object-contain block rounded-3xl transition-opacity duration-300 ${isBannerImgLoaded ? 'opacity-100' : 'opacity-0'}`}
                                />
                            </picture>
                        </div>

                    </div>
                </div>
            )}

            {/* ═══════════════════════════════════════════════════════════════════════════════════
                MODO KARAOKÊ FULLSCREEN (90% de tela, fundo animado onda vitrola, carrossel de faixas e score)
            ═══════════════════════════════════════════════════════════════════════════════════════ */}
            {showKaraokeFullscreen && (
                <div className="fixed inset-0 z-[100000] bg-slate-950 flex flex-col justify-between overflow-hidden text-white select-none animate-in fade-in duration-500">
                    {/* FUNDO DINÂMICO DA CAPA COM ANIMAÇÃO DE ONDA DO MAR (ESTILO VITROLA) */}
                    <div className="absolute inset-0 pointer-events-none overflow-hidden z-0 select-none">
                        {/* Contêiner com sangria de 156% */}
                        <div className="absolute -inset-[18%] w-[136%] h-[136%] pointer-events-none select-none">
                            {/* Eixo Horizontal (X) - 44s fluido contínuo sem micro-travamentos */}
                            <div className="w-full h-full animate-vitrola-pan-x">
                                {/* Eixo Vertical (Y) + Leve Escala - 59s fluido contínuo */}
                                <div 
                                    key={currentKaraokeMusic?.id || 'karaoke-ocean-bg'}
                                    className="w-full h-full animate-vitrola-pan-y"
                                    style={{
                                        backgroundImage: `url(${currentKaraokeMusic?.cover_image_url || currentKaraokeMusic?.cover || user?.photo || '/images/user-music.svg'})`,
                                        backgroundPosition: 'center center',
                                        backgroundSize: 'cover',
                                        backgroundRepeat: 'no-repeat',
                                        transformOrigin: 'center center'
                                    }}
                                />
                            </div>
                        </div>
                        {/* Radial Gradient Escuro para Contraste Impecável das Letras */}
                        <div className="absolute inset-0 bg-gradient-to-b from-slate-950/85 via-slate-950/75 to-slate-950/90 backdrop-blur-md" />
                    </div>

                    {/* TOP BAR: NOME DA MÚSICA + REINICIAR + FULLSCREEN + FECHAR + SCORE + VOZ/PLAYBACK */}
                    <div className="relative z-20 flex flex-col gap-3 px-4 sm:px-8 pt-4 pb-2 bg-gradient-to-b from-slate-950/95 via-slate-950/70 to-transparent">
                        {/* Linha 1: Título do Modo Karaokê + Botão de Fechar com X Vermelho no Topo Direito */}
                        <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-amber-500 via-orange-500 to-rose-500 flex items-center justify-center text-white shadow-lg shadow-orange-500/40 ring-2 ring-white/30 shrink-0">
                                    <i className="fas fa-microphone-lines text-base text-yellow-100 animate-pulse"></i>
                                </div>
                                <div className="flex flex-col">
                                    <span className="text-xs sm:text-sm font-black uppercase tracking-wider text-white">Modo Karaokê</span>
                                    <span className="text-[9px] font-black uppercase tracking-widest text-slate-400">FULLSCREEN</span>
                                </div>
                            </div>

                            {/* Botão de X vermelho no topo direito */}
                            <button
                                type="button"
                                onClick={handleCloseKaraokeMode}
                                className="w-10 h-10 rounded-full bg-rose-600 hover:bg-rose-500 text-white flex items-center justify-center transition-all cursor-pointer border-2 border-white/20 active:scale-95 shadow-lg shadow-rose-600/40 shrink-0"
                                title="Fechar Modo Karaokê (Esc)"
                            >
                                <i className="fas fa-times text-base font-black"></i>
                            </button>
                        </div>

                        {/* Linha 2: Nome da Música (não parecido com botão) + Botão Reiniciar à direita + Botão Fullscreen à direita do reiniciar */}
                        <div className="flex items-center justify-between gap-2 sm:gap-3 w-full">
                            {/* 1. Nome da Música: visual NÃO parecido com botão, com thumbnail e artista */}
                            <div className="flex items-center gap-2 sm:gap-2.5 flex-1 min-w-0 pr-1">
                                <div className="w-8 h-8 rounded-xl overflow-hidden shrink-0 border border-white/20 shadow-sm bg-slate-800">
                                    <MusicCoverImage 
                                        track={currentKaraokeMusic} 
                                        fallbackSrc={currentKaraokeMusic?.cover || user?.photo || '/images/user-music.svg'} 
                                        alt={currentKaraokeMusic?.title} 
                                        className="w-full h-full object-cover" 
                                        sizes="32px"
                                    />
                                </div>
                                <div className="flex flex-col min-w-0 flex-1">
                                    <span className="text-xs sm:text-sm font-black uppercase tracking-tight text-white truncate leading-tight">
                                        {currentKaraokeMusic?.title || 'Música Selecionada'}
                                    </span>
                                    <span className="text-[10px] font-semibold text-slate-400 truncate leading-tight">
                                        {currentKaraokeMusic?.artist || user?.name || 'Compositor'}
                                    </span>
                                </div>
                            </div>

                            {/* 2, 3 e 4. Botão Play/Pause, Reiniciar e Botão Fullscreen */}
                            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                                <button
                                    type="button"
                                    onClick={handleToggleKaraokePlayPause}
                                    className="px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-black text-[11px] sm:text-xs uppercase tracking-wider shadow-md flex items-center gap-1.5 cursor-pointer active:scale-95 transition-all shrink-0 border border-white/15"
                                    title={isAudioPlaying && karaokeStage === 'singing' ? "Pausar Reprodução" : "Tocar Reprodução"}
                                >
                                    <i className={`fas ${isAudioPlaying && karaokeStage === 'singing' ? 'fa-pause' : 'fa-play'} text-[11px] text-amber-300`}></i>
                                    <span>{isAudioPlaying && karaokeStage === 'singing' ? 'PAUSAR' : 'TOCAR'}</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => startKaraokeFlow(currentKaraokeMusic)}
                                    className="px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[11px] sm:text-xs uppercase tracking-wider shadow-md flex items-center gap-1.5 cursor-pointer active:scale-95 transition-all shrink-0"
                                    title="Reiniciar música do início (0:00)"
                                >
                                    <i className="fas fa-rotate-left text-[11px]"></i>
                                    <span>REINICIAR</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => {
                                        const isFs = document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement || document.msFullscreenElement;
                                        if (!isFs) {
                                            const docEl = document.documentElement;
                                            const reqFs = docEl.requestFullscreen || docEl.webkitRequestFullscreen || docEl.mozRequestFullScreen || docEl.msRequestFullscreen;
                                            if (reqFs) reqFs.call(docEl).catch?.(() => {});
                                        } else {
                                            const exitFs = document.exitFullscreen || document.webkitExitFullscreen || document.mozCancelFullScreen || document.msExitFullscreen;
                                            if (exitFs) exitFs.call(document).catch?.(() => {});
                                        }
                                    }}
                                    className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-white flex items-center justify-center transition-all cursor-pointer border border-white/20 active:scale-95 shadow-md shrink-0"
                                    title="Alternar Tela Cheia"
                                >
                                    <i className="fas fa-expand text-xs"></i>
                                </button>
                            </div>
                        </div>

                        {/* Linha 3: Área de Score (Zerada ou Última Avaliação) + Alternar Voz / Playback à direita do quadro */}
                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 sm:gap-3 w-full">
                            {/* Bloco Superior no mobile / Esquerda no desktop: Quadro do Score + Voz/Playback no mobile */}
                            <div className="flex items-center justify-between sm:justify-start gap-2 w-full sm:w-auto">
                                {/* 4. Quadro do Score */}
                                <div className="bg-slate-900/90 backdrop-blur-xl px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-2xl border border-white/15 shadow-xl flex items-center gap-1.5 sm:gap-2.5 shrink-0">
                                    <div className="flex flex-col">
                                        <span className="text-[8px] sm:text-[9px] font-black uppercase tracking-wider text-slate-400 leading-none">
                                            {isVocalEvalActive ? 'SCORE AO VIVO' : (karaokePerformanceScore.hasScore ? 'ÚLTIMO SCORE' : 'SCORE INTERPRETAÇÃO')}
                                        </span>
                                        <div className="flex items-center gap-1.5 mt-0.5">
                                            <span className="text-sm sm:text-base font-black font-mono tracking-tight text-white leading-none">
                                                {isVocalEvalActive ? (liveVocalScore.score || 0) : (karaokePerformanceScore.hasScore ? karaokePerformanceScore.score : 0)}
                                            </span>
                                            <span className="text-[10px] sm:text-xs font-bold text-amber-400/90 leading-none">/ 100</span>
                                        </div>
                                    </div>
                                    <span className={`text-[8px] sm:text-[9px] font-black uppercase px-2 py-0.5 rounded-md border ml-1 ${
                                        isVocalEvalActive
                                            ? (liveVocalScore.score > 0 ? 'bg-emerald-500/30 text-emerald-200 border-emerald-400/40' : 'bg-slate-800 text-slate-400 border-slate-700')
                                            : (karaokePerformanceScore.hasScore && karaokePerformanceScore.score > 0
                                                ? 'bg-amber-500/30 text-amber-300 border-amber-400/40'
                                                : 'bg-slate-800 text-slate-400 border-slate-700')
                                    }`}>
                                        {isVocalEvalActive 
                                            ? (liveVocalScore.score > 0 ? (liveVocalScore.level || 'ENSAIANDO') : 'SEM SCORE') 
                                            : (karaokePerformanceScore.hasScore && karaokePerformanceScore.score > 0 ? karaokePerformanceScore.level : 'SEM SCORE')}
                                    </span>
                                </div>

                                {/* Alternar com a voz ou somente instrumental no mobile (fica na mesma linha do Score) */}
                                <div className="flex sm:hidden items-center bg-slate-900/90 backdrop-blur-md p-1 rounded-2xl border border-white/15 text-[10px] font-black uppercase tracking-wider shadow-xl shrink-0">
                                    <button
                                        type="button"
                                        onClick={() => handleSwitchKaraokeAudioMode('guide')}
                                        className={`px-2.5 py-1.5 rounded-xl transition-all flex items-center gap-1 cursor-pointer ${
                                            karaokeAudioMode === 'guide'
                                                ? 'bg-amber-400 text-slate-950 shadow-md font-black'
                                                : 'text-white/70 hover:text-white'
                                        }`}
                                        title="Áudio com voz (Guia)"
                                    >
                                        <i className="fas fa-volume-high text-[10px]"></i>
                                        <span>Voz</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleSwitchKaraokeAudioMode('playback')}
                                        className={`px-2.5 py-1.5 rounded-xl transition-all flex items-center gap-1 cursor-pointer ${
                                            karaokeAudioMode === 'playback'
                                                ? 'bg-amber-400 text-slate-950 shadow-md font-black'
                                                : 'text-white/70 hover:text-white'
                                        }`}
                                        title="Áudio somente instrumental (Playback)"
                                    >
                                        <i className="fas fa-guitar text-[10px]"></i>
                                        <span>Playback</span>
                                    </button>
                                </div>
                            </div>

                            {/* 5. Alternar com a voz ou somente instrumental (no desktop) + Botões [Configurações] e [Download Mix] */}
                            <div className="flex items-center gap-1.5 sm:gap-2 w-full sm:w-auto shrink-0">
                                {/* Alternar no desktop */}
                                <div className="hidden sm:flex items-center bg-slate-900/90 backdrop-blur-md p-1 rounded-2xl border border-white/15 text-[11px] font-black uppercase tracking-wider shadow-xl shrink-0">
                                    <button
                                        type="button"
                                        onClick={() => handleSwitchKaraokeAudioMode('guide')}
                                        className={`px-3 py-2 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer ${
                                            karaokeAudioMode === 'guide'
                                                ? 'bg-amber-400 text-slate-950 shadow-md font-black'
                                                : 'text-white/70 hover:text-white'
                                        }`}
                                        title="Áudio com voz (Guia)"
                                    >
                                        <i className="fas fa-volume-high text-xs"></i>
                                        <span>Voz</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleSwitchKaraokeAudioMode('playback')}
                                        className={`px-3 py-2 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer ${
                                            karaokeAudioMode === 'playback'
                                                ? 'bg-amber-400 text-slate-950 shadow-md font-black'
                                                : 'text-white/70 hover:text-white'
                                        }`}
                                        title="Áudio somente instrumental (Playback)"
                                    >
                                        <i className="fas fa-guitar text-xs"></i>
                                        <span>Playback</span>
                                    </button>
                                </div>

                                {/* Botão Oficial [Configurações] */}
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        try {
                                            if (audioRef.current) {
                                                audioPitchEngine.connect(audioRef.current);
                                                audioPitchEngine.resume();
                                            }
                                        } catch (err) {
                                            console.warn('[AudioPitchEngine] Falha ao conectar no clique:', err);
                                        }
                                        setPitchBpmInitialTab('settings');
                                        setIsPitchBpmModalOpen(true);
                                    }}
                                    className={`flex-1 sm:flex-none px-3 py-2 sm:px-3.5 sm:py-2.5 rounded-2xl border text-[11px] font-black uppercase tracking-wider shadow-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 shrink-0 ${
                                        isPitchModified
                                            ? 'bg-purple-900/80 hover:bg-purple-800 text-purple-200 border-purple-400/60 shadow-purple-900/50'
                                            : 'bg-slate-900/90 hover:bg-purple-950/80 text-white/80 hover:text-white border-white/15 hover:border-purple-500/40'
                                    }`}
                                    title="Configurações de Tom, Efeitos e Mixagem"
                                >
                                    <i className="fas fa-sliders text-purple-400 text-[11px] sm:text-xs"></i>
                                    <span>Configurações</span>
                                    {isPitchModified && (
                                        <span className="w-2 h-2 rounded-full bg-purple-400 animate-pulse ml-0.5"></span>
                                    )}
                                </button>

                                {/* Botão Download Mix na Barra Superior se houver gravação */}
                                {(currentKaraokeVoiceBlob || currentKaraokeVoiceUrl || (savedKaraokeRecordings && savedKaraokeRecordings.length > 0)) && (
                                    <button
                                        type="button"
                                        disabled={isDownloadingMix}
                                        onClick={handleDownloadMix}
                                        className="flex-1 sm:flex-none px-3 py-2 sm:px-3.5 sm:py-2.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white border border-emerald-400/50 text-[11px] font-black uppercase tracking-wider shadow-lg shadow-emerald-950/50 transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 shrink-0"
                                        title="Download Mix da sua voz com playback e efeitos"
                                    >
                                        <i className={`fas ${isDownloadingMix ? 'fa-spinner fa-spin' : 'fa-download'} text-[11px] sm:text-xs`}></i>
                                        <span>{isDownloadingMix ? 'Exportando' : 'Download Mix'}</span>
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* ÁREA CENTRAL: CARREGAMENTO, CONTAGEM REGRESSIVA 5S OU LETRAS DO KARAOKÊ */}
                    <div 
                        ref={karaokeScrollRef}
                        className="relative z-10 flex-1 overflow-y-auto no-scrollbar scroll-smooth flex flex-col justify-start items-center py-8 px-4 sm:px-8 w-full select-none"
                        style={{ fontFamily: "'Montserrat', sans-serif" }}
                    >
                        {/* ESTADO 1: CARREGANDO LETRA E SINCRONIA */}
                        {karaokeStage === 'loading' && (
                            <div className="flex-1 flex flex-col items-center justify-center p-8 z-30 select-none animate-in fade-in zoom-in-95 duration-200">
                                <div className="w-20 h-20 rounded-3xl bg-gradient-to-tr from-amber-500 via-orange-500 to-rose-500 flex items-center justify-center text-white text-3xl shadow-2xl shadow-orange-500/50 animate-spin mb-6">
                                    <i className="fas fa-compact-disc"></i>
                                </div>
                                <h3 className="text-xl sm:text-2xl font-black text-white uppercase tracking-wider mb-2">
                                    Carregando Ambiente do Karaokê...
                                </h3>
                                <p className="text-sm font-bold text-amber-200/80">
                                    Sincronizando letra e áudio de <span className="text-amber-400 font-black">"{currentKaraokeMusic?.title}"</span>
                                </p>
                            </div>
                        )}

                        {/* ESTADO 2: CONTAGEM REGRESSIVA VISUAL DE 10 SEGUNDOS */}
                        {karaokeStage === 'countdown' && (
                            <div className="flex-1 flex flex-col items-center justify-center p-6 sm:p-8 z-30 select-none animate-in fade-in zoom-in duration-200">
                                <span className="text-xs sm:text-sm font-black uppercase tracking-[0.3em] text-amber-400 bg-amber-400/10 px-4 py-1.5 rounded-full border border-amber-400/30 mb-4">
                                    PREPARE SUA VOZ! 🎤
                                </span>

                                {/* Status do Microfone */}
                                {isVocalEvalActive ? (
                                    <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs bg-emerald-500/10 px-3.5 py-1.5 rounded-full border border-emerald-500/30 mb-6 animate-pulse shadow-sm">
                                        <i className="fas fa-microphone text-xs"></i>
                                        <span>Microfone conectado e ouvindo!</span>
                                    </div>
                                ) : isMicBlockedByBrowser ? (
                                    <div className="flex items-center gap-2 text-amber-300 font-bold text-xs bg-amber-500/20 px-3.5 py-1.5 rounded-full border border-amber-400/40 mb-6 shadow-sm">
                                        <i className="fas fa-headphones text-xs"></i>
                                        <span>Modo Ensaio (Microfone bloqueado nesta rede)</span>
                                    </div>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={() => toggleVocalEvaluation(true)}
                                        className="flex items-center gap-2 text-amber-300 hover:text-amber-200 font-bold text-xs bg-amber-500/20 hover:bg-amber-500/30 px-4 py-2 rounded-full border border-amber-400/50 mb-6 cursor-pointer transition-all active:scale-95 shadow-md"
                                    >
                                        <i className="fas fa-microphone text-xs animate-bounce"></i>
                                        <span>Clique para autorizar microfone</span>
                                    </button>
                                )}

                                <div className="w-32 h-32 sm:w-44 sm:h-44 rounded-full bg-gradient-to-tr from-amber-400 via-orange-500 to-rose-500 flex items-center justify-center text-white text-6xl sm:text-8xl font-black shadow-[0_0_80px_rgba(245,158,11,0.6)] ring-8 ring-white/30 animate-pulse mb-6">
                                    {karaokeCountdown}
                                </div>
                                <h3 className="text-2xl sm:text-3xl font-black text-white tracking-tight mb-1 text-center px-4">
                                    {currentKaraokeMusic?.title}
                                </h3>
                                <span className="text-xs sm:text-sm font-bold text-amber-200/70 mb-6">
                                    {karaokeAudioMode === 'playback' ? '🎹 Modo Playback Instrumental' : '🎙️ Modo Voz Original (Guia)'}
                                </span>

                                {/* Botão de Pular a Contagem */}
                                <button
                                    type="button"
                                    onClick={() => startAudioPlaybackForKaraoke(currentKaraokeMusic)}
                                    className="px-5 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-black text-xs uppercase tracking-wider border border-white/20 flex items-center gap-2 cursor-pointer active:scale-95 transition-all shadow-md"
                                    title="Pular contagem e iniciar agora"
                                >
                                    <span>Iniciar Agora</span>
                                    <i className="fas fa-forward-step text-xs"></i>
                                </button>
                            </div>
                        )}

                        {/* ESTADO 3: CANTO ATIVO OU ESPERA (HUD + LETRAS MONTSERRAT + BOLINHA ANTECIPADA) */}
                        {(karaokeStage === 'singing' || karaokeStage === 'idle' || karaokeStage === 'finished') && (
                            <>
                                {/* Botão Iniciar Karaokê se estiver no modo de espera (idle) */}
                                {karaokeStage === 'idle' && (
                                    <div className="flex flex-col items-center justify-center my-4 animate-in fade-in zoom-in-95 duration-200">
                                        <button
                                            type="button"
                                            onClick={() => startKaraokeFlow(currentKaraokeMusic)}
                                            className="px-8 py-3.5 rounded-2xl bg-gradient-to-r from-amber-400 via-orange-500 to-amber-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 font-black text-xs sm:text-sm uppercase tracking-wider shadow-xl shadow-amber-500/40 flex items-center gap-2.5 cursor-pointer active:scale-95 transition-all border border-amber-300 ring-4 ring-amber-400/20"
                                            title="Iniciar contagem e começar a cantar"
                                        >
                                            <i className="fas fa-play text-xs"></i>
                                            <span>COMEÇAR A CANTAR</span>
                                        </button>
                                    </div>
                                )}
                                {/* HUD de Avaliação Vocal ao Vivo com Botão de Salvar Pontuação Exclusivo */}
                                {isVocalEvalActive && (
                                    <div className="sticky top-2 z-30 mb-8 p-3.5 rounded-2xl bg-slate-900/95 backdrop-blur-md border border-amber-400/30 shadow-2xl flex flex-wrap items-center justify-between gap-3 max-w-2xl w-full mx-auto">
                                        <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-emerald-400">
                                            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping"></span>
                                            <span>Ao Vivo</span>
                                        </div>
                                        {vocalLiveFeedback ? (
                                            <div className="flex items-center gap-2.5">
                                                <span className={`text-xs sm:text-sm font-black ${vocalLiveFeedback.color} animate-pulse drop-shadow-md`}>
                                                    {vocalLiveFeedback.text}
                                                </span>
                                                {vocalLiveFeedback.note && (
                                                    <span className="text-[11px] font-black bg-amber-400 text-slate-950 px-2.5 py-0.5 rounded-lg shadow-sm">
                                                        🎵 {vocalLiveFeedback.note}
                                                    </span>
                                                )}
                                            </div>
                                        ) : (
                                            <span className="text-[11px] font-bold text-slate-300">
                                                Aguardando sua voz... Cante junto!
                                            </span>
                                        )}
                                        
                                        <div className="flex items-center gap-3">
                                            <div className="w-20 sm:w-24 h-2 bg-slate-800 rounded-full overflow-hidden border border-slate-700">
                                                <div 
                                                    className="h-full bg-gradient-to-r from-emerald-400 to-amber-400 transition-all duration-75"
                                                    style={{ width: `${Math.min(100, ((vocalLiveFeedback?.energy || 0.1) * 100))}%` }}
                                                ></div>
                                            </div>

                                            {/* Botão Salvar Pontuação no HUD Central */}
                                            <button
                                                type="button"
                                                onClick={handleSaveKaraokeScore}
                                                disabled={liveVocalScore.isSaving || liveVocalScore.saved}
                                                className={`px-3 py-1 rounded-lg font-black text-[9px] sm:text-[10px] uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer shadow-md active:scale-95 border ${
                                                    liveVocalScore.saved
                                                        ? 'bg-emerald-600 border-emerald-400 text-white'
                                                        : 'bg-gradient-to-r from-amber-400 via-orange-500 to-amber-500 text-slate-950 border-amber-300 shadow-amber-500/20 hover:scale-105'
                                                }`}
                                                title="Salvar Pontuação da Sessão no Perfil"
                                            >
                                                <i className={`fas ${liveVocalScore.isSaving ? 'fa-spinner fa-spin' : liveVocalScore.saved ? 'fa-check' : 'fa-save'}`}></i>
                                                <span>{liveVocalScore.isSaving ? 'Gravando' : liveVocalScore.saved ? 'Gravado!' : 'Salvar Score'}</span>
                                            </button>
                                        </div>
                                    </div>
                                )}

                                <div 
                                    ref={karaokeInnerRef}
                                    className="relative w-full max-w-[92vw] sm:max-w-[88vw] mx-auto text-center space-y-6 sm:space-y-10 py-6"
                                >
                                    {/* Bolinha Saltitante com Salto Arqueado em Tempo Real e Antecipação — SOMENTE NO MODO SINGING */}
                                    {karaokeStage === 'singing' && (
                                        <GlobalKaraokeBall
                                            linesData={karaokeStructuredLyrics}
                                            currentPlaybackTime={currentTime}
                                            isAnyAudioPlaying={isAudioPlaying}
                                            innerContainerRef={karaokeInnerRef}
                                            isActive={karaokeStage === 'singing'}
                                        />
                                    )}

                                    {karaokeStructuredLyrics && karaokeStructuredLyrics.length > 0 ? (
                                        karaokeStructuredLyrics.map((line, lIdx) => {
                                            if (line.isEmpty) {
                                                return <div key={lIdx} className="h-4 sm:h-6" />;
                                            }

                                            const nextLine = ensureArray(karaokeStructuredLyrics).slice(lIdx + 1).find(l => !l.isEmpty);
                                            const phraseWindowEnd = nextLine ? Number(nextLine.startTime || line.endTime) : Number(line.endTime || 0);
                                            const hasPlaybackStarted = (karaokeStage === 'singing') && ((currentTime > 0) || isAudioPlaying);
                                            const isThisPhraseActive = hasPlaybackStarted && (currentTime >= (line.startTime - 0.05)) && (currentTime < (phraseWindowEnd + 0.05));

                                            return (
                                                <div
                                                    key={lIdx}
                                                    id={isThisPhraseActive ? 'karaoke-fs-active-line' : `karaoke-fs-line-${lIdx}`}
                                                    className={`relative transition-all duration-300 py-4 sm:py-6 px-4 sm:px-8 rounded-3xl ${
                                                        isThisPhraseActive
                                                            ? 'bg-gradient-to-r from-amber-500/25 via-orange-500/35 to-amber-500/25 border border-amber-300/40 shadow-[0_0_50px_rgba(245,158,11,0.25)] scale-[1.02] backdrop-blur-md'
                                                            : 'opacity-40 hover:opacity-75'
                                                    }`}
                                                >
                                                    {/* Flexbox moderno com espaçamento amplo que elimina sobreposições */}
                                                    <div className="flex flex-wrap items-center justify-center gap-x-5 sm:gap-x-8 md:gap-x-10 gap-y-3 sm:gap-y-5 my-2">
                                                        {line.words && line.words.length > 0 ? (
                                                            line.words.map((w, wIdx) => {
                                                                const wordText = w.text || '';
                                                                if (!wordText) return null;
                                                                const isWordActive = hasPlaybackStarted && (currentTime >= ((w.start || 0) - 0.05)) && (currentTime <= ((w.end || 0) + 0.05));

                                                                return (
                                                                    <span
                                                                        key={wIdx}
                                                                        id={`karaoke-fs-word-${lIdx}-${wIdx}`}
                                                                        onClick={() => {
                                                                            if (audioRef.current) {
                                                                                audioRef.current.currentTime = w.start;
                                                                                setCurrentTime(w.start);
                                                                                if (audioRef.current.paused) {
                                                                                    audioRef.current.play().catch(() => {});
                                                                                    setIsAudioPlaying(true);
                                                                                }
                                                                                if (karaokeStage !== 'singing') {
                                                                                    setKaraokeStage('singing');
                                                                                }
                                                                            }
                                                                        }}
                                                                        className={`relative inline-block transition-all duration-200 cursor-pointer text-2xl sm:text-4xl md:text-5xl lg:text-6xl tracking-wide select-none px-1 py-0.5 rounded-xl ${
                                                                            isWordActive
                                                                                ? 'text-amber-400 font-black drop-shadow-[0_0_30px_rgba(251,191,36,1)]'
                                                                                : isThisPhraseActive
                                                                                    ? 'text-white font-black hover:text-amber-200'
                                                                                    : 'text-white/40 font-extrabold hover:text-white/80'
                                                                        }`}
                                                                        title={`Ir para: ${wordText}`}
                                                                    >
                                                                        {wordText}
                                                                    </span>
                                                                );
                                                            })
                                                        ) : (
                                                            <span className={`text-2xl sm:text-4xl md:text-5xl lg:text-6xl font-black ${isThisPhraseActive ? 'text-amber-400' : 'text-white/40'}`}>
                                                                {line.text}
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            );
                                        })
                                    ) : (
                                        <div className="py-24 text-white/50 font-bold text-lg sm:text-2xl flex flex-col items-center gap-4">
                                            <div className="w-16 h-16 rounded-full bg-white/10 flex items-center justify-center">
                                                <i className="fas fa-music text-2xl text-amber-300"></i>
                                            </div>
                                            <p>Nenhuma letra sincronizada disponível para esta faixa.</p>
                                        </div>
                                    )}
                                </div>
                            </>
                        )}
                    </div>

                    {/* BARRA DE PROGRESSO NA BASE COM CONTROLE PLAY/PAUSE */}
                    <div className="relative z-20 flex flex-col gap-1.5 px-6 sm:px-12 py-3 bg-gradient-to-t from-slate-950 via-slate-950/80 to-transparent">
                        <div className="flex items-center gap-3 w-full max-w-4xl mx-auto">
                            <button
                                type="button"
                                onClick={handleToggleKaraokePlayPause}
                                className="w-8 h-8 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 flex items-center justify-center transition-all cursor-pointer active:scale-90 shadow-md shrink-0"
                                title={isAudioPlaying && karaokeStage === 'singing' ? "Pausar" : "Tocar"}
                            >
                                <i className={`fas ${isAudioPlaying && karaokeStage === 'singing' ? 'fa-pause' : 'fa-play'} text-xs`}></i>
                            </button>
                            <span className="text-[11px] sm:text-xs font-mono font-black text-amber-300 w-12 text-right">
                                {formatTime(karaokeStage === 'singing' ? currentTime : 0)}
                            </span>
                            <div 
                                onClick={(e) => {
                                    const rect = e.currentTarget.getBoundingClientRect();
                                    const clickX = e.clientX - rect.left;
                                    const percent = Math.min(1, Math.max(0, clickX / rect.width));
                                    const dur = duration || currentKaraokeMusic?.duration || 180;
                                    const targetTime = percent * dur;
                                    if (audioRef.current) {
                                        audioRef.current.currentTime = targetTime;
                                        setCurrentTime(targetTime);
                                    }
                                }}
                                className="relative flex-1 h-2.5 sm:h-3 bg-white/15 hover:bg-white/25 rounded-full overflow-hidden cursor-pointer transition-all group"
                            >
                                <div 
                                    className="h-full bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500 rounded-full transition-all duration-100 shadow-[0_0_15px_rgba(249,115,22,0.8)]"
                                    style={{ width: `${karaokeStage === 'singing' ? Math.min(100, Math.max(0, ((currentTime) / (duration || currentKaraokeMusic?.duration || 180)) * 100)) : 0}%` }}
                                />
                            </div>
                            <span className="text-[11px] sm:text-xs font-mono font-bold text-white/60 w-12">
                                {formatTime(duration || currentKaraokeMusic?.duration || 180)}
                            </span>
                        </div>
                    </div>
                </div>
            )}

            {/* MODAL DE RESULTADO / PONTUAÇÃO DO KARAOKÊ (ABSOLUTAMENTE POR CIMA DO KARAOKÊ) */}
            {isVocalScoreModalOpen && vocalScoreSummary && (
                <div className="fixed inset-0 z-[999999] flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-xl animate-in fade-in duration-200" style={{ fontFamily: "'Montserrat', sans-serif" }}>
                    <div className="bg-white rounded-3xl sm:rounded-[36px] max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-100 flex flex-col items-center text-center relative overflow-hidden animate-in zoom-in-95 duration-200">
                        {/* Brilho de Fundo */}
                        <div className="absolute -top-24 -right-24 w-60 h-60 bg-amber-400/20 rounded-full blur-3xl pointer-events-none"></div>
                        <div className="absolute -bottom-24 -left-24 w-60 h-60 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none"></div>

                        {/* Botão Fechar Modal e Karaokê */}
                        <button
                            type="button"
                            onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                handleCloseKaraokeMode();
                            }}
                            className="absolute top-4 right-4 w-9 h-9 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-500 hover:text-rose-700 border border-rose-200/60 flex items-center justify-center transition-all cursor-pointer z-10"
                            title="Fechar Karaokê (Voltar à vitrine)"
                        >
                            <i className="fas fa-times font-bold"></i>
                        </button>

                        {/* Ícone de Troféu, Microfone Mutado ou Headphones de Ensaio */}
                        <div className={`w-20 h-20 rounded-3xl ${
                            vocalScoreSummary.isEnsaioMode
                                ? 'bg-amber-100 text-amber-600 border border-amber-300 shadow-lg'
                                : vocalScoreSummary.totalScore > 0
                                    ? 'bg-gradient-to-tr from-amber-400 via-orange-500 to-amber-500 text-white shadow-xl shadow-amber-400/30 animate-bounce'
                                    : 'bg-slate-100 text-slate-400 border border-slate-200'
                        } flex items-center justify-center text-3xl mb-4`}>
                            <i className={`fas ${
                                vocalScoreSummary.isEnsaioMode
                                    ? 'fa-headphones'
                                    : vocalScoreSummary.totalScore > 0
                                        ? 'fa-trophy'
                                        : 'fa-microphone-slash'
                            }`}></i>
                        </div>

                        <span className={`text-[10px] font-black uppercase tracking-[0.2em] px-3 py-1 rounded-full border mb-2 ${
                            vocalScoreSummary.isEnsaioMode
                                ? 'text-amber-700 bg-amber-50 border-amber-300'
                                : vocalScoreSummary.totalScore > 0
                                    ? 'text-amber-600 bg-amber-50 border-amber-200'
                                    : 'text-slate-500 bg-slate-100 border-slate-200'
                        }`}>
                            {vocalScoreSummary.isEnsaioMode ? 'Modo Ensaio Concluído' : (vocalScoreSummary.totalScore > 0 ? 'Avaliação Vocal Concluída' : 'Sem Pontuação Registrada')}
                        </span>

                        <h3 className="text-2xl sm:text-3xl font-black text-slate-800 tracking-tight mb-1">
                            {vocalScoreSummary.isEnsaioMode
                                ? 'Bom Treino! 🎵'
                                : vocalScoreSummary.totalScore >= 90 
                                    ? 'Show Impecável! 🌟' 
                                    : vocalScoreSummary.totalScore >= 70 
                                        ? 'Muito Bem Cantado! 👏' 
                                        : vocalScoreSummary.totalScore > 0 
                                            ? 'Bom Ensaio! Continue! 🎵' 
                                            : 'Nenhuma Voz Detectada 🎤'}
                        </h3>
                        <p className="text-xs text-slate-500 font-medium mb-6">
                            {vocalScoreSummary.isEnsaioMode
                                ? 'Esta execução foi no Modo Ensaio pois o microfone está bloqueado nesta conexão de rede.'
                                : vocalScoreSummary.totalScore > 0
                                    ? `${currentKaraokeMusic?.title || 'Sua música'} (${karaokeAudioMode === 'playback' ? 'Modo Playback Instrumental' : 'Modo Guia'})`
                                    : 'Não identificamos sua voz no microfone durante a execução. Cante junto com a letra para ser avaliado!'}
                        </p>

                        {vocalScoreSummary.isEnsaioMode ? (
                            <div className="w-full bg-amber-50/80 rounded-2xl p-5 border border-amber-200/80 mb-5 flex flex-col items-center justify-center text-center">
                                <div className="w-12 h-12 rounded-2xl bg-amber-400/20 text-amber-700 flex items-center justify-center text-xl mb-2.5">
                                    <i className="fas fa-laptop"></i>
                                </div>
                                <h4 className="text-sm font-black text-slate-800 mb-1">Quer ver sua nota de afinação e ritmo?</h4>
                                <p className="text-xs text-slate-600 leading-relaxed max-w-xs">
                                    Navegadores móveis exigem HTTPS para liberar o microfone.
                                    Para cantar com avaliação em tempo real e salvar seu recorde, acesse pelo computador em:
                                    <br />
                                    <span className="font-mono font-bold text-amber-700 bg-amber-100/80 px-2 py-0.5 rounded mt-1 inline-block">http://localhost:8000</span>
                                </p>
                            </div>
                        ) : (
                            <>
                                {/* Placar Gigante */}
                                <div className="w-full bg-slate-50 rounded-2xl p-4 border border-slate-100 mb-5 flex items-center justify-around">
                                    <div>
                                        <div className="text-4xl sm:text-5xl font-black text-slate-900 tracking-tight">
                                            {vocalScoreSummary.totalScore}
                                            <span className="text-xl text-slate-400 font-bold">/100</span>
                                        </div>
                                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Pontuação Geral</span>
                                    </div>
                                </div>

                                {/* Barras de Desempenho Rítmico e Afinação */}
                                <div className="w-full space-y-3 mb-6 text-left">
                                    <div>
                                        <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
                                            <span className="flex items-center gap-1.5">
                                                <i className="fas fa-stopwatch text-indigo-500"></i> Métrica Rítmica (Timing)
                                            </span>
                                            <span className="font-black text-indigo-600">{vocalScoreSummary.rhythmScore}%</span>
                                        </div>
                                        <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                                            <div 
                                                className="h-full bg-gradient-to-r from-indigo-500 to-blue-500 rounded-full transition-all duration-1000"
                                                style={{ width: `${vocalScoreSummary.rhythmScore}%` }}
                                            ></div>
                                        </div>
                                    </div>

                                    <div>
                                        <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
                                            <span className="flex items-center gap-1.5">
                                                <i className="fas fa-music text-purple-500"></i> Afinação & Presença Tonal
                                            </span>
                                            <span className="font-black text-purple-600">{vocalScoreSummary.pitchScore}%</span>
                                        </div>
                                        <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                                            <div 
                                                className="h-full bg-gradient-to-r from-purple-500 to-pink-500 rounded-full transition-all duration-1000"
                                                style={{ width: `${vocalScoreSummary.pitchScore}%` }}
                                            ></div>
                                        </div>
                                    </div>
                                </div>
                            </>
                        )}

                        {/* Botão Salvar Pontuação (apenas quando logado e com pontuação > 0) */}
                        {vocalScoreSummary.totalScore > 0 && authUser && (
                            <button
                                type="button"
                                disabled={vocalScoreSummary.isSaving || vocalScoreSummary.saved}
                                onClick={handleSaveKaraokeScore}
                                className={`w-full py-3.5 px-4 rounded-2xl font-black text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg active:scale-95 mb-2.5 ${
                                    vocalScoreSummary.saved
                                        ? 'bg-emerald-600 text-white'
                                        : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-200'
                                }`}
                            >
                                {vocalScoreSummary.isSaving ? (
                                    <>
                                        <i className="fas fa-spinner fa-spin"></i>
                                        <span>Gravando...</span>
                                    </>
                                ) : vocalScoreSummary.saved ? (
                                    <>
                                        <i className="fas fa-check-circle"></i>
                                        <span>Pontuação Salva no Perfil!</span>
                                    </>
                                ) : (
                                    <>
                                        <i className="fas fa-save"></i>
                                        <span>Salvar Pontuação</span>
                                    </>
                                )}
                            </button>
                        )}

                        {/* Botão Púrpura: Configurar Mix dessa gravação */}
                        <button
                            type="button"
                            onClick={() => {
                                try {
                                    if (audioRef.current) {
                                        audioPitchEngine.connect(audioRef.current);
                                        audioPitchEngine.resume();
                                    }
                                } catch (err) {
                                    console.warn('[AudioPitchEngine] Falha ao conectar no clique:', err);
                                }
                                setPitchBpmInitialTab('mixer');
                                setIsPitchBpmModalOpen(true);
                            }}
                            className="w-full py-3.5 px-4 rounded-2xl font-black text-xs uppercase tracking-wider bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-600 hover:from-purple-500 hover:to-indigo-500 text-white flex items-center justify-center gap-2 cursor-pointer shadow-xl shadow-purple-900/40 active:scale-95 mb-2.5 border border-purple-400/50 transition-all"
                            title="Configurar Mix dessa gravação"
                        >
                            <i className="fas fa-sliders text-xs"></i>
                            <span>Configurar Mix dessa gravação</span>
                        </button>

                        {/* Botão Download Mix no Modal de Pontuação */}
                        {(currentKaraokeVoiceBlob || currentKaraokeVoiceUrl || (savedKaraokeRecordings && savedKaraokeRecordings.length > 0)) && (
                            <button
                                type="button"
                                disabled={isDownloadingMix}
                                onClick={handleDownloadMix}
                                className="w-full py-3.5 px-4 rounded-2xl font-black text-xs uppercase tracking-wider bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-600 hover:from-emerald-500 hover:to-teal-500 text-white flex items-center justify-center gap-2 cursor-pointer shadow-lg active:scale-95 mb-2.5 border border-emerald-400/40 transition-all"
                            >
                                <i className={`fas ${isDownloadingMix ? 'fa-spinner fa-spin' : 'fa-download'} text-xs`}></i>
                                <span>{isDownloadingMix ? 'Gerando Mixagem...' : 'Download Mix (Voz + Playback)'}</span>
                            </button>
                        )}

                        {/* Botão Cantar Novamente (Sempre disponível) */}
                        <button
                            type="button"
                            onClick={() => {
                                setIsVocalScoreModalOpen(false);
                                setVocalScoreSummary(null);
                                startKaraokeFlow(currentKaraokeMusic);
                            }}
                            className="w-full py-3.5 px-4 rounded-2xl font-black text-xs uppercase tracking-wider bg-amber-400 hover:bg-amber-300 text-slate-950 flex items-center justify-center gap-2 cursor-pointer shadow-lg active:scale-95 mb-3"
                        >
                            <i className="fas fa-rotate-left"></i>
                            <span>Cantar Novamente</span>
                        </button>

                        {/* Opções de Navegação Pós-Execução (Próxima Música da Vitrine ou Encerrar) */}
                        {(() => {
                            const curIdx = karaokePlaylist.findIndex(m => m.id === currentKaraokeMusic?.id);
                            const hasNext = curIdx !== -1 && curIdx < karaokePlaylist.length - 1;

                            return (
                                <div className="w-full grid grid-cols-2 gap-3">
                                    {/* Próxima Música / Concluir */}
                                    <button
                                        type="button"
                                        onClick={() => {
                                            const nextIndex = curIdx !== -1 ? curIdx + 1 : 0;
                                            if (nextIndex < karaokePlaylist.length) {
                                                const nextTrack = karaokePlaylist[nextIndex];
                                                setIsVocalScoreModalOpen(false);
                                                setVocalScoreSummary(null);
                                                startKaraokeFlow(nextTrack);
                                            } else {
                                                handleCloseKaraokeMode();
                                                Swal.fire({
                                                    title: 'Fim do Karaokê! 🎶',
                                                    text: 'Você concluiu todas as músicas disponíveis no Karaokê desta vitrine.',
                                                    icon: 'success',
                                                    confirmButtonText: 'Voltar à Vitrine',
                                                    confirmButtonColor: '#f59e0b',
                                                    customClass: { popup: 'rounded-3xl' }
                                                });
                                            }
                                        }}
                                        className={`py-3.5 px-3 sm:px-4 rounded-2xl font-black text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95 shadow-md ${
                                            hasNext
                                                ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-amber-400/20'
                                                : 'bg-emerald-500 hover:bg-emerald-400 text-white shadow-emerald-500/20'
                                        }`}
                                        title={hasNext ? "Avançar para a próxima música da vitrine" : "Concluir Karaokê e voltar à vitrine"}
                                    >
                                        <i className={`fas ${hasNext ? 'fa-forward-step' : 'fa-check'} text-xs`}></i>
                                        <span>{hasNext ? 'Próxima' : 'Concluir'}</span>
                                    </button>

                                    {/* Encerrar Karaokê */}
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.preventDefault();
                                            e.stopPropagation();
                                            handleCloseKaraokeMode();
                                        }}
                                        className="py-3.5 px-3 sm:px-4 rounded-2xl font-black text-xs uppercase tracking-wider bg-rose-50 hover:bg-rose-100 text-rose-600 transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95 border border-rose-200 shadow-sm"
                                        title="Sair do Karaokê e voltar à vitrine"
                                    >
                                        <i className="fas fa-power-off text-xs"></i>
                                        <span>Encerrar</span>
                                    </button>
                                </div>
                            );
                        })()}
                    </div>
                </div>
            )}

            {/* MODAL GLOBAL DE CONFIGURAÇÕES (TOM, EFEITOS, MIXAGEM E MONITORAMENTO) */}
            <PitchBpmControlModal
                isOpen={isPitchBpmModalOpen}
                onClose={handleClosePitchBpmModal}
                initialTab={pitchBpmInitialTab}
                originalKey={activePitchOriginalKey}
                originalBpm={activePitchOriginalBpm}
                pitchSemitones={pitchSemitones}
                onChangePitch={handleChangePitch}
                playbackSpeed={playbackSpeed}
                onChangeSpeed={handleChangeSpeed}
                onReset={handleResetPitchBpm}
                isPitchDisabled={isPitchDisabled}
                disabledPitchReason="Ajuste de tonalidade disponível somente no modo Karaokê."
                voicePreset={voicePreset}
                onChangeVoicePreset={setVoicePreset}
                reverbLevel={reverbLevel}
                onChangeReverb={setReverbLevel}
                delayLevel={delayLevel}
                onChangeDelay={setDelayLevel}
                voiceVolume={voiceVolume}
                onChangeVoiceVolume={setVoiceVolume}
                playbackVolume={playbackVolume}
                onChangePlaybackVolume={setPlaybackVolume}
                monitorVoice={monitorVoice}
                onToggleMonitor={handleToggleMonitor}
                isPlaybackPlaying={isAudioPlaying}
                onTogglePlayback={handleTogglePlaybackInModal}
                onSaveSettings={handleSaveKaraokeSettings}
                isSavingSettings={isSavingKaraokeSettings}
                savedRecordings={savedKaraokeRecordings}
                activeRecordingUrl={currentKaraokeVoiceUrl}
                onSelectRecording={handleSelectRecording}
                onDownloadMix={handleDownloadMix}
                isDownloadingMix={isDownloadingMix}
                voiceSyncOffsetMs={voiceSyncOffsetMs}
                onChangeVoiceSyncOffset={handleChangeVoiceSyncOffset}
                isMixPreviewPlaying={isMixPreviewPlaying}
                onToggleMixPreview={handleToggleMixPreview}
                mixPreviewCurrentTime={mixPreviewCurrentTime}
                mixPreviewDuration={mixPreviewDuration}
                onSeekMixPreview={handleSeekMixPreview}
                onSkipMixPreview={handleSkipMixPreview}
            />

            {/* Modal de Instalação PWA da Vitrine Virtual */}
            <PwaInstallModal
                isOpen={isPwaModalOpen}
                onClose={() => setIsPwaModalOpen(false)}
                context="vitrine"
                composerName={composerDisplayName}
                slug={composerSlug}
                hasNativePrompt={hasNativePrompt}
                isIOS={isIOS}
                onInstallNative={promptInstall}
            />
        </div>
    );
}

import React, { useState, useMemo } from 'react';
import {
    ZERNIO_SUPPORTED_PLATFORMS,
    validateSocialHandle,
    extractCleanSocialHandle,
    normalizePlatformKey,
    parseSocialNetworks,
} from '@/Utils/socialPlatforms';

export default function SocialNetworksEditor({
    value = {},
    onChange,
    disabled = false,
    serverErrors = {},
}) {
    // Garante que o valor inicial seja um objeto { platformId: '@handle' }
    const networksMap = useMemo(() => parseSocialNetworks(value), [value]);

    // Estados locais de interface
    const [searchFilter, setSearchFilter] = useState('');
    const [activeCategory, setActiveCategory] = useState('all'); // 'all' | 'primary' | 'configured'

    // Contagem de redes já cadastradas e válidas
    const configuredCount = useMemo(() => {
        return Object.entries(networksMap).filter(([k, v]) => {
            if (!v || String(v).trim() === '') return false;
            const res = validateSocialHandle(k, v);
            return res.valid && !res.empty;
        }).length;
    }, [networksMap]);

    // Manipula a alteração de um campo de rede social
    const handleFieldChange = (platformId, rawText) => {
        if (disabled) return;

        const platformKey = normalizePlatformKey(platformId);
        const trimmed = (rawText || '').trim();

        if (!trimmed) {
            const next = { ...networksMap };
            delete next[platformKey];
            onChange?.(next);
            return;
        }

        // Se o usuário colou URL completa, extrai e formata automaticamente
        const validation = validateSocialHandle(platformKey, rawText);
        const nextValue = validation.handle || rawText;

        const next = {
            ...networksMap,
            [platformKey]: nextValue,
        };
        onChange?.(next);
    };

    // Limpa uma rede social
    const handleClearField = (platformId) => {
        if (disabled) return;
        const platformKey = normalizePlatformKey(platformId);
        const next = { ...networksMap };
        delete next[platformKey];
        onChange?.(next);
    };

    // Filtra as plataformas exibidas
    const displayedPlatforms = useMemo(() => {
        return ZERNIO_SUPPORTED_PLATFORMS.filter((p) => {
            // Filtro por busca
            if (searchFilter.trim()) {
                const q = searchFilter.toLowerCase().trim();
                const matchName = p.name.toLowerCase().includes(q);
                const matchDesc = p.desc.toLowerCase().includes(q);
                const matchId = p.id.toLowerCase().includes(q);
                if (!matchName && !matchDesc && !matchId) return false;
            }

            // Filtro por categoria
            if (activeCategory === 'primary') {
                return !!p.isPrimary;
            }
            if (activeCategory === 'configured') {
                const val = networksMap[p.id];
                return val && String(val).trim() !== '';
            }

            return true;
        });
    }, [searchFilter, activeCategory, networksMap]);

    return (
        <div className="space-y-4">
            {/* Cabeçalho da Seção */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-4 sm:p-5 rounded-2xl text-white shadow-md">
                <div className="flex items-start sm:items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-300 text-lg shrink-0">
                        <i className="fas fa-bullhorn"></i>
                    </div>
                    <div>
                        <div className="flex items-center gap-2 flex-wrap">
                            <h4 className="font-black text-sm sm:text-base text-white tracking-wide">
                                Redes Sociais para Marcação Oficial
                            </h4>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-indigo-500/30 text-indigo-200 border border-indigo-400/30 uppercase tracking-wider">
                                Zernio API
                            </span>
                        </div>
                        <p className="text-xs text-slate-300 font-medium mt-0.5 leading-relaxed">
                            Cadastre seu @perfil nas redes suportadas. A plataforma marcará você automaticamente como autor/compositor nas publicações oficiais de suas músicas.
                        </p>
                    </div>
                </div>

                <div className="shrink-0 flex items-center gap-2 self-start sm:self-auto bg-white/10 px-3 py-1.5 rounded-xl border border-white/10 text-xs font-bold">
                    <i className="fas fa-check-circle text-emerald-400"></i>
                    <span>{configuredCount} de {ZERNIO_SUPPORTED_PLATFORMS.length} cadastradas</span>
                </div>
            </div>

            {/* Barra de Filtros e Busca */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1">
                {/* Abas de Filtro */}
                <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl w-fit">
                    <button
                        type="button"
                        onClick={() => setActiveCategory('all')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
                            activeCategory === 'all'
                                ? 'bg-white text-indigo-700 shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                        }`}
                    >
                        Todas as Redes ({ZERNIO_SUPPORTED_PLATFORMS.length})
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveCategory('primary')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
                            activeCategory === 'primary'
                                ? 'bg-white text-indigo-700 shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                        }`}
                    >
                        Mais Usadas (6)
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveCategory('configured')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer flex items-center gap-1 ${
                            activeCategory === 'configured'
                                ? 'bg-white text-indigo-700 shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                        }`}
                    >
                        <span>Preenchidas</span>
                        <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                            configuredCount > 0 ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-200 text-slate-500'
                        }`}>
                            {configuredCount}
                        </span>
                    </button>
                </div>

                {/* Campo de Busca Rápida */}
                <div className="relative w-full sm:w-64">
                    <i className="fas fa-search absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>
                    <input
                        type="text"
                        value={searchFilter}
                        onChange={(e) => setSearchFilter(e.target.value)}
                        placeholder="Buscar rede social..."
                        className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-8 py-2 text-xs font-bold text-slate-700 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 transition-all"
                    />
                    {searchFilter && (
                        <button
                            type="button"
                            onClick={() => setSearchFilter('')}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs cursor-pointer"
                        >
                            <i className="fas fa-times-circle"></i>
                        </button>
                    )}
                </div>
            </div>

            {/* Grid de Redes Sociais */}
            {displayedPlatforms.length === 0 ? (
                <div className="text-center py-8 px-4 bg-slate-50 border border-dashed border-slate-200 rounded-2xl">
                    <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 text-xl mx-auto mb-2">
                        <i className="fas fa-share-alt"></i>
                    </div>
                    <p className="text-sm font-bold text-slate-700">Nenhuma rede social encontrada com o filtro selecionado.</p>
                    <button
                        type="button"
                        onClick={() => { setSearchFilter(''); setActiveCategory('all'); }}
                        className="mt-2 text-xs font-black text-indigo-600 hover:underline cursor-pointer"
                    >
                        Mostrar todas as redes sociais
                    </button>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {displayedPlatforms.map((platform) => {
                        const rawValue = networksMap[platform.id] || '';
                        const validation = validateSocialHandle(platform.id, rawValue);
                        const serverError = serverErrors[`redes_sociais.${platform.id}`] || serverErrors[platform.id];
                        const isFilled = rawValue.trim() !== '';
                        const isValid = isFilled && validation.valid && !serverError;
                        const hasError = isFilled && (!validation.valid || !!serverError);

                        return (
                            <div
                                key={platform.id}
                                className={`p-3.5 rounded-2xl border transition-all ${
                                    isValid
                                        ? 'bg-emerald-50/30 border-emerald-200/80 shadow-2xs'
                                        : hasError
                                        ? 'bg-rose-50/40 border-rose-200 shadow-2xs'
                                        : 'bg-white border-slate-200/80 hover:border-slate-300'
                                }`}
                            >
                                {/* Topo do Card: Ícone, Nome e Badge de Status */}
                                <div className="flex items-center justify-between gap-2 mb-2">
                                    <div className="flex items-center gap-2.5 min-w-0">
                                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-sm shrink-0 ${
                                            platform.badgeColor || 'bg-slate-900 text-white'
                                        }`}>
                                            <i className={platform.icon}></i>
                                        </div>
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-1.5">
                                                <span className="font-black text-xs text-slate-800 truncate">
                                                    {platform.name}
                                                </span>
                                                {platform.isPrimary && (
                                                    <span className="px-1.5 py-0.2 rounded text-[9px] font-black bg-indigo-50 text-indigo-600 uppercase tracking-wider">
                                                        Principal
                                                    </span>
                                                )}
                                            </div>
                                            <div className="text-[10px] text-slate-400 font-medium truncate">
                                                {platform.desc}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Status Badge */}
                                    <div className="shrink-0">
                                        {isValid ? (
                                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 border border-emerald-200">
                                                <i className="fas fa-check text-[9px]"></i>
                                                <span>Válido</span>
                                            </span>
                                        ) : hasError ? (
                                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-100 text-rose-800 border border-rose-200">
                                                <i className="fas fa-times text-[9px]"></i>
                                                <span>Inválido</span>
                                            </span>
                                        ) : (
                                            <span className="text-[10px] font-bold text-slate-400">
                                                Opcional
                                            </span>
                                        )}
                                    </div>
                                </div>

                                {/* Campo de Entrada com Prefixo e Botões */}
                                <div className="relative flex items-center">
                                    {platform.prefix && (
                                        <span className="absolute left-3.5 text-xs font-black text-slate-400 select-none">
                                            {platform.prefix}
                                        </span>
                                    )}
                                    <input
                                        type="text"
                                        disabled={disabled}
                                        value={rawValue}
                                        onChange={(e) => handleFieldChange(platform.id, e.target.value)}
                                        placeholder={platform.placeholder}
                                        className={`w-full rounded-xl text-xs font-bold transition-all ${
                                            platform.prefix ? 'pl-8' : 'pl-3.5'
                                        } pr-20 py-2.5 border ${
                                            isValid
                                                ? 'bg-white border-emerald-300 text-emerald-900 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100'
                                                : hasError
                                                ? 'bg-white border-rose-300 text-rose-900 focus:border-rose-500 focus:ring-2 focus:ring-rose-100'
                                                : 'bg-slate-50/70 border-slate-200 text-slate-800 hover:bg-white focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100'
                                        } ${disabled ? 'opacity-60 cursor-not-allowed' : ''}`}
                                    />

                                    {/* Ações à Direita: Botão de Teste e Limpar */}
                                    <div className="absolute right-2 flex items-center gap-1">
                                        {isValid && validation.url && (
                                            <a
                                                href={validation.url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                title={`Testar link do ${platform.name} em nova aba`}
                                                className="px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-[10px] font-black transition-colors flex items-center gap-1 border border-emerald-200 cursor-pointer"
                                            >
                                                <span>Testar</span>
                                                <i className="fas fa-external-link-alt text-[8px]"></i>
                                            </a>
                                        )}

                                        {isFilled && !disabled && (
                                            <button
                                                type="button"
                                                onClick={() => handleClearField(platform.id)}
                                                title="Remover perfil"
                                                className="w-6 h-6 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors flex items-center justify-center text-xs cursor-pointer"
                                            >
                                                <i className="fas fa-times"></i>
                                            </button>
                                        )}
                                    </div>
                                </div>

                                {/* Mensagens de Validação e Dicas */}
                                <div className="mt-1 px-1 min-h-[16px]">
                                    {hasError ? (
                                        <p className="text-[10px] font-bold text-rose-600 flex items-center gap-1 animate-in fade-in">
                                            <i className="fas fa-exclamation-circle text-[9px] shrink-0"></i>
                                            <span>{serverError || validation.error}</span>
                                        </p>
                                    ) : isFilled ? (
                                        <p className="text-[10px] font-medium text-emerald-600 flex items-center gap-1">
                                            <i className="fas fa-check-circle text-[9px] shrink-0"></i>
                                            <span>Perfil válido para marcações automáticas</span>
                                        </p>
                                    ) : (
                                        <p className="text-[10px] text-slate-400 truncate">
                                            {platform.rulesDesc}
                                        </p>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

import React, { useState, useEffect } from 'react';
import Swal from 'sweetalert2';
import TemplateCardThumbnail from './TemplateCardThumbnail';
import {
    ALL_FORMATS,
    getTemplateDraft,
    saveFormatToDraft,
    removeFormatFromDraft,
    clearTemplateDraft,
    captureAllFormatsToDraft,
    importImageBaseToVideoDraft,
    convertDraftToTemplate,
} from './CustomTemplateManager';

export default function TemplateDraftModal({
    isOpen,
    onClose,
    type = 'image', // 'image' | 'video'
    activeFormat = '1:1',
    formatStates = {},
    currentPositions = {},
    currentTitlePosition = 'top-left',
    currentTitleScale = 1.0,
    currentComposersScale = 1.0,
    currentSecondaryScaleRatio = 0.60,
    currentLogoAlign = 'right',
    videoFields = {},
    boundingBoxes = null,
    totalComposers = 4,
    imageSourceForVideo = null, // configurações do gerador de imagens para herança
    onSwitchFormat,
    onTemplateCreated,
}) {
    if (!isOpen) return null;

    const [draft, setDraft] = useState(() => getTemplateDraft(type));
    const [templateName, setTemplateName] = useState(() => draft.name || '');
    const [isConverting, setIsConverting] = useState(false);

    // Sincroniza estado do rascunho com o armazenamento e eventos locais
    useEffect(() => {
        const handleDraftUpdated = (e) => {
            if (e.detail?.type === type) {
                setDraft(e.detail.draft);
                if (e.detail.draft?.name) setTemplateName(e.detail.draft.name);
            }
        };

        window.addEventListener('topmidia_template_draft_updated', handleDraftUpdated);
        setDraft(getTemplateDraft(type));

        return () => window.removeEventListener('topmidia_template_draft_updated', handleDraftUpdated);
    }, [type, isOpen]);

    const configuredFormats = Object.keys(draft.formats || {});
    const configuredCount = configuredFormats.length;
    const isComplete = ALL_FORMATS.every(fmt => !!draft.formats?.[fmt]);
    const missingFormats = ALL_FORMATS.filter(fmt => !draft.formats?.[fmt]);
    const progressPercent = Math.round((configuredCount / 4) * 100);

    // Captura as posições atuais do preview ativo para o rascunho
    const handleCaptureActiveFormat = () => {
        const result = saveFormatToDraft({
            type,
            format: activeFormat,
            name: templateName,
            customPositions,
            titlePosition: currentTitlePosition,
            titleScale: currentTitleScale,
            composersScale: currentComposersScale,
            secondaryScaleRatio: currentSecondaryScaleRatio,
            logoAlign: currentLogoAlign,
            videoFields,
            boundingBoxes,
            totalComposers,
        });

        setDraft(result.draft);

        Swal.fire({
            toast: true,
            position: 'top-end',
            icon: 'success',
            title: `Formato ${activeFormat} salvo no rascunho!`,
            timer: 2000,
            showConfirmButton: false,
            background: '#0f172a',
            color: '#f8fafc',
        });
    };

    // Captura em lote todos os formatos já configurados da música atual
    const handleCaptureAllFormats = () => {
        const updated = captureAllFormatsToDraft({
            type,
            name: templateName,
            formatStates,
            totalComposers,
        });

        setDraft(updated);

        const count = Object.keys(updated.formats || {}).length;
        Swal.fire({
            toast: true,
            position: 'top-end',
            icon: 'success',
            title: `${count} de 4 formatos capturados com sucesso!`,
            timer: 2500,
            showConfirmButton: false,
            background: '#0f172a',
            color: '#f8fafc',
        });
    };

    // Importa base do gerador de imagens para o estúdio de vídeos
    const handleImportImageBase = () => {
        const updated = importImageBaseToVideoDraft({
            imageSource: imageSourceForVideo || formatStates,
            totalComposers,
        });

        setDraft(updated);
        if (updated.name) setTemplateName(updated.name);

        Swal.fire({
            toast: true,
            position: 'top-end',
            icon: 'success',
            title: 'Base do Gerador de Imagens importada para os 4 formatos!',
            timer: 3000,
            showConfirmButton: false,
            background: '#0f172a',
            color: '#f8fafc',
        });
    };

    // Remove um formato individual do rascunho
    const handleRemoveFormat = (fmt) => {
        const updated = removeFormatFromDraft(type, fmt);
        setDraft(updated);
    };

    // Limpa completamente o rascunho
    const handleClearDraft = () => {
        Swal.fire({
            title: 'Limpar Rascunho?',
            text: 'Todas as configurações de formatos adicionadas a esta área temporária serão descartadas.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Sim, limpar',
            cancelButtonText: 'Cancelar',
            customClass: {
                confirmButton: 'bg-red-600 text-white font-bold px-4 py-2 rounded-xl',
                cancelButton: 'bg-slate-700 text-slate-300 font-bold px-4 py-2 rounded-xl ml-2',
                popup: 'bg-slate-900 text-slate-100 border border-slate-800 rounded-3xl',
            },
            buttonsStyling: false,
        }).then((res) => {
            if (res.isConfirmed) {
                clearTemplateDraft(type);
                setDraft(getTemplateDraft(type));
            }
        });
    };

    // Converte o rascunho completo em template reutilizável permanente
    const handleConvert = async () => {
        if (!isComplete) {
            Swal.fire({
                title: 'Formato(s) Faltando',
                text: `O template requer todos os 4 formatos adicionados. Faltam: ${missingFormats.join(', ')}.`,
                icon: 'warning',
                customClass: {
                    confirmButton: 'bg-purple-600 text-white font-bold px-6 py-2.5 rounded-xl',
                    popup: 'bg-slate-900 text-slate-100 border border-slate-800 rounded-3xl',
                },
                buttonsStyling: false,
            });
            return;
        }

        const nameToUse = templateName.trim() || (type === 'video' ? 'Meu Template de Vídeo' : 'Meu Template de Imagem');
        setIsConverting(true);

        try {
            const res = await convertDraftToTemplate(type, nameToUse);
            if (res.success && res.template) {
                Swal.fire({
                    title: 'Template Criado!',
                    html: `O template <strong>${res.template.name}</strong> foi adicionado com sucesso à sua área de templates de posicionamento!`,
                    icon: 'success',
                    timer: 2800,
                    showConfirmButton: false,
                    customClass: {
                        popup: 'bg-slate-900 text-slate-100 border border-slate-800 rounded-3xl',
                    },
                });

                if (onTemplateCreated) {
                    onTemplateCreated(res.template);
                }
                onClose();
            } else {
                Swal.fire({
                    title: 'Atenção',
                    text: res.error || 'Erro ao converter rascunho em template.',
                    icon: 'error',
                });
            }
        } catch (err) {
            console.error('Erro na conversão:', err);
            Swal.fire({
                title: 'Erro',
                text: 'Falha inesperada ao converter template.',
                icon: 'error',
            });
        } finally {
            setIsConverting(false);
        }
    };

    const formatInfo = {
        '1:1': { label: '1:1 Feed', icon: 'fa-square', sub: '1080x1080 (Instagram/Face)' },
        '4:5': { label: '4:5 Retrato', icon: 'fa-rectangle-vertical', sub: '1080x1350 (Feed Vertical)' },
        '9:16': { label: '9:16 Story/Reels', icon: 'fa-mobile-screen', sub: '1080x1920 (TikTok/Shorts)' },
        '16:9': { label: '16:9 Paisagem', icon: 'fa-tv', sub: '1920x1080 (YouTube/Vídeo)' },
    };

    return (
        <div className="fixed inset-0 z-[100000] overflow-y-auto bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-5">
            <div className="bg-slate-900 border border-slate-800 rounded-[28px] max-w-2xl w-full p-5 sm:p-7 shadow-2xl space-y-6 animate-in fade-in zoom-in-95 duration-200">
                {/* Cabeçalho */}
                <div className="flex items-start justify-between gap-4 border-b border-slate-800/90 pb-4">
                    <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-2xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
                            <i className="fas fa-layer-group text-lg"></i>
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h3 className="text-base font-black text-white">
                                    Área Temporária • Criador de Template
                                </h3>
                                <span className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${
                                    type === 'video'
                                        ? 'bg-rose-500/10 text-rose-300 border-rose-500/20'
                                        : 'bg-purple-500/10 text-purple-300 border-purple-500/20'
                                }`}>
                                    {type === 'video' ? 'Estúdio de Vídeos' : 'Gerador de Imagens'}
                                </span>
                            </div>
                            <p className="text-xs text-slate-400 mt-0.5">
                                Adicione as configurações de todos os 4 formatos para converter em template reutilizável.
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition-all cursor-pointer"
                    >
                        <i className="fas fa-times"></i>
                    </button>
                </div>

                {/* Banner Informativo da Regra dos 4 Formatos */}
                <div className="p-3.5 rounded-2xl bg-purple-950/20 border border-purple-500/30 text-xs text-purple-200/90 flex items-start gap-3">
                    <i className="fas fa-circle-info text-purple-400 mt-0.5 text-sm flex-shrink-0"></i>
                    <div className="space-y-1">
                        <span className="font-bold text-white block">Regra de Conversão de Template</span>
                        <p className="text-[11px] leading-relaxed text-slate-300">
                            Um salvamento entra como rascunho temporário e <strong>só poderá ser convertido em template permanente</strong> após conter a calibragem de todos os 4 formatos (1:1, 4:5, 9:16 e 16:9).
                        </p>
                    </div>
                </div>

                {/* Campo: Nome do Template */}
                <div className="space-y-1.5">
                    <label className="text-xs font-black uppercase tracking-wider text-slate-300 flex items-center justify-between">
                        <span>Nome do Template:</span>
                        <span className="text-[10px] text-slate-500 font-normal">Ex: Destaque Néthone, Central Moderno</span>
                    </label>
                    <input
                        type="text"
                        value={templateName}
                        onChange={(e) => setTemplateName(e.target.value)}
                        placeholder={type === 'video' ? 'Ex: Destaque Dinâmico Vídeo' : 'Ex: Destaque Central Imagem'}
                        className="dark-input w-full px-3.5 py-2.5 rounded-xl !bg-slate-950 border border-slate-700 !text-white text-xs placeholder:text-slate-500 focus:outline-none focus:border-purple-500 focus:!bg-slate-900 focus:!text-white transition-all font-semibold"
                    />
                </div>

                {/* Barra de Progresso de Formatos Adicionados */}
                <div className="space-y-2 bg-slate-950/50 p-3 rounded-2xl border border-slate-800">
                    <div className="flex items-center justify-between text-xs">
                        <span className="font-black text-white flex items-center gap-1.5">
                            <i className="fas fa-chart-pie text-purple-400"></i>
                            <span>Formatos Adicionados:</span>
                        </span>
                        <span className={`font-black text-xs px-2.5 py-0.5 rounded-full border ${
                            isComplete
                                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                                : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                        }`}>
                            {configuredCount} de 4 Formatos ({progressPercent}%)
                        </span>
                    </div>

                    <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                        <div
                            className={`h-full transition-all duration-300 rounded-full ${
                                isComplete ? 'bg-gradient-to-r from-emerald-500 to-teal-400' : 'bg-gradient-to-r from-purple-600 to-pink-500'
                            }`}
                            style={{ width: `${progressPercent}%` }}
                        />
                    </div>
                </div>

                {/* Grade dos 4 Formatos (Cards com Miniaturas Esquemáticas SVG) */}
                <div className="space-y-2">
                    <label className="text-xs font-black uppercase tracking-wider text-slate-300 block">
                        Formatos do Template ({configuredCount}/4):
                    </label>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {ALL_FORMATS.map(fmt => {
                            const info = formatInfo[fmt];
                            const isConfigured = !!draft.formats?.[fmt];
                            const isActiveFmt = activeFormat === fmt;
                            const snapshot = draft.previewSnapshot?.[fmt];

                            return (
                                <div
                                    key={fmt}
                                    className={`p-3.5 rounded-2xl border transition-all flex flex-col justify-between gap-3 ${
                                        isConfigured
                                            ? 'bg-slate-950/80 border-emerald-500/40 ring-1 ring-emerald-500/20'
                                            : isActiveFmt
                                                ? 'bg-slate-950/80 border-purple-500/50'
                                                : 'bg-slate-950/40 border-slate-800'
                                    }`}
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="flex items-center gap-2">
                                            <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold ${
                                                isConfigured ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-400'
                                            }`}>
                                                <i className={`fas ${info.icon}`}></i>
                                            </div>
                                            <div>
                                                <span className="font-bold text-white text-xs block">{info.label}</span>
                                                <span className="text-[10px] text-slate-400 block">{info.sub}</span>
                                            </div>
                                        </div>

                                        <span className={`text-[10px] font-black px-2 py-0.5 rounded-full flex items-center gap-1 border ${
                                            isConfigured
                                                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                                                : 'bg-slate-800 text-slate-400 border-slate-700'
                                        }`}>
                                            <i className={`fas ${isConfigured ? 'fa-check' : 'fa-clock'} text-[9px]`}></i>
                                            {isConfigured ? 'Salvo' : 'Pendente'}
                                        </span>
                                    </div>

                                    {/* Miniatura SVG do Diagrama Esquemático */}
                                    <div className="w-full bg-slate-900/90 rounded-xl p-2 flex items-center justify-center border border-slate-800/60">
                                        <TemplateCardThumbnail
                                            snapshot={snapshot}
                                            format={fmt}
                                            isActive={isConfigured}
                                            type={type}
                                            className="w-full h-16 sm:h-20"
                                        />
                                    </div>

                                    {/* Ações por Formato */}
                                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-800/60">
                                        {isActiveFmt ? (
                                            <button
                                                type="button"
                                                onClick={handleCaptureActiveFormat}
                                                className="w-full py-1.5 px-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-md"
                                                title="Captura o posicionamento exato exibido agora no preview deste formato"
                                            >
                                                <i className="fas fa-camera text-[10px]"></i>
                                                <span>{isConfigured ? 'Recapturar Posições' : 'Capturar Deste Preview'}</span>
                                            </button>
                                        ) : (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    if (onSwitchFormat) onSwitchFormat(fmt);
                                                }}
                                                className="w-full py-1.5 px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                                                title="Alterna a tela principal para esta resolução para ajustar e capturar"
                                            >
                                                <i className="fas fa-arrow-right-arrow-left text-[10px] text-purple-400"></i>
                                                <span>Mudar p/ {fmt} e Ajustar</span>
                                            </button>
                                        )}

                                        {isConfigured && (
                                            <button
                                                type="button"
                                                onClick={() => handleRemoveFormat(fmt)}
                                                className="w-7 h-7 rounded-lg bg-red-500/10 hover:bg-red-500/25 text-red-400 flex items-center justify-center transition-all cursor-pointer flex-shrink-0"
                                                title="Remover este formato do rascunho"
                                            >
                                                <i className="fas fa-trash text-[10px]"></i>
                                            </button>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Ações Rápidas de Lote */}
                <div className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-slate-950/60 border border-slate-800 flex-wrap">
                    <span className="text-[11px] font-bold text-slate-300 flex items-center gap-1.5">
                        <i className="fas fa-bolt text-amber-400"></i>
                        <span>Ações Inteligentes:</span>
                    </span>

                    <div className="flex items-center gap-2 flex-wrap">
                        <button
                            type="button"
                            onClick={handleCaptureAllFormats}
                            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer border border-slate-700"
                            title="Importa de uma só vez todas as resoluções já ajustadas desta obra"
                        >
                            <i className="fas fa-clone text-[10px] text-indigo-400"></i>
                            <span>Capturar 4 Formatos Desta Obra</span>
                        </button>

                        {type === 'video' && (
                            <button
                                type="button"
                                onClick={handleImportImageBase}
                                className="px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                                title="Aplica as coordenadas do gerador de imagens como base para os 4 formatos de vídeo"
                            >
                                <i className="fas fa-image text-[10px]"></i>
                                <span>Importar Base de Imagens</span>
                            </button>
                        )}
                    </div>
                </div>

                {/* Rodapé: Ação de Conversão Final */}
                <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-800 flex-wrap">
                    <button
                        type="button"
                        onClick={handleClearDraft}
                        disabled={configuredCount === 0}
                        className={`text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer py-2 px-3 rounded-xl ${
                            configuredCount === 0
                                ? 'text-slate-600 cursor-not-allowed'
                                : 'text-slate-400 hover:text-red-400 hover:bg-red-500/10'
                        }`}
                    >
                        <i className="fas fa-trash-can text-[11px]"></i>
                        <span>Limpar Rascunho</span>
                    </button>

                    <div className="flex items-center gap-2.5">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-bold transition-all cursor-pointer"
                        >
                            Fechar
                        </button>

                        <button
                            type="button"
                            onClick={handleConvert}
                            disabled={!isComplete || isConverting}
                            className={`px-5 py-2.5 rounded-xl text-xs font-black flex items-center gap-2 transition-all shadow-lg cursor-pointer ${
                                isComplete && !isConverting
                                    ? 'bg-gradient-to-r from-purple-600 via-pink-600 to-indigo-600 hover:brightness-110 text-white shadow-purple-600/30 scale-100 hover:scale-105'
                                    : 'bg-slate-800/80 text-slate-500 border border-slate-800 cursor-not-allowed opacity-60'
                            }`}
                            title={isComplete ? 'Converter este rascunho completo em template permanente' : `Faltam ${4 - configuredCount} formatos para poder converter`}
                        >
                            <i className={`fas ${isConverting ? 'fa-spinner fa-spin' : 'fa-wand-magic-sparkles'}`}></i>
                            <span>{isConverting ? 'Convertendo...' : 'Converter em Template (4/4)'}</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

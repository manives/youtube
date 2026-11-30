import React, { useState, useEffect } from 'react';
import Swal from 'sweetalert2';
import { TEMPLATES_CONFIG, TEMPLATE_IDS } from './TemplateLayoutEngine.js';
import TemplateCardThumbnail from './TemplateCardThumbnail';
import {
    getCustomTemplates,
    deleteCustomTemplate,
    getTemplateDraft,
} from './CustomTemplateManager';

/**
 * Mini-diagrama SVG vetorial representando visualmente os templates padrão do sistema
 */
const TemplatePreviewIcon = ({ templateId, isActive }) => {
    const strokeColor = isActive ? '#c084fc' : '#94a3b8';
    const fillColor = isActive ? '#a855f7' : '#64748b';
    const highlightColor = isActive ? '#ec4899' : '#cbd5e1';

    const bgRect = (
        <rect
            x="2"
            y="2"
            width="60"
            height="44"
            rx="4"
            fill={isActive ? 'rgba(168, 85, 247, 0.16)' : 'rgba(15, 23, 42, 0.75)'}
            stroke={strokeColor}
            strokeWidth="1.4"
            strokeDasharray={isActive ? 'none' : '2 2'}
            opacity={isActive ? 0.95 : 0.6}
        />
    );

    switch (templateId) {
        case 'cinema':
            return (
                <svg viewBox="0 0 64 48" className="w-full h-12 sm:h-14 transition-transform group-hover:scale-105">
                    {bgRect}
                    <rect x="6" y="6" width="22" height="4" rx="1.5" fill={fillColor} />
                    <rect x="46" y="6" width="12" height="3" rx="1" fill={fillColor} opacity="0.6" />
                    <circle cx="20" cy="34" r="5.5" fill={highlightColor} />
                    <circle cx="34" cy="34" r="4" fill={fillColor} />
                    <circle cx="44" cy="34" r="4" fill={fillColor} />
                    <circle cx="53" cy="34" r="4" fill={fillColor} />
                </svg>
            );

        case 'central':
            return (
                <svg viewBox="0 0 64 48" className="w-full h-12 sm:h-14 transition-transform group-hover:scale-105">
                    {bgRect}
                    <rect x="20" y="6" width="24" height="4" rx="1.5" fill={fillColor} />
                    <circle cx="32" cy="22" r="6" fill={highlightColor} />
                    <circle cx="18" cy="36" r="4" fill={fillColor} />
                    <circle cx="32" cy="36" r="4" fill={fillColor} />
                    <circle cx="46" cy="36" r="4" fill={fillColor} />
                </svg>
            );

        case 'destaque':
            return (
                <svg viewBox="0 0 64 48" className="w-full h-12 sm:h-14 transition-transform group-hover:scale-105">
                    {bgRect}
                    <rect x="6" y="6" width="20" height="4" rx="1.5" fill={fillColor} />
                    <rect x="46" y="6" width="12" height="3" rx="1" fill={fillColor} opacity="0.6" />
                    <circle cx="44" cy="20" r="8" fill={highlightColor} />
                    <circle cx="14" cy="36" r="3.5" fill={fillColor} />
                    <circle cx="24" cy="36" r="3.5" fill={fillColor} />
                    <circle cx="34" cy="36" r="3.5" fill={fillColor} />
                    <circle cx="44" cy="36" r="3.5" fill={fillColor} />
                    <circle cx="53" cy="36" r="3.5" fill={fillColor} />
                </svg>
            );

        case 'grade':
            return (
                <svg viewBox="0 0 64 48" className="w-full h-12 sm:h-14 transition-transform group-hover:scale-105">
                    {bgRect}
                    <rect x="6" y="6" width="18" height="4" rx="1.5" fill={fillColor} />
                    <rect x="46" y="6" width="12" height="3" rx="1" fill={fillColor} opacity="0.6" />
                    <circle cx="18" cy="22" r="4.5" fill={highlightColor} />
                    <circle cx="32" cy="22" r="4.5" fill={fillColor} />
                    <circle cx="46" cy="22" r="4.5" fill={fillColor} />
                    <circle cx="18" cy="35" r="4.5" fill={fillColor} />
                    <circle cx="32" cy="35" r="4.5" fill={fillColor} />
                    <circle cx="46" cy="35" r="4.5" fill={fillColor} />
                </svg>
            );

        case 'classico':
        default:
            return (
                <svg viewBox="0 0 64 48" className="w-full h-12 sm:h-14 transition-transform group-hover:scale-105">
                    {bgRect}
                    <rect x="6" y="6" width="22" height="4" rx="1.5" fill={fillColor} />
                    <rect x="46" y="6" width="12" height="3" rx="1" fill={fillColor} opacity="0.6" />
                    <circle cx="44" cy="20" r="7" fill={highlightColor} />
                    <circle cx="16" cy="36" r="4" fill={fillColor} />
                    <circle cx="28" cy="36" r="4" fill={fillColor} />
                    <circle cx="40" cy="36" r="4" fill={fillColor} />
                    <circle cx="51" cy="36" r="4" fill={fillColor} />
                </svg>
            );
    }
};

/**
 * Componente unificado de seleção de templates de posicionamento
 */
const TemplateSelector = ({
    activeTemplateId = 'classico',
    onSelectTemplate,
    hasCustomOverrides = false,
    onResetPositions,
    isCustomizing = false,
    onToggleCustomizing,
    validation = null,
    totalComposers = 1,
    type = 'image', // 'image' | 'video'
    format = '1:1',
    onOpenDraftModal,
    isOpen,
    onToggle,
}) => {
    const isAccordion = isOpen !== undefined;
    const isExpanded = isAccordion ? isOpen : true;
    const isVideo = type === 'video';

    const [customTemplates, setCustomTemplates] = useState(() => getCustomTemplates(type));
    const [imageTemplates, setImageTemplates] = useState(() => (type === 'video' ? getCustomTemplates('image') : []));
    const [draft, setDraft] = useState(() => getTemplateDraft(type));
    const [showImageBaseAccordion, setShowImageBaseAccordion] = useState(false);

    // Monitora atualizações locais e eventos de armazenamento
    useEffect(() => {
        const handleTemplatesUpdated = () => {
            setCustomTemplates(getCustomTemplates(type));
            if (type === 'video') {
                setImageTemplates(getCustomTemplates('image'));
            }
        };

        const handleDraftUpdated = (e) => {
            if (e.detail?.type === type) {
                setDraft(e.detail.draft);
            }
        };

        window.addEventListener('topmidia_custom_templates_updated', handleTemplatesUpdated);
        window.addEventListener('topmidia_template_draft_updated', handleDraftUpdated);

        // Carga inicial
        setCustomTemplates(getCustomTemplates(type));
        if (type === 'video') {
            setImageTemplates(getCustomTemplates('image'));
        }
        setDraft(getTemplateDraft(type));

        return () => {
            window.removeEventListener('topmidia_custom_templates_updated', handleTemplatesUpdated);
            window.removeEventListener('topmidia_template_draft_updated', handleDraftUpdated);
        };
    }, [type]);

    const draftConfiguredCount = Object.keys(draft?.formats || {}).length;

    // Confirmação para exclusão de template customizado
    const handleDeleteCustomTemplate = (e, template) => {
        e.stopPropagation();

        Swal.fire({
            title: `Excluir "${template.name}"?`,
            text: 'Este template customizado será removido permanentemente da lista.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Sim, excluir',
            cancelButtonText: 'Cancelar',
            customClass: {
                confirmButton: 'bg-red-600 text-white font-bold px-4 py-2 rounded-xl',
                cancelButton: 'bg-slate-700 text-slate-300 font-bold px-4 py-2 rounded-xl ml-2',
                popup: 'bg-slate-900 text-slate-100 border border-slate-800 rounded-3xl',
            },
            buttonsStyling: false,
        }).then(async (res) => {
            if (res.isConfirmed) {
                await deleteCustomTemplate(template.id, template.type);
                if (activeTemplateId === template.id) {
                    onSelectTemplate('classico');
                }
            }
        });
    };

    const activeTemplateName = TEMPLATES_CONFIG[activeTemplateId]?.name
        || customTemplates.find(t => t.id === activeTemplateId)?.name
        || (type === 'video' && imageTemplates.find(t => t.id === activeTemplateId)?.name)
        || 'Personalizado';

    const containerClasses = isAccordion
        ? `rounded-2xl border transition-all duration-200 overflow-hidden shadow-sm ${
            isExpanded
                ? (isVideo ? 'bg-slate-900/85 border-purple-500/50 ring-1 ring-purple-500/20' : 'bg-slate-900/85 border-indigo-500/50 ring-1 ring-indigo-500/20')
                : 'bg-slate-950/40 border-slate-800/80 hover:border-slate-700 hover:bg-slate-900/40'
        }`
        : 'bg-slate-900/60 border border-slate-800/90 rounded-2xl p-4 text-xs space-y-3.5 shadow-sm';

    return (
        <div className={containerClasses}>
            {/* Cabeçalho da Seção */}
            <div
                onClick={() => isAccordion && onToggle && onToggle('template')}
                className={`flex items-center justify-between flex-wrap gap-2.5 ${
                    isAccordion
                        ? `p-3 sm:p-3.5 cursor-pointer select-none group transition-colors ${isExpanded ? 'border-b border-slate-800/60' : ''}`
                        : ''
                }`}
                role={isAccordion ? 'button' : undefined}
                aria-expanded={isAccordion ? isExpanded : undefined}
            >
                <div className="flex items-center gap-2.5 min-w-0">
                    <div
                        className={`w-6 h-6 rounded-lg bg-slate-800/80 border border-slate-700/50 flex items-center justify-center shrink-0 ${
                            isVideo ? 'text-purple-400' : 'text-indigo-400'
                        } group-hover:scale-105 transition-transform`}
                    >
                        <i className="fas fa-layer-group text-xs"></i>
                    </div>
                    <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-black text-slate-200 uppercase tracking-wider text-xs block">
                                Template de Posicionamento
                            </span>
                            <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-full border shrink-0 ${
                                isVideo
                                    ? 'bg-rose-500/10 text-rose-300 border-rose-500/20'
                                    : 'bg-indigo-500/10 text-indigo-300 border-indigo-500/20'
                            }`}>
                                {isVideo ? 'Vídeo' : 'Imagem'}
                            </span>
                            {isAccordion && (
                                <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${
                                    isVideo
                                        ? 'bg-purple-500/10 text-purple-300 border-purple-500/20'
                                        : 'bg-indigo-500/10 text-indigo-300 border-indigo-500/20'
                                }`}>
                                    {activeTemplateName}
                                </span>
                            )}
                        </div>
                        {!isAccordion && (
                            <span className="text-[10px] text-slate-400 block mt-0.5">
                                Composição automática inteligente e templates personalizados
                            </span>
                        )}
                    </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                    {/* Validador de Colisão */}
                    {validation && (
                        <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 border ${
                                validation.valid
                                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                                    : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                            }`}
                            title={validation.warnings?.join(' | ') || 'Layout sem colisões'}
                        >
                            <i className={`fas ${validation.valid ? 'fa-circle-check' : 'fa-triangle-exclamation'} text-[9px]`}></i>
                            {validation.valid ? 'Sem Colisões' : `${validation.collisions?.length || 1} Ajuste(s)`}
                        </span>
                    )}

                    {/* Botão de Criação de Template / Área Temporária */}
                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation();
                            onOpenDraftModal();
                        }}
                        className={`px-2.5 py-1 rounded-xl text-[10px] font-bold flex items-center gap-1.5 transition-all cursor-pointer border ${
                            draftConfiguredCount > 0
                                ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 shadow-sm animate-pulse'
                                : 'bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 border-purple-500/30'
                        }`}
                        title="Abrir área temporária para criar um template a partir das posições do preview"
                    >
                        <i className={`fas ${draftConfiguredCount > 0 ? 'fa-pen-to-square' : 'fa-plus'} text-[9px]`}></i>
                        <span className="whitespace-nowrap">
                            {draftConfiguredCount > 0 ? `Rascunho (${draftConfiguredCount}/4)` : 'Criar Template'}
                        </span>
                    </button>

                    {isAccordion && (
                        <div
                            className={`w-6 h-6 rounded-full bg-slate-800/60 flex items-center justify-center text-slate-400 transition-all duration-200 ${
                                isExpanded
                                    ? `rotate-180 ${isVideo ? 'text-purple-400 bg-purple-500/15' : 'text-indigo-400 bg-indigo-500/15'}`
                                    : 'group-hover:text-slate-200'
                            }`}
                        >
                            <i className="fas fa-chevron-down text-[10px]"></i>
                        </div>
                    )}
                </div>
            </div>

            {isExpanded && (
                <div className={`${isAccordion ? 'p-3.5 pt-1 space-y-3.5 text-xs animate-in fade-in duration-150' : 'space-y-3.5 text-xs'}`}>
                    {isAccordion && (
                        <p className="text-[10px] text-slate-400">
                            Composição automática inteligente e templates personalizados
                        </p>
                    )}

            {/* 1. Templates Padrão do Sistema */}
            <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">
                    Templates do Sistema:
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {TEMPLATE_IDS.map((id) => {
                        const tmpl = TEMPLATES_CONFIG[id];
                        const isActive = (activeTemplateId === id);

                        return (
                            <button
                                key={id}
                                type="button"
                                onClick={() => onSelectTemplate(id)}
                                className={`group relative flex flex-col items-center justify-between p-2 rounded-xl border transition-all cursor-pointer text-left ${
                                    isActive
                                        ? 'bg-purple-950/40 border-purple-500/70 ring-2 ring-purple-500/30 text-white shadow-md'
                                        : 'bg-slate-800/50 border-slate-700/60 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                                }`}
                            >
                                {/* Prévia Visual do Diagrama */}
                                <div className="w-full flex items-center justify-center py-1">
                                    <TemplatePreviewIcon templateId={id} isActive={isActive} />
                                </div>

                                {/* Nome e Indicador */}
                                <div className="w-full flex items-center justify-between mt-1 pt-1 border-t border-slate-700/40">
                                    <span className={`text-[11px] font-bold truncate ${isActive ? 'text-purple-300' : 'text-slate-300'}`}>
                                        {tmpl.name}
                                    </span>
                                    {isActive && (
                                        <span className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-pulse"></span>
                                    )}
                                </div>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* 2. Templates Personalizados (Criados a partir de Rascunhos) */}
            {customTemplates.length > 0 && (
                <div className="pt-2 border-t border-slate-800/70">
                    <span className="text-[10px] font-bold text-purple-300 uppercase tracking-wider flex items-center gap-1.5 mb-1.5">
                        <i className="fas fa-wand-magic-sparkles text-[9px]"></i>
                        <span>Meus Templates Reutilizáveis ({customTemplates.length}):</span>
                    </span>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {customTemplates.map((customTmpl) => {
                            const isActive = (activeTemplateId === customTmpl.id);

                            return (
                                <div
                                    key={customTmpl.id}
                                    onClick={() => onSelectTemplate(customTmpl.id)}
                                    className={`group relative flex flex-col items-center justify-between p-2 rounded-xl border transition-all cursor-pointer text-left ${
                                        isActive
                                            ? 'bg-purple-950/50 border-purple-500 ring-2 ring-purple-500/30 text-white shadow-lg'
                                            : 'bg-slate-800/60 border-purple-900/30 text-slate-300 hover:bg-slate-800 hover:border-purple-500/50'
                                    }`}
                                >
                                    {/* Botão de Excluir Template */}
                                    <button
                                        type="button"
                                        onClick={(e) => handleDeleteCustomTemplate(e, customTmpl)}
                                        className="absolute top-1 right-1 w-5 h-5 rounded-md bg-slate-900/80 hover:bg-red-600 text-slate-400 hover:text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all cursor-pointer z-10"
                                        title="Excluir este template"
                                    >
                                        <i className="fas fa-trash text-[8px]"></i>
                                    </button>

                                    {/* Diagrama Esquemático Fiel em SVG Proporcional ao Formato */}
                                    <div className="w-full flex items-center justify-center py-1.5 px-1 bg-slate-900/50 rounded-xl border border-slate-800/40">
                                        <TemplateCardThumbnail
                                            template={customTmpl}
                                            format={format}
                                            isActive={isActive}
                                            type={type}
                                            className="w-full h-16 sm:h-20 transition-transform group-hover:scale-105"
                                        />
                                    </div>

                                    {/* Nome e Indicador */}
                                    <div className="w-full flex items-center justify-between mt-1 pt-1 border-t border-slate-700/40">
                                        <span className={`text-[10px] font-bold truncate max-w-[85%] ${isActive ? 'text-purple-300' : 'text-slate-200'}`} title={customTmpl.name}>
                                            {customTmpl.name}
                                        </span>
                                        {isActive ? (
                                            <span className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-pulse"></span>
                                        ) : (
                                            <span className="text-[8px] text-purple-400 font-extrabold uppercase">Custom</span>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* 3. Base do Gerador de Imagens (Disponível no Estúdio de Vídeos) */}
            {type === 'video' && imageTemplates.length > 0 && (
                <div className="pt-2 border-t border-slate-800/70">
                    <button
                        type="button"
                        onClick={() => setShowImageBaseAccordion(prev => !prev)}
                        className="w-full flex items-center justify-between text-[10px] font-bold text-slate-400 hover:text-slate-200 uppercase tracking-wider cursor-pointer py-1"
                    >
                        <span className="flex items-center gap-1.5">
                            <i className="fas fa-image text-rose-400 text-[9px]"></i>
                            <span>Usar Templates de Imagem como Base ({imageTemplates.length})</span>
                        </span>
                        <i className={`fas fa-chevron-${showImageBaseAccordion ? 'up' : 'down'} text-[9px]`}></i>
                    </button>

                    {showImageBaseAccordion && (
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
                            {imageTemplates.map((imgTmpl) => {
                                const isActive = (activeTemplateId === imgTmpl.id);

                                return (
                                    <div
                                        key={imgTmpl.id}
                                        onClick={() => onSelectTemplate(imgTmpl.id)}
                                        className={`group relative flex flex-col items-center justify-between p-2 rounded-xl border transition-all cursor-pointer text-left ${
                                            isActive
                                                ? 'bg-rose-950/40 border-rose-500 ring-2 ring-rose-500/30 text-white shadow-md'
                                                : 'bg-slate-800/40 border-slate-800 text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                                        }`}
                                    >
                                        <div className="w-full flex items-center justify-center py-1.5 px-1 bg-slate-900/50 rounded-xl border border-slate-800/40">
                                            <TemplateCardThumbnail
                                                template={imgTmpl}
                                                format={format}
                                                isActive={isActive}
                                                type="image"
                                                className="w-full h-16 sm:h-20 transition-transform group-hover:scale-105"
                                            />
                                        </div>

                                        <div className="w-full flex items-center justify-between mt-1 pt-1 border-t border-slate-700/40">
                                            <span className="text-[10px] font-bold truncate max-w-[85%]" title={imgTmpl.name}>
                                                {imgTmpl.name}
                                            </span>
                                            <span className="text-[8px] text-rose-400 font-extrabold uppercase">Base</span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}

            {/* Rodapé: Personalizar Posicionamento, Criar Template & Restaurar */}
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800/80 flex-wrap">
                <div className="flex items-center gap-2 flex-wrap">
                    <button
                        type="button"
                        onClick={onToggleCustomizing}
                        className={`px-3 py-1.5 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all border cursor-pointer whitespace-nowrap shrink-0 ${
                            isCustomizing
                                ? 'bg-purple-600 text-white border-purple-500 shadow-sm'
                                : 'bg-slate-800 hover:bg-slate-700/80 text-slate-300 border-slate-700'
                        }`}
                    >
                        <i className={`fas ${isCustomizing ? 'fa-arrows-up-down-left-right' : 'fa-sliders'} text-[10px] text-purple-300 shrink-0`}></i>
                        <span className="whitespace-nowrap">{isCustomizing ? 'Modo Livre Ativo (Arraste)' : 'Personalizar Posicionamento'}</span>
                    </button>

                    {/* Botão de Salvar Posições em Rascunho */}
                    <button
                        type="button"
                        onClick={onOpenDraftModal}
                        className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all border bg-slate-800 hover:bg-purple-950/40 text-purple-300 hover:border-purple-500/50 border-slate-700 cursor-pointer whitespace-nowrap shrink-0"
                        title="Salva as posições atuais do preview na área temporária de criação de template"
                    >
                        <i className="fas fa-floppy-disk text-[10px] shrink-0"></i>
                        <span className="whitespace-nowrap">Salvar Layout em Rascunho</span>
                    </button>
                </div>

                {hasCustomOverrides && (
                    <button
                        type="button"
                        onClick={onResetPositions}
                        className="text-[10px] text-indigo-400 hover:text-indigo-300 font-bold flex items-center gap-1 transition-colors cursor-pointer py-1 px-2 rounded-lg bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/20 whitespace-nowrap shrink-0"
                        title="Reverter ajustes manuais e reaplicar a diagramação automática do template"
                    >
                        <i className="fas fa-rotate-left text-[9px] shrink-0"></i>
                        <span className="whitespace-nowrap">Restaurar Diagramação</span>
                    </button>
                )}
            </div>
            </div>
            )}
        </div>
    );
};

export default TemplateSelector;

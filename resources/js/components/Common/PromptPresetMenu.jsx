import React, { useState, useRef, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { PROMPT_PRESETS_CATEGORIES, ALL_PRESETS_FLAT } from '@/constants/promptPresets';

export default function PromptPresetMenu({ onSelectPreset, buttonClassName }) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const searchInputRef = useRef(null);

  // Fecha ao pressionar Escape
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    // Foca no campo de busca ao abrir o modal
    const timeout = setTimeout(() => {
      searchInputRef.current?.focus();
    }, 100);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      clearTimeout(timeout);
    };
  }, [isOpen]);

  // Função para normalizar strings (remover acentos e minúsculas)
  const normalizeText = (str) => {
    return (str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  };

  // Filtragem com busca integrada e categoria
  const filteredPresets = useMemo(() => {
    const query = normalizeText(searchQuery.trim());

    return ALL_PRESETS_FLAT.filter((preset) => {
      // Filtro de categoria
      if (selectedCategory !== 'all' && preset.categoryId !== selectedCategory) {
        return false;
      }

      // Se não há busca por texto
      if (!query) return true;

      // Busca por nome, categoria ou conteúdo do prompt
      const nameNorm = normalizeText(preset.name);
      const catNorm = normalizeText(preset.categoryName);
      const promptNorm = normalizeText(preset.prompt);

      return nameNorm.includes(query) || catNorm.includes(query) || promptNorm.includes(query);
    });
  }, [searchQuery, selectedCategory]);

  const handleSelect = (preset) => {
    if (onSelectPreset) {
      onSelectPreset(preset.prompt);
    }
    setIsOpen(false);
  };

  return (
    <>
      {/* Botão de ativação que abre o Modal de Presets */}
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className={
          buttonClassName ||
          "px-2.5 py-0.5 rounded-lg bg-gradient-to-r from-purple-50 to-indigo-50 hover:from-purple-100 hover:to-indigo-100 text-[10px] font-bold text-purple-700 hover:text-purple-900 transition-all border border-purple-200/90 shadow-2xs flex items-center gap-1.5"
        }
        title="Abrir catálogo de presets de estilos profissionais"
      >
        <i className="fas fa-layer-group text-[9px] text-purple-600"></i>
        <span>Presets de Estilo ({ALL_PRESETS_FLAT.length})</span>
      </button>

      {/* Modal Centralizado de Presets com Backdrop (Renderizado via Portal diretamente no body) */}
      {isOpen && typeof document !== 'undefined' && createPortal(
        <div 
          className="fixed inset-0 z-[100001] flex items-center justify-center p-3 sm:p-6 bg-slate-950/75 backdrop-blur-sm animate-in fade-in duration-200"
          style={{ zIndex: 100001 }}
          onClick={() => setIsOpen(false)}
        >
          <div
            className="relative w-full max-w-3xl bg-white rounded-[28px] sm:rounded-[36px] shadow-2xl border border-slate-100 flex flex-col max-h-[90vh] overflow-hidden animate-in zoom-in-95 duration-200 text-left"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header do Modal */}
            <div className="p-5 sm:p-6 pb-4 bg-gradient-to-r from-purple-50/80 via-indigo-50/40 to-white border-b border-slate-100 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-purple-600 text-white flex items-center justify-center text-sm shadow-md shadow-purple-200 shrink-0">
                  <i className="fas fa-magic"></i>
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-black text-slate-800 leading-tight">
                    Presets de Iluminação & Estilo
                  </h3>
                  <p className="text-xs text-slate-500 font-medium mt-0.5">
                    {ALL_PRESETS_FLAT.length} opções profissionais de estúdio para direcionar a IA
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="w-9 h-9 rounded-full bg-white hover:bg-slate-100 text-slate-400 hover:text-slate-600 flex items-center justify-center text-sm transition-colors shadow-2xs border border-slate-200/80 shrink-0 cursor-pointer"
                title="Fechar (Esc)"
              >
                <i className="fas fa-times"></i>
              </button>
            </div>

            {/* Campo de Busca Integrada e Filtros de Categoria */}
            <div className="p-4 sm:p-5 pb-3 border-b border-slate-100 bg-white shrink-0 space-y-3">
              {/* Barra de Busca */}
              <div className="relative">
                <i className="fas fa-search absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-sm pointer-events-none"></i>
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar estilo, iluminação, lente, ambiente (ex: show, neon, vintage, close-up)..."
                  className="w-full pl-11 pr-10 py-3 bg-slate-50 hover:bg-slate-100/70 focus:bg-white border border-slate-200 rounded-2xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-purple-500 focus:ring-4 focus:ring-purple-100/60 transition-all font-medium"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-slate-200 hover:bg-slate-300 text-slate-600 flex items-center justify-center text-[10px] transition-colors cursor-pointer"
                    title="Limpar busca"
                  >
                    <i className="fas fa-times"></i>
                  </button>
                )}
              </div>

              {/* Categorias (Pills horizontais) */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar text-xs">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition-all text-xs cursor-pointer ${
                    selectedCategory === 'all'
                      ? 'bg-purple-600 text-white shadow-xs'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                  }`}
                >
                  Todas ({ALL_PRESETS_FLAT.length})
                </button>
                {PROMPT_PRESETS_CATEGORIES.map((cat) => {
                  const isSelected = selectedCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition-all flex items-center gap-1.5 text-xs cursor-pointer ${
                        isSelected
                          ? 'bg-purple-600 text-white shadow-xs'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                      }`}
                    >
                      <i className={`${cat.icon} text-[10px]`}></i>
                      <span>{cat.shortName}</span>
                      <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                        isSelected ? 'bg-purple-700/60 text-white' : 'bg-slate-200/70 text-slate-500'
                      }`}>
                        {cat.presets.length}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Grid de Presets em 2 colunas */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 custom-scrollbar bg-slate-50/60">
              {filteredPresets.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {filteredPresets.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleSelect(preset)}
                      className="w-full text-left p-4 rounded-2xl bg-white hover:bg-purple-50/80 border border-slate-200/90 hover:border-purple-300 transition-all duration-150 group shadow-2xs hover:shadow-md flex flex-col justify-between cursor-pointer"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2 mb-1.5">
                          <h4 className="text-xs sm:text-sm font-black text-slate-800 group-hover:text-purple-700 transition-colors leading-snug">
                            {preset.name}
                          </h4>
                          <span
                            className={`text-[9px] font-bold px-2 py-0.5 rounded-md shrink-0 border ${
                              preset.categoryColor || 'text-purple-600'
                            } ${preset.categoryBgColor || 'bg-purple-50'} border-slate-200/60`}
                          >
                            <i className={`${preset.categoryIcon} mr-1 text-[8px]`}></i>
                            {preset.categoryShortName}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 line-clamp-3 leading-relaxed group-hover:text-slate-700 transition-colors">
                          {preset.prompt}
                        </p>
                      </div>

                      <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400">
                        <span>Clique para aplicar</span>
                        <span className="font-bold text-purple-600 group-hover:translate-x-0.5 transition-transform flex items-center gap-1">
                          Usar este estilo <i className="fas fa-arrow-right text-[9px]"></i>
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="py-12 text-center text-slate-400">
                  <div className="w-16 h-16 bg-slate-100 rounded-3xl flex items-center justify-center mx-auto mb-3 text-slate-300 text-2xl">
                    <i className="fas fa-search"></i>
                  </div>
                  <p className="text-sm font-bold text-slate-700">Nenhum preset encontrado</p>
                  <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto">
                    Não encontramos resultados para "{searchQuery}". Tente outro termo ou limpe os filtros.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedCategory('all');
                    }}
                    className="mt-4 px-4 py-2 rounded-xl bg-purple-600 text-white text-xs font-bold hover:bg-purple-700 transition-colors shadow-xs cursor-pointer"
                  >
                    Limpar Filtros
                  </button>
                </div>
              )}
            </div>

            {/* Rodapé do Modal */}
            <div className="px-5 py-3.5 bg-white border-t border-slate-100 flex items-center justify-between text-xs text-slate-400 shrink-0">
              <span className="flex items-center gap-1.5 text-slate-500 font-medium">
                <i className="fas fa-sparkles text-purple-500"></i>
                O preset preencherá o campo de instruções para a IA
              </span>
              <div className="flex items-center gap-3">
                <span className="font-bold text-purple-600">
                  {filteredPresets.length} {filteredPresets.length === 1 ? 'estilo disponível' : 'estilos disponíveis'}
                </span>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold transition-colors cursor-pointer"
                >
                  Fechar
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}

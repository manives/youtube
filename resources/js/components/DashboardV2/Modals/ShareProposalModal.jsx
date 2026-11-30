import React, { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import Swal from 'sweetalert2';
import ModalHeader from '@/components/ModalHeader';

/**
 * Função de cálculo de divisão igualitária com truncamento e distribuição sucessiva de 0.01
 */
export const calculateEqualShares = (composersList) => {
    const count = (composersList || []).length;
    if (count === 0) return composersList;
    if (count === 1) {
        return [{ ...composersList[0], share: 100.00 }];
    }
    const baseShare = Math.floor((100 / count) * 100) / 100;
    const totalInitialCents = Math.round(baseShare * 100) * count;
    const residualCents = 10000 - totalInitialCents;
    return composersList.map((c, i) => {
        const shareVal = (i < residualCents)
            ? Number(((baseShare * 100 + 1) / 100).toFixed(2))
            : Number(baseShare.toFixed(2));
        return { ...c, share: shareVal };
    });
};

/**
 * Componente Stepper de Percentual Idêntico e Compacto
 */
const ShareStepper = ({ value, onChange, disabled, id }) => {
    const [isFocused, setIsFocused] = useState(false);
    const [tempValue, setTempValue] = useState(parseFloat(value || 0).toFixed(2));
    const timerRef = useRef(null);
    const intervalRef = useRef(null);

    useEffect(() => {
        if (!isFocused) {
            setTempValue(parseFloat(value || 0).toFixed(2));
        }
    }, [value, isFocused]);

    useEffect(() => {
        return () => stopRepeating();
    }, []);

    const handleIncrement = useCallback(() => {
        const newVal = Math.min(100, parseFloat(value || 0) + 1);
        const formatted = newVal.toFixed(2);
        setTempValue(formatted);
        onChange(formatted);
    }, [onChange, value]);

    const handleDecrement = useCallback(() => {
        const newVal = Math.max(0, parseFloat(value || 0) - 1);
        const formatted = newVal.toFixed(2);
        setTempValue(formatted);
        onChange(formatted);
    }, [onChange, value]);

    const handleIncrementRef = useRef(handleIncrement);
    const handleDecrementRef = useRef(handleDecrement);

    useEffect(() => {
        handleIncrementRef.current = handleIncrement;
    }, [handleIncrement]);

    useEffect(() => {
        handleDecrementRef.current = handleDecrement;
    }, [handleDecrement]);

    const startRepeating = (actionRef) => {
        if (disabled) return;
        actionRef.current();
        timerRef.current = setTimeout(() => {
            intervalRef.current = setInterval(() => {
                actionRef.current();
            }, 80);
        }, 500);
    };

    const stopRepeating = () => {
        if (timerRef.current) clearTimeout(timerRef.current);
        if (intervalRef.current) clearInterval(intervalRef.current);
    };

    const handleInputChange = (e) => {
        let val = e.target.value.replace(/[^0-9]/g, '');
        if (val.length > 4) val = val.slice(-4);
        
        while(val.length < 3) val = '0' + val;

        const integerPart = val.slice(0, val.length - 2);
        const decimalPart = val.slice(val.length - 2);
        const formatted = `${integerPart}.${decimalPart}`;
        
        const numeric = parseFloat(formatted);
        if (!isNaN(numeric) && numeric <= 100) {
            setTempValue(formatted);
        }
    };

    const handleKeyDown = (e) => {
        if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
            e.preventDefault();
            handleIncrement();
        } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
            e.preventDefault();
            handleDecrement();
        } else if (e.key === 'Enter') {
            e.preventDefault();
            e.target.blur();
        }
    };

    const handleBlur = () => {
        setIsFocused(false);
        onChange(parseFloat(tempValue).toFixed(2));
    };

    if (disabled) {
        return (
            <div className="bg-slate-50 border border-slate-200 rounded-2xl px-4 py-2.5 w-28 sm:w-32 flex items-center justify-center opacity-60 shrink-0">
                <span className="text-slate-400 font-black text-sm">{parseFloat(value || 0).toFixed(2)}%</span>
            </div>
        );
    }

    if (!isFocused) {
        return (
            <div 
                id={id}
                onClick={() => setIsFocused(true)}
                className="cursor-pointer bg-white border border-indigo-200 rounded-2xl px-4 py-2.5 w-28 sm:w-32 flex items-center justify-between group hover:border-indigo-500 hover:shadow-md hover:shadow-indigo-50 transition-all duration-200 active:scale-95 shrink-0"
            >
                <span className="text-indigo-600 font-black text-sm sm:text-base">{parseFloat(value || 0).toFixed(2)}%</span>
                <i className="fas fa-pencil-alt text-indigo-300 group-hover:text-indigo-500 text-[10px] transition-colors"></i>
            </div>
        );
    }

    return (
        <div className="flex items-center gap-1 bg-white border border-indigo-300 rounded-2xl p-1 shadow-sm focus-within:ring-2 focus-within:ring-indigo-100 transition-all w-36 sm:w-40 shrink-0">
            <button 
                type="button" 
                className="w-7 h-7 sm:w-8 sm:h-8 bg-rose-50 text-rose-500 rounded-xl flex items-center justify-center hover:bg-rose-100 active:scale-90 transition-all cursor-pointer shrink-0"
                onMouseDown={(e) => { e.preventDefault(); startRepeating(handleDecrementRef); }}
                onMouseUp={stopRepeating}
                onMouseLeave={stopRepeating}
                onTouchStart={(e) => { e.preventDefault(); startRepeating(handleDecrementRef); }}
                onTouchEnd={stopRepeating}
            >
                <i className="fas fa-minus text-[10px]"></i>
            </button>
            <div className="relative flex-1 min-w-0">
                <input 
                    type="text"
                    autoFocus
                    className="w-full bg-transparent border-none p-0 text-center font-black text-slate-800 text-sm sm:text-base focus:outline-none focus:ring-0"
                    value={isFocused ? tempValue : parseFloat(value || 0).toFixed(2)}
                    onChange={handleInputChange}
                    onKeyDown={handleKeyDown}
                    onFocus={() => setIsFocused(true)}
                    onBlur={handleBlur}
                />
            </div>
            <button 
                type="button" 
                className="w-7 h-7 sm:w-8 sm:h-8 bg-emerald-50 text-emerald-500 rounded-xl flex items-center justify-center hover:bg-emerald-100 active:scale-90 transition-all cursor-pointer shrink-0"
                onMouseDown={(e) => { e.preventDefault(); startRepeating(handleIncrementRef); }}
                onMouseUp={stopRepeating}
                onMouseLeave={stopRepeating}
                onTouchStart={(e) => { e.preventDefault(); startRepeating(handleIncrementRef); }}
                onTouchEnd={stopRepeating}
            >
                <i className="fas fa-plus text-[10px]"></i>
            </button>
        </div>
    );
};

export default function ShareProposalModal({
    isOpen,
    onClose,
    musicId,
    musicTitle,
    currentComposers = [],
    currentUser = null,
    onProposalCreated = null
}) {
    const [composers, setComposers] = useState([]);
    const [equalShares, setEqualShares] = useState(true);
    const [composerSearch, setComposerSearch] = useState('');
    const [composerResults, setComposerResults] = useState([]);
    const [selectedIndex, setSelectedIndex] = useState(-1);
    const [isSearching, setIsSearching] = useState(false);
    const [showDropdown, setShowDropdown] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const searchDropdownRef = useRef(null);
    const itemRefs = useRef([]);
    const searchInputRef = useRef(null);

    useEffect(() => {
        if (isOpen) {
            let initialList = [];
            if (Array.isArray(currentComposers) && currentComposers.length > 0) {
                initialList = JSON.parse(JSON.stringify(currentComposers));
            } else if (currentUser) {
                initialList = [{
                    id: currentUser.id,
                    name: currentUser.nome_artistico || currentUser.name,
                    share: 100.00,
                    photo: currentUser.photo_url || null,
                }];
            }
            setComposers(initialList);
            setEqualShares(true);
            setComposerSearch('');
            setComposerResults([]);
            setSelectedIndex(-1);
            setShowDropdown(false);
        }
    }, [isOpen, currentComposers, currentUser]);

    // Recalcular quando equalShares mudar
    useEffect(() => {
        if (equalShares && composers.length > 0) {
            const updated = calculateEqualShares(composers);
            const isDiff = updated.some((c, i) => Math.abs((c.share || 0) - (composers[i]?.share || 0)) > 0.001);
            if (isDiff) {
                setComposers(updated);
            }
        }
    }, [equalShares, composers.length]);

    // Resetar índice selecionado ao mudar resultados
    useEffect(() => {
        setSelectedIndex(-1);
    }, [composerResults]);

    // Auto-scroll para item ativo pelo teclado
    useEffect(() => {
        if (selectedIndex >= 0 && itemRefs.current[selectedIndex]) {
            itemRefs.current[selectedIndex]?.scrollIntoView({
                block: 'nearest',
                behavior: 'smooth'
            });
        }
    }, [selectedIndex]);

    // Busca de compositores
    useEffect(() => {
        const query = (composerSearch || '').trim();
        if (query.length < 2) {
            setComposerResults([]);
            setIsSearching(false);
            return;
        }

        setIsSearching(true);

        const timer = setTimeout(() => {
            axios.get('/api/users/search', { params: { q: query } })
                .then(res => {
                    const data = res.data?.users || res.data?.composers || res.data || [];
                    setComposerResults(Array.isArray(data) ? data : []);
                    setShowDropdown(true);
                })
                .catch(err => {
                    console.error('Erro na busca de compositores:', err);
                    setComposerResults([]);
                })
                .finally(() => setIsSearching(false));
        }, 300);

        return () => clearTimeout(timer);
    }, [composerSearch]);

    // Fechar dropdown ao clicar fora
    useEffect(() => {
        const handleClickOutside = (e) => {
            if (searchDropdownRef.current && !searchDropdownRef.current.contains(e.target)) {
                setShowDropdown(false);
                setSelectedIndex(-1);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleAddComposer = (userObj) => {
        const existingIndex = composers.findIndex(c => c.id && c.id === userObj.id);
        if (existingIndex !== -1) {
            const existing = composers[existingIndex];
            const newName = userObj.nome_artistico || userObj.name;
            const newPhoto = userObj.photo_url || userObj.photo || existing.photo;
            if (existing.name !== newName || existing.photo !== newPhoto) {
                const updated = [...composers];
                updated[existingIndex] = {
                    ...existing,
                    name: newName,
                    photo: newPhoto,
                };
                setComposers(updated);
                setComposerSearch('');
                setShowDropdown(false);
                setTimeout(() => {
                    searchInputRef.current?.focus();
                }, 50);
                Swal.fire({
                    icon: 'success',
                    title: 'Dados do parceiro atualizados',
                    text: `O nome deste parceiro foi atualizado para "${newName}".`,
                    timer: 2500,
                    showConfirmButton: false,
                    customClass: { popup: 'rounded-[32px]' }
                });
                return;
            }

            Swal.fire({
                icon: 'warning',
                title: 'Compositor já adicionado',
                text: 'Este parceiro já está na lista da obra!',
                confirmButtonText: 'Entendi',
                customClass: { popup: 'rounded-[32px]' }
            }).then(() => {
                setTimeout(() => {
                    searchInputRef.current?.focus();
                }, 50);
            });
            return;
        }

        const newEntry = {
            id: userObj.id,
            name: userObj.nome_artistico || userObj.name,
            photo: userObj.photo_url || userObj.photo || null,
            share: 0,
            is_registered: true,
        };

        const updated = [...composers, newEntry];
        const newComposers = equalShares ? calculateEqualShares(updated) : updated;
        setComposers(newComposers);
        setComposerSearch('');
        setShowDropdown(false);
        setSelectedIndex(-1);
        setTimeout(() => {
            searchInputRef.current?.focus();
        }, 50);
    };

    const handleAddCustomComposer = () => {
        if (!composerSearch.trim()) return;
        const exists = composers.find(c => c.name.toLowerCase() === composerSearch.trim().toLowerCase());
        if (exists) {
            Swal.fire({
                icon: 'warning',
                title: 'Compositor já adicionado',
                text: 'Este parceiro já está na lista!',
                confirmButtonText: 'Entendi',
                customClass: { popup: 'rounded-[32px]' }
            }).then(() => {
                setTimeout(() => {
                    searchInputRef.current?.focus();
                }, 50);
            });
            return;
        }
        const updated = [...composers, { id: null, name: composerSearch.trim(), share: 0, photo: null, is_registered: false }];
        const newComposers = equalShares ? calculateEqualShares(updated) : updated;
        setComposers(newComposers);
        setComposerSearch('');
        setShowDropdown(false);
        setSelectedIndex(-1);
        setTimeout(() => {
            searchInputRef.current?.focus();
        }, 50);
    };

    // Navegação por teclado (Seta Cima/Baixo, Enter, Esc)
    const handleComposerKeyDown = (e) => {
        if (e.key === 'ArrowDown') {
            if (!showDropdown && composerResults.length > 0) {
                setShowDropdown(true);
                setSelectedIndex(0);
                e.preventDefault();
                return;
            }
            if (showDropdown && composerResults.length > 0) {
                e.preventDefault();
                setSelectedIndex(prev => (prev < composerResults.length - 1 ? prev + 1 : 0));
            }
        } else if (e.key === 'ArrowUp') {
            if (showDropdown && composerResults.length > 0) {
                e.preventDefault();
                setSelectedIndex(prev => (prev > 0 ? prev - 1 : composerResults.length - 1));
            }
        } else if (e.key === 'Enter') {
            e.preventDefault();
            if (showDropdown && selectedIndex >= 0 && selectedIndex < composerResults.length) {
                handleAddComposer(composerResults[selectedIndex]);
            } else if (showDropdown && selectedIndex === -1 && composerResults.length === 1) {
                handleAddComposer(composerResults[0]);
            } else if (composerSearch.trim()) {
                handleAddCustomComposer();
            }
        } else if (e.key === 'Escape') {
            setShowDropdown(false);
            setSelectedIndex(-1);
        }
    };

    const totalShare = composers.reduce((acc, c) => acc + (parseFloat(c.share) || 0), 0);
    const isTotalValid = Math.abs(totalShare - 100.0) <= 0.05;

    const handleSubmitProposal = async () => {
        if (!isTotalValid) {
            Swal.fire({
                title: 'Percentual inválido',
                text: `A soma das participações deve totalizar exatamente 100,00%. Total atual: ${totalShare.toFixed(2)}%`,
                icon: 'warning',
                customClass: { popup: 'rounded-[32px]' }
            });
            return;
        }

        const composersListHtml = composers.map(c => `
            <div style="display: flex; justify-content: space-between; align-items: center; padding: 8px 12px; background: #f8fafc; border-radius: 12px; margin-bottom: 6px; font-size: 13px; border: 1px solid #f1f5f9;">
                <span style="font-weight: 700; color: #1e293b;">${c.name || 'Compositor'}</span>
                <span style="font-weight: 800; color: #b45309; background: #fef3c7; padding: 2px 8px; border-radius: 8px; font-size: 12px;">${parseFloat(c.share || 0).toFixed(2)}%</span>
            </div>
        `).join('');

        const result = await Swal.fire({
            title: 'Enviar proposta de partilha?',
            html: `
                <div style="text-align: left; margin-top: 8px;">
                    <p style="font-size: 13px; color: #64748b; margin-bottom: 12px; line-height: 1.4;">
                        Você está propondo a seguinte divisão de participações para a obra <strong>"${musicTitle || 'Música'}"</strong>:
                    </p>
                    <div style="border: 1px solid #e2e8f0; border-radius: 16px; padding: 8px; background: #ffffff; margin-bottom: 12px; max-height: 200px; overflow-y: auto;">
                        ${composersListHtml}
                    </div>
                    <div style="background: #fffbeb; border: 1px solid #fde68a; border-radius: 12px; padding: 10px 12px; font-size: 11px; color: #92400e; line-height: 1.4; margin-bottom: 12px;">
                        <i class="fas fa-shield-alt" style="color: #d97706; margin-right: 4px;"></i>
                        Conforme a <strong>Cláusula 12</strong>, os novos percentuais só entrarão em vigor após a <strong>aprovação de todos os participantes</strong>.
                    </div>
                    <p style="font-size: 11px; color: #94a3b8;">
                        <i class="fas fa-bell" style="margin-right: 4px;"></i>
                        Todos os parceiros serão notificados nos 3 canais (E-mail, Notificação e Push).
                    </p>
                </div>
            `,
            icon: 'question',
            showCancelButton: true,
            confirmButtonText: '<i class="fas fa-paper-plane mr-2"></i>Sim, Enviar Proposta',
            cancelButtonText: 'Cancelar',
            buttonsStyling: false,
            customClass: {
                popup: 'rounded-[32px] p-6 max-w-lg',
                confirmButton: 'bg-amber-600 hover:bg-amber-700 text-white px-6 py-2.5 rounded-xl font-bold transition-all shadow-md mr-2 text-sm',
                cancelButton: 'bg-slate-100 hover:bg-slate-200 text-slate-700 px-6 py-2.5 rounded-xl font-bold transition-all text-sm',
            }
        });

        if (!result.isConfirmed) return;

        setIsSubmitting(true);
        try {
            const res = await axios.post(`/escritorio-virtual/musicas/${musicId}/propostas-percentual`, {
                composers: composers
            });

            if (res.data.success) {
                await Swal.fire({
                    title: 'Proposta Enviada!',
                    text: res.data.message || 'Sua proposta foi registrada com sucesso!',
                    icon: 'success',
                    timer: 2500,
                    showConfirmButton: false,
                    customClass: { popup: 'rounded-[32px]' }
                });

                if (onProposalCreated && typeof onProposalCreated === 'function') {
                    onProposalCreated(res.data.proposal);
                }
                onClose();
            }
        } catch (err) {
            Swal.fire({
                title: 'Erro ao enviar proposta',
                text: err.response?.data?.message || 'Ocorreu um erro ao processar a proposta.',
                icon: 'error',
                customClass: { popup: 'rounded-[32px]' }
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[999] flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-md animate-in fade-in duration-300">
            <div className="bg-white w-full max-w-3xl rounded-[40px] shadow-2xl flex flex-col max-h-[92vh] overflow-hidden border border-slate-100 animate-in zoom-in-95 duration-200">
                
                {/* Header Padronizado com Microinteração */}
                <ModalHeader
                    title="Propor Alteração de Participações"
                    subtitle={`Obra: "${musicTitle || 'Música'}"`}
                    icon="fas fa-lock"
                    iconBgColor="bg-amber-50"
                    iconTextColor="text-amber-600"
                    iconBorderColor="border-amber-200"
                    onClose={onClose}
                    roundedTop="rounded-t-[40px]"
                >
                    <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-amber-100 text-amber-700 border border-amber-200 ml-2 hidden sm:inline-flex">
                        Aprovação Conjunta
                    </span>
                </ModalHeader>

                {/* Aviso Informativo Legal */}
                <div className="bg-amber-50/70 p-4 sm:p-5 border-b border-amber-100 flex items-start gap-3.5">
                    <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0 mt-0.5">
                        <i className="fas fa-shield-alt text-base"></i>
                    </div>
                    <p className="text-xs text-amber-900 leading-relaxed font-medium">
                        Por se tratar de uma <strong>obra já publicada</strong>, qualquer alteração na lista de compositores ou nos percentuais de participação entra em regime de proposta e exige a <strong>aprovação conjunta de todos os envolvidos</strong> para ter validade jurídica.
                    </p>
                </div>

                {/* Body */}
                <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-6">
                    
                    {/* 1. Controles de Divisão (Idêntico à Autoria) */}
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-50/60 p-4 sm:p-5 rounded-3xl border border-slate-100">
                        <div>
                            <p className="text-[11px] text-slate-400 font-bold uppercase tracking-widest leading-none mb-3">Opções de Divisão</p>
                            <div className="flex items-center gap-6">
                                <label className="flex items-center gap-2 cursor-pointer group">
                                    <input 
                                        type="radio" 
                                        name="modal_equal_shares" 
                                        checked={equalShares === true}
                                        onChange={() => {
                                            setEqualShares(true);
                                            setComposers(calculateEqualShares(composers));
                                        }}
                                        className="w-4 h-4 text-indigo-600 border-slate-300 focus:ring-indigo-500 cursor-pointer"
                                    />
                                    <span className={`text-sm font-bold transition-colors ${equalShares ? 'text-indigo-600' : 'text-slate-500 group-hover:text-slate-700'}`}>Percentuais Iguais</span>
                                </label>
                                <label className="flex items-center gap-2 cursor-pointer group">
                                    <input 
                                        type="radio" 
                                        name="modal_equal_shares" 
                                        checked={equalShares === false}
                                        onChange={() => setEqualShares(false)}
                                        className="w-4 h-4 text-indigo-600 border-slate-300 focus:ring-indigo-500 cursor-pointer"
                                    />
                                    <span className={`text-sm font-bold transition-colors ${!equalShares ? 'text-indigo-600' : 'text-slate-500 group-hover:text-slate-700'}`}>Personalizado</span>
                                </label>
                            </div>
                        </div>
                        <div className={`px-6 py-3 rounded-2xl font-black text-sm flex items-center gap-3 transition-all duration-300 shadow-sm ${isTotalValid ? 'bg-emerald-50 text-emerald-600 border-2 border-emerald-100' : 'bg-rose-50 text-rose-600 border-2 border-rose-100 animate-pulse'}`}>
                            <div className={`w-2 h-2 rounded-full ${isTotalValid ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`}></div>
                            TOTAL: {totalShare.toFixed(2)}%
                        </div>
                    </div>

                    {/* 2. Busca de Novo Compositor no Topo com Resultados Inline Expandíveis */}
                    <div className="relative" ref={searchDropdownRef}>
                        <label className="block text-xs font-black text-slate-500 uppercase tracking-wider mb-2">
                            Buscar e Adicionar Coautor / Parceiro:
                        </label>
                        <div className="flex flex-col sm:flex-row items-center gap-3">
                            <div className="relative flex-1 w-full">
                                <i className="fas fa-search absolute left-5 top-1/2 -translate-y-1/2 text-slate-300"></i>
                                <input 
                                    ref={searchInputRef}
                                    type="text"
                                    className="w-full bg-slate-50 border border-slate-200 rounded-3xl pl-12 pr-5 py-3.5 font-bold text-slate-700 focus:bg-white focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50/50 transition-all placeholder:text-slate-300 text-sm"
                                    placeholder="Buscar compositor na plataforma..."
                                    value={composerSearch}
                                    onChange={e => {
                                        const val = e.target.value;
                                        setComposerSearch(val);
                                        if (val.trim().length >= 2) {
                                            setIsSearching(true);
                                            setShowDropdown(true);
                                        } else {
                                            setIsSearching(false);
                                            setShowDropdown(false);
                                            setComposerResults([]);
                                        }
                                    }}
                                    onFocus={() => { 
                                        if (composerResults.length > 0 || isSearching || (composerSearch && composerSearch.trim().length >= 2)) {
                                            setShowDropdown(true); 
                                        } 
                                    }}
                                    onKeyDown={handleComposerKeyDown}
                                />
                                {isSearching && (
                                    <div className="absolute right-5 top-1/2 -translate-y-1/2 pointer-events-none flex items-center justify-center">
                                        <i className="fas fa-circle-notch fa-spin text-indigo-500"></i>
                                    </div>
                                )}
                            </div>
                            <button 
                                type="button" 
                                disabled={!composerSearch.trim()} 
                                onClick={handleAddCustomComposer}
                                className={`w-full sm:w-auto px-6 py-3.5 rounded-[22px] font-black text-xs uppercase tracking-widest transition-all shrink-0 ${!composerSearch.trim() ? 'bg-slate-100 text-slate-300' : 'bg-slate-800 text-white shadow-lg shadow-slate-200 hover:bg-black hover:-translate-y-0.5'}`}
                            >
                                Adicionar Personalizado
                            </button>
                        </div>

                        {/* Painel Inline de Resultados (Totalmente Visível sem Cortes) */}
                        {showDropdown && composerSearch.trim().length >= 2 && (
                            <div className="mt-3 p-3 bg-indigo-50/40 border-2 border-indigo-100 rounded-[28px] shadow-sm max-h-64 overflow-y-auto animate-in fade-in slide-in-from-top-2 duration-200">
                                <div className="flex items-center justify-between px-3 py-1.5 mb-2 border-b border-indigo-100/70">
                                    <span className="text-[11px] font-black text-indigo-900 uppercase tracking-wider">
                                        {isSearching ? 'Buscando compositor...' : `${composerResults.length} ${composerResults.length === 1 ? 'Resultado Encontrado' : 'Resultados Encontrados'}`}
                                    </span>
                                    <button 
                                        type="button" 
                                        onClick={() => { setShowDropdown(false); setSelectedIndex(-1); }}
                                        className="text-[11px] font-bold text-indigo-400 hover:text-indigo-600"
                                    >
                                        Fechar
                                    </button>
                                </div>
                                {isSearching ? (
                                    <div className="p-6 text-center flex flex-col items-center justify-center animate-in fade-in duration-150">
                                        <div className="w-10 h-10 bg-indigo-50/80 rounded-xl flex items-center justify-center mx-auto mb-2 border border-indigo-100/90 shadow-2xs">
                                            <i className="fas fa-circle-notch fa-spin text-indigo-600 text-base"></i>
                                        </div>
                                        <p className="text-slate-700 font-black text-xs tracking-wide">Buscando compositor...</p>
                                        <p className="text-[10px] text-slate-400 mt-0.5 uppercase tracking-widest font-bold">Pesquisando na plataforma...</p>
                                    </div>
                                ) : composerResults.length > 0 ? (
                                    <div className="space-y-1.5">
                                        {composerResults.map((user, idx) => {
                                            const isSelected = idx === selectedIndex;
                                            return (
                                                <button
                                                    key={user.id}
                                                    ref={el => itemRefs.current[idx] = el}
                                                    type="button"
                                                    onMouseDown={(e) => e.preventDefault()}
                                                    onMouseEnter={() => setSelectedIndex(idx)}
                                                    onClick={() => handleAddComposer(user)}
                                                    className={`w-full flex items-center gap-4 p-3 rounded-2xl transition-all text-left group shadow-2xs cursor-pointer ${
                                                        isSelected
                                                            ? 'bg-indigo-100/80 border-2 border-indigo-400 shadow-sm ring-2 ring-indigo-300/40'
                                                            : 'bg-white hover:bg-indigo-50 border border-slate-100 hover:border-indigo-200'
                                                    }`}
                                                >
                                                    <div className="flex-shrink-0">
                                                        {(user.photo_url || user.photo) ? (
                                                            <img 
                                                                src={user.photo_url || user.photo} 
                                                                className={`w-11 h-11 rounded-xl object-cover border-2 border-white shadow-sm ring-1 ${
                                                                    isSelected ? 'ring-indigo-400' : 'ring-slate-100'
                                                                }`} 
                                                            />
                                                        ) : (
                                                            <div className={`w-11 h-11 rounded-xl flex items-center justify-center text-lg font-bold ${
                                                                isSelected ? 'bg-indigo-200 text-indigo-700' : 'bg-slate-100 text-slate-400'
                                                            }`}>
                                                                <i className="fas fa-user"></i>
                                                            </div>
                                                        )}
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <div className={`font-black uppercase text-sm tracking-wide truncate transition-colors ${
                                                            isSelected ? 'text-indigo-700' : 'text-slate-800 group-hover:text-indigo-600'
                                                        }`}>
                                                            {user.nome_artistico || user.name}
                                                        </div>
                                                        {user.nome_artistico && user.nome_artistico !== user.name && (
                                                            <div className="text-[10px] text-slate-400 font-bold uppercase tracking-widest truncate">{user.name}</div>
                                                        )}
                                                    </div>
                                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center border transition-all shrink-0 ${
                                                        isSelected
                                                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                                                            : 'bg-slate-50 text-slate-300 border border-slate-100 group-hover:bg-indigo-600 group-hover:text-white group-hover:border-indigo-600'
                                                    }`}>
                                                        <i className="fas fa-plus text-[10px]"></i>
                                                    </div>
                                                </button>
                                            );
                                        })}
                                    </div>
                                ) : (
                                    <div className="p-5 text-center animate-in fade-in duration-150">
                                        <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center mx-auto mb-2 border border-indigo-100 shadow-2xs">
                                            <i className="fas fa-search text-slate-300 text-base"></i>
                                        </div>
                                        <p className="text-slate-600 font-bold text-xs tracking-wide">Nenhum compositor cadastrado com esse nome</p>
                                        <button
                                            type="button"
                                            onClick={handleAddCustomComposer}
                                            className="mt-2.5 px-4 py-2 bg-indigo-600 text-white hover:bg-indigo-700 rounded-xl text-xs font-black transition-colors"
                                        >
                                            + Adicionar "{composerSearch}" como personalizado
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* 3. Lista de Compositores e Steppers (Idêntico à Autoria) */}
                    <div className="space-y-3 pt-2">
                        <div className="flex items-center justify-between px-1">
                            <label className="block text-xs font-black text-slate-400 uppercase tracking-widest">
                                Participantes da Obra ({composers.length}):
                            </label>
                            <span className="text-[11px] font-bold text-slate-400">
                                {equalShares ? 'Divisão automática ativa' : 'Valores ajustáveis manualmente'}
                            </span>
                        </div>

                        <div className="space-y-3">
                            {(() => {
                                const firstZeroIndex = composers.findIndex(c => parseFloat(c.share || 0) === 0);
                                return composers.map((composer, idx) => (
                                    <div 
                                        key={composer.id || `unreg-${idx}`} 
                                        className={`p-4 sm:p-5 rounded-2xl sm:rounded-[32px] border-2 transition-all flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 group hover:shadow-xl hover:shadow-slate-100/50 ${idx === 0 ? 'bg-indigo-50/30 border-indigo-100 shadow-md shadow-indigo-50/50' : 'bg-white border-slate-100 hover:border-indigo-100'}`}
                                    >
                                        <div className="flex items-center gap-3.5 sm:gap-4 flex-1 min-w-0">
                                            <div className="flex-shrink-0 relative">
                                                {(composer.photo || (currentUser && composer.id === currentUser.id && currentUser.photo_url)) ? (
                                                    <img 
                                                        src={composer.photo || (currentUser && composer.id === currentUser.id ? currentUser.photo_url : null)} 
                                                        className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl object-cover shadow-md border-2 border-white ring-1 ring-slate-100" 
                                                    />
                                                ) : (
                                                    <div className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center text-lg sm:text-xl shadow-md border-2 border-white ring-1 ring-slate-100 ${idx === 0 ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-400'}`}>
                                                        {composer.name?.charAt(0).toUpperCase() || '?'}
                                                    </div>
                                                )}
                                                {idx === 0 && (
                                                    <div className="absolute -top-1.5 -right-1.5 bg-indigo-600 text-white w-5 h-5 rounded-lg flex items-center justify-center shadow-lg border-2 border-white">
                                                        <i className="fas fa-star text-[7px]"></i>
                                                    </div>
                                                )}
                                            </div>
                                            
                                            <div className="min-w-0 flex-1 text-left">
                                                <span className="block text-[10px] sm:text-xs font-black text-slate-400 uppercase tracking-widest mb-0.5">
                                                    {idx === 0 ? 'Compositor Principal' : 'Parceiro de Obra'}
                                                </span>
                                                <span className="block text-sm sm:text-base font-black text-slate-800 truncate">{composer.name}</span>
                                            </div>
                                        </div>

                                        <div className="flex items-center justify-between sm:justify-end gap-3 flex-shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100/60">
                                            <ShareStepper 
                                                value={composer.share}
                                                disabled={equalShares}
                                                id={idx === firstZeroIndex ? 'modal-first-zero-composer-share' : undefined}
                                                onChange={(newVal) => {
                                                    const newComposers = [...composers];
                                                    newComposers[idx].share = newVal;
                                                    setComposers(newComposers);
                                                }}
                                            />

                                            {idx !== 0 && (
                                                <button 
                                                    type="button"
                                                    onClick={() => {
                                                        const remaining = composers.filter((_, i) => i !== idx);
                                                        const newComposers = equalShares ? calculateEqualShares(remaining) : remaining;
                                                        setComposers(newComposers);
                                                    }}
                                                    className="w-11 h-11 rounded-2xl bg-slate-50 text-slate-300 hover:bg-rose-50 hover:text-rose-500 transition-all flex items-center justify-center group/btn shrink-0"
                                                    title="Remover participante"
                                                >
                                                    <i className="fas fa-trash-alt transition-transform group-hover/btn:scale-110 text-sm"></i>
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                ));
                            })()}
                        </div>
                    </div>

                </div>

                {/* Footer */}
                <div className="p-6 md:p-8 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-6 py-3 rounded-2xl bg-white border border-slate-200 text-slate-600 font-bold text-sm hover:bg-slate-100 transition-all"
                    >
                        Cancelar
                    </button>
                    <button
                        type="button"
                        onClick={handleSubmitProposal}
                        disabled={isSubmitting || !isTotalValid}
                        className="px-7 py-3 rounded-2xl bg-amber-600 hover:bg-amber-700 text-white font-black text-sm flex items-center gap-2 shadow-lg shadow-amber-600/30 transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {isSubmitting ? (
                            <i className="fas fa-spinner fa-spin"></i>
                        ) : (
                            <i className="fas fa-paper-plane"></i>
                        )}
                        <span>Enviar Proposta para Aprovação</span>
                    </button>
                </div>

            </div>
        </div>
    );
}

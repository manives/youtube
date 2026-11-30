import React, { useState, useEffect, useRef } from 'react';
import { Head, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import axios from 'axios';
import Swal from 'sweetalert2';

export default function Index({ user, history, maxLevels = 5, costPerLevel = 1, stats }) {
    const [inputText, setInputText] = useState('');
    const [sophistication, setSophistication] = useState(3);
    const [languageStyle, setLanguageStyle] = useState('poetic'); // 'poetic' ou 'popular'
    const [isGenerating, setIsGenerating] = useState(false);
    const [status, setStatus] = useState(null); // 'pending', 'processing', 'completed', 'failed'
    const [variations, setVariations] = useState(null);
    const [loadingMessage, setLoadingMessage] = useState('Dando um toque poético à sua frase...');
    const [activeHistoryItem, setActiveHistoryItem] = useState(null);
    const [historySearch, setHistorySearch] = useState('');
    const [levelFilter, setLevelFilter] = useState('all');
    const [visibleHistoryCount, setVisibleHistoryCount] = useState(8);
    
    const pollingRef = useRef(null);

    // Custo calculado em tempo real
    const currentCost = sophistication * costPerLevel;

    const stopPolling = () => {
        if (pollingRef.current) {
            clearInterval(pollingRef.current);
            pollingRef.current = null;
        }
    };

    const startPolling = (generationId) => {
        stopPolling();
        setStatus('pending');
        setIsGenerating(true);
        setLoadingMessage('Sua frase está sendo lapidada...');

        let attempts = 0;
        const maxAttempts = 30;

        pollingRef.current = setInterval(async () => {
            attempts++;
            try {
                const response = await axios.get(`/escritorio-virtual/figuras-de-linguagem/status/${generationId}`);
                const data = response.data;

                if (data.status === 'completed') {
                    stopPolling();
                    setStatus('completed');
                    setVariations(data.variations);
                    setIsGenerating(false);
                    router.reload({ only: ['stats', 'history'] });
                } else if (data.status === 'failed') {
                    stopPolling();
                    setStatus('failed');
                    setIsGenerating(false);
                    Swal.fire('Erro', data.error || 'A geração falhou no servidor.', 'error');
                } else if (attempts > 5) {
                    setLoadingMessage('O sistema está escolhendo as melhores figuras para você...');
                }

                if (attempts >= maxAttempts) {
                    stopPolling();
                    setIsGenerating(false);
                    Swal.fire({
                        title: 'Sistema continua trabalhando!',
                        text: 'Sua geração está demorando um pouco. Você pode conferir o resultado no seu histórico em instantes.',
                        icon: 'info'
                    });
                }
            } catch (err) {
                stopPolling();
                setIsGenerating(false);
                console.error('Polling error:', err);
            }
        }, 3000);
    };

    const handleGenerate = async () => {
        if (inputText.trim().length < 2) {
            Swal.fire('Frase curta', 'Insira pelo menos 2 caracteres para gerar variações.', 'warning');
            return;
        }

        setIsGenerating(true);
        setStatus('pending');
        setLoadingMessage(languageStyle === 'popular' ? 'Simplificando para o popular...' : 'Dando um toque poético...');

        try {
            const response = await axios.post('/escritorio-virtual/figuras-de-linguagem/gerar', { 
                text: inputText,
                sophistication: sophistication,
                language_style: languageStyle
            });
            
            if (response.data.success) {
                window.dispatchEvent(new CustomEvent('creditsUpdated'));
                startPolling(response.data.generation_id);
            }
        } catch (err) {
            setIsGenerating(false);
            if (err.response?.status === 402) {
                // Abre o modal de compra
                window.dispatchEvent(new CustomEvent('openCreditModal'));

                Swal.fire({
                    icon: 'warning',
                    title: 'Saldo Insuficiente',
                    text: err.response.data.message || 'Você não possui créditos suficientes para gerar esta figura.',
                    confirmButtonText: 'Recarregar',
                    confirmButtonColor: '#6366f1'
                });
            } else {
                Swal.fire('Erro', 'Ocorreu um problema ao iniciar a geração.', 'error');
            }
        }
    };

    const viewHistoryItem = (item) => {
        setActiveHistoryItem(item.id);
        setInputText(item.input_text);
        setSophistication(item.sophistication);
        setLanguageStyle(item.language_style || 'poetic');
        setVariations(item.variations);
        setStatus(item.status);
        
        if (item.status === 'processing' || item.status === 'pending') {
            startPolling(item.id);
        } else {
            setIsGenerating(false);
        }
    };

    useEffect(() => {
        return () => stopPolling();
    }, []);

    const getSophisticationLabel = (val) => {
        if (maxLevels <= 5) {
            const labels = {
                1: "Simplista",
                2: "Casual",
                3: "Moderada",
                4: "Sofisticada",
                5: "Poética"
            };
            return labels[val] || `Nível ${val}`;
        }
        
        // Para escalas maiores, agrupa os rótulos de forma proporcional
        const ratio = (val - 1) / (maxLevels - 1);
        if (ratio < 0.2) return "Simples";
        if (ratio < 0.4) return "Moderada";
        if (ratio < 0.7) return "Sofisticada";
        if (ratio < 0.9) return "Poética";
        return "Abstrata / Surreal";
    };

    return (
        <AuthenticatedLayout 
            user={user} 
            header="Aprimorar Escrita"
        >
            <Head title="Aprimorar — Hitmaker" />
                        

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 items-start">
                
                {/* Left Area: Editor & Results */}
                <div className="lg:col-span-3 space-y-6">
                    
                    {/* Brand Header */}
                    <div className="bg-white rounded-[40px] p-8 shadow-sm border border-slate-100 relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-50 rounded-full -mr-20 -mt-20 opacity-50 blur-3xl"></div>
                        <div className="relative z-10">
                            <div className="flex items-center gap-4">
                                <div className="w-12 h-12 flex items-center justify-center p-2 bg-indigo-50 rounded-2xl border border-indigo-100 shadow-sm transition-transform hover:scale-105">
                                    <img src="/images/icon-simple-aprimorar.svg" alt="Aprimorar" className="w-8 h-8" />
                                </div>
                                <div>
                                    <h2 className="text-2xl font-black text-slate-800 tracking-tight">Estilização do Texto</h2>
                                    <p className="text-slate-500 font-medium text-sm">Transforme frases simples em obras primas ou adapte para o popular.</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white rounded-[40px] p-8 shadow-sm border border-slate-100 flex flex-col gap-8">
                        {!isGenerating ? (
                            <>
                                <div className="space-y-4">
                                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 px-2 block">
                                        Digite sua frase base
                                    </label>
                                    <input 
                                        type="text"
                                        value={inputText}
                                        onChange={(e) => setInputText(e.target.value)}
                                        placeholder="Ex: Você é o amor da minha vida..."
                                        className="w-full bg-slate-50 border-2 border-slate-100 rounded-3xl px-8 py-6 text-xl font-bold text-slate-700 focus:outline-none focus:border-indigo-400 focus:bg-white transition-all shadow-inner"
                                    />
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 px-2">
                                    {/* Sofisticação */}
                                    <div className="space-y-6">
                                        <div className="flex items-center justify-between">
                                            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                                                Grau de Sofisticação
                                            </label>
                                            <span className="bg-indigo-600 text-white px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-widest animate-pulse">
                                                Nível {sophistication}: {getSophisticationLabel(sophistication)}
                                            </span>
                                        </div>
                                        
                                        <div className="px-4 relative group">
                                            <input 
                                                type="range" 
                                                min="1" 
                                                max={maxLevels} 
                                                value={sophistication}
                                                onChange={(e) => setSophistication(parseInt(e.target.value))}
                                                className="w-full h-3 bg-slate-100 rounded-full appearance-none cursor-pointer accent-indigo-600 focus:outline-none"
                                            />
                                            <div className="flex justify-between mt-4 px-1">
                                                {Array.from({ length: maxLevels }, (_, i) => i + 1).map(n => (
                                                    <span 
                                                        key={n} 
                                                        onClick={() => setSophistication(n)}
                                                        className={`text-[9px] font-black uppercase tracking-tighter cursor-pointer transition-colors ${sophistication === n ? 'text-indigo-600 scale-110' : 'text-slate-300'}`}
                                                    >
                                                        N{n}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Estilo de Linguagem */}
                                    <div className="space-y-6">
                                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block ml-1">
                                            Estilo de Linguagem
                                        </label>
                                        <div className="bg-slate-50 p-2 rounded-3xl border-2 border-slate-100 flex items-center justify-between gap-2 shadow-inner">
                                            <button 
                                                onClick={() => setLanguageStyle('popular')}
                                                className={`flex-1 py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all ${languageStyle === 'popular' ? 'bg-white text-indigo-600 shadow-sm border border-slate-100' : 'text-slate-400 hover:text-slate-600'}`}
                                            >
                                                <i className="fas fa-users mr-2"></i>
                                                Popular / Coloquial
                                            </button>
                                            <button 
                                                onClick={() => setLanguageStyle('poetic')}
                                                className={`flex-1 py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all ${languageStyle === 'poetic' ? 'bg-white text-indigo-600 shadow-sm border border-slate-100' : 'text-slate-400 hover:text-slate-600'}`}
                                            >
                                                <i className="fas fa-feather-alt mr-2"></i>
                                                Poético / Artístico
                                            </button>
                                        </div>
                                        <p className="text-[10px] text-slate-400 font-medium px-4 text-center leading-relaxed italic">
                                            {languageStyle === 'popular' 
                                                ? "Foco em frases naturais do dia a dia e gírias comuns." 
                                                : "Foco em construções literárias, rimas e sonoridade artística."}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex justify-center pt-4">
                                    <button 
                                        onClick={handleGenerate}
                                        disabled={isGenerating}
                                        className="bg-indigo-600 hover:bg-indigo-700 text-white px-12 py-5 rounded-full font-black text-lg flex items-center gap-3 shadow-xl transition-all hover:-translate-y-1 active:scale-95 group"
                                    >
                                        <i className="fas fa-magic group-hover:rotate-12 transition-transform"></i>
                                        Gerar Variações (-{currentCost} {currentCost === 1 ? 'Crédito' : 'Créditos'})
                                    </button>
                                </div>
                            </>
                        ) : (
                            <div className="py-20 flex flex-col items-center text-center space-y-8 animate-in fade-in zoom-in duration-500">
                                <div className="relative">
                                    <div className="w-24 h-24 border-8 border-slate-100 border-t-indigo-500 rounded-full animate-spin"></div>
                                    <div className="absolute inset-0 flex items-center justify-center">
                                        <img src="/images/icon-simple-aprimorar.svg" alt="Processando" className="w-10 h-10 animate-pulse" />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <h3 className="text-2xl font-black text-slate-800">{loadingMessage}</h3>
                                    <p className="text-slate-500 font-medium">O tempo de retorno depende da complexidade da frase e a relação com o nível de sofisticação.</p>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Results Display */}
                    {variations && !isGenerating && (
                        <div className="space-y-6 animate-in slide-in-from-bottom-5 duration-700">
                            <div className="px-4">
                                <h3 className="text-xl font-bold text-slate-800">Variações Geradas</h3>
                                <p className="text-slate-400 text-sm">Explorações estilísticas do nível {sophistication}: {getSophisticationLabel(sophistication)}</p>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-12">
                                {(Array.isArray(variations) ? variations : (variations?.variations || [])).map((item, idx) => (
                                    <div key={idx} className="bg-white rounded-[32px] p-8 border border-slate-100 shadow-sm hover:shadow-xl hover:border-indigo-100 transition-all group flex flex-col gap-4 relative overflow-hidden">
                                        <div className="absolute -top-4 -right-4 w-16 h-16 bg-indigo-50/30 rounded-full transition-transform group-hover:scale-150"></div>
                                        
                                        <span className="bg-indigo-50 text-indigo-600 text-[9px] font-black uppercase tracking-[0.2em] px-3 py-1.5 rounded-full w-fit relative z-10">
                                            {item.figura}
                                        </span>

                                        <div className="text-xl font-black text-slate-800 leading-tight group-hover:text-indigo-600 transition-colors relative z-10">
                                            "{item.frase}"
                                        </div>
                                        
                                        <div className="bg-slate-50 rounded-2xl p-4 text-xs text-slate-500 leading-relaxed border border-slate-100/50 italic select-none">
                                            {item.explicacao}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* Right Area: Sidebar History */}
                <div className="lg:sticky lg:top-24 space-y-6">
                    <div className="bg-white rounded-[30px] p-6 shadow-sm border border-slate-100 h-[calc(100vh-140px)] flex flex-col">
                        <h4 className="font-bold text-slate-800 mb-4 flex items-center gap-2 px-2">
                            <i className="fas fa-history text-slate-400"></i>
                            Histórico Poético
                        </h4>

                        <div className="px-2 mb-6 space-y-3">
                            <div className="relative">
                                <input 
                                    type="text"
                                    value={historySearch}
                                    onChange={(e) => setHistorySearch(e.target.value)}
                                    placeholder="Buscar no histórico..."
                                    className="w-full bg-slate-50 border border-slate-100 rounded-xl px-4 py-2 text-[11px] font-bold text-slate-700 focus:outline-none focus:border-indigo-400 focus:bg-white transition-all pl-9"
                                />
                                <i className="fas fa-search absolute left-3 top-1/2 -translate-y-1/2 text-slate-300 text-[10px]"></i>
                            </div>

                            {/* Filtro por Nível */}
                            <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none no-scrollbar">
                                <button
                                    onClick={() => setLevelFilter('all')}
                                    className={`flex-shrink-0 px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-tighter transition-all ${levelFilter === 'all' ? 'bg-indigo-600 text-white shadow-md' : 'bg-slate-50 text-slate-400 hover:bg-slate-100'}`}
                                >
                                    Todos
                                </button>
                                {Array.from({ length: maxLevels }, (_, i) => i + 1).map(n => (
                                    <button
                                        key={n}
                                        onClick={() => setLevelFilter(n)}
                                        className={`flex-shrink-0 px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-tighter transition-all ${levelFilter === n ? 'bg-indigo-600 text-white shadow-md' : 'bg-slate-50 text-slate-400 hover:bg-slate-100'}`}
                                    >
                                        N{n}
                                    </button>
                                ))}
                            </div>
                        </div>
                        
                        <div className="flex-1 overflow-y-auto pr-2 space-y-3 custom-scrollbar">
                            {(() => {
                                const historyList = Array.isArray(history) ? history : Object.values(history || {});
                                const filteredHistory = historyList.filter(item => {
                                    const matchSearch = item.input_text.toLowerCase().includes(historySearch.toLowerCase());
                                    const matchLevel = levelFilter === 'all' || item.sophistication === levelFilter;
                                    return matchSearch && matchLevel;
                                });
                                const paginatedHistory = filteredHistory.slice(0, visibleHistoryCount);
                                
                                if (filteredHistory.length === 0) {
                                    return (
                                        <div className="text-center py-10 opacity-30 select-none">
                                            <i className="fas fa-search text-4xl mb-4 block"></i>
                                            <p className="text-sm font-bold">Vazio</p>
                                        </div>
                                    );
                                }

                                return (
                                    <>
                                        {paginatedHistory.map(item => (
                                            <div 
                                                key={item.id} 
                                                onClick={() => viewHistoryItem(item)}
                                                className={`p-4 rounded-2xl border transition-all cursor-pointer group animate-in fade-in slide-in-from-right-4 duration-300 ${activeHistoryItem === item.id ? 'bg-indigo-50 border-indigo-200' : 'bg-slate-50 border-slate-100 hover:border-indigo-200 hover:bg-indigo-50/30'}`}
                                            >
                                                <div className="text-xs font-bold text-slate-800 mb-1 truncate">
                                                    "{item.input_text}"
                                                </div>
                                                <div className="flex items-center justify-between">
                                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter flex items-center gap-2">
                                                        <i className={`fas ${item.language_style === 'popular' ? 'fa-users' : 'fa-feather-alt'} text-[8px]`}></i>
                                                        N{item.sophistication} • {new Date(item.created_at).toLocaleDateString()}
                                                    </span>
                                                    <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full ${item.status === 'completed' ? 'bg-emerald-100 text-emerald-600' : 'bg-amber-100 text-amber-600'}`}>
                                                        {item.status}
                                                    </span>
                                                </div>
                                            </div>
                                        ))}

                                        {filteredHistory.length > visibleHistoryCount && (
                                            <button 
                                                onClick={() => setVisibleHistoryCount(prev => prev + 10)}
                                                className="w-full py-3 rounded-xl border border-dashed border-slate-200 text-[10px] font-black uppercase tracking-widest text-slate-400 hover:border-indigo-300 hover:text-indigo-500 hover:bg-indigo-50/20 transition-all"
                                            >
                                                Ver Mais
                                            </button>
                                        )}
                                    </>
                                );
                            })()}
                        </div>
                    </div>
                </div>

            </div>
        </AuthenticatedLayout>
    );
}

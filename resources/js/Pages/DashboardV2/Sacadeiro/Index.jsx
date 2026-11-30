import React, { useState, useEffect, useRef } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import axios from 'axios';
import Swal from 'sweetalert2';
import { checkToolCredits } from '@/Utils/toolCredits';

export default function Index({ user, history, cost, stats, catalog = [] }) {
    const [lyrics, setLyrics] = useState('');
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [analysisStatus, setAnalysisStatus] = useState(null); // 'pending', 'processing', 'completed', 'failed'
    const [result, setResult] = useState(null);
    const [loadingMessage, setLoadingMessage] = useState('Analisando sua letra com inteligência musical...');
    const [subMessage, setSubMessage] = useState('Isso pode levar alguns segundos.');
    const [activeHistoryItem, setActiveHistoryItem] = useState(null);
    const [catalogSearch, setCatalogSearch] = useState('');
    const [showCatalogDropdown, setShowCatalogDropdown] = useState(false);
    const [historySearch, setHistorySearch] = useState('');
    const [visibleHistoryCount, setVisibleHistoryCount] = useState(8);
    
    const pollingRef = useRef(null);
    const catalogRef = useRef(null);

    // Fechar dropdown ao clicar fora
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (catalogRef.current && !catalogRef.current.contains(event.target)) {
                setShowCatalogDropdown(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Filter states for display
    const [showFilters, setShowFilters] = useState({
        classificacao: true,
        porque: true,
        reacao: true
    });

    const stopPolling = () => {
        if (pollingRef.current) {
            clearInterval(pollingRef.current);
            pollingRef.current = null;
        }
    };

    const startPolling = (analysisId) => {
        stopPolling();
        setAnalysisStatus('pending');
        setIsAnalyzing(true);
        setLoadingMessage('Sua letra está na fila de processamento...');
        setSubMessage('Estamos preparando o palco. O resultado ficará salvo no seu histórico.');

        let attempts = 0;
        const maxAttempts = 40;

        pollingRef.current = setInterval(async () => {
            attempts++;
            try {
                const response = await axios.get(`/escritorio-virtual/sacadeiro/status/${analysisId}`);
                const data = response.data;

                if (data.status === 'completed') {
                    stopPolling();
                    setAnalysisStatus('completed');
                    setResult(data.result);
                    setIsAnalyzing(false);
                    // Update stats (credits) manually or via reload
                    router.reload({ only: ['stats', 'history'] });
                } else if (data.status === 'failed') {
                    stopPolling();
                    setAnalysisStatus('failed');
                    setIsAnalyzing(false);
                    Swal.fire('Erro', data.error || 'A análise falhou no servidor.', 'error');
                } else if (attempts > 5) {
                    setLoadingMessage('O palco está demorando um pouco, mas estamos nela!');
                    setSubMessage('O sistema está buscando as sacadas mais profundas... Aguarde mais um pouco.');
                }

                if (attempts >= maxAttempts) {
                    stopPolling();
                    setIsAnalyzing(false);
                    Swal.fire({
                        title: 'O sistema está trabalhando!',
                        text: 'Sua análise está demorando mais que o comum. Ela continuará processando e você poderá vê-la no seu Histórico em instantes.',
                        icon: 'info'
                    });
                }
            } catch (err) {
                stopPolling();
                setIsAnalyzing(false);
                console.error('Polling error:', err);
            }
        }, 5000);
    };

    const handleAnalyze = async () => {
        if (lyrics.trim().length < 20) {
            Swal.fire('Letra curta', 'Insira pelo menos 20 caracteres para análise.', 'warning');
            return;
        }

        const hasCred = await checkToolCredits({
            toolSlug: 'sacadeiro',
            requiredCredits: cost || 1,
            toolName: 'Sacadeiro — IA de Composição Lírica',
            user,
        });
        if (!hasCred) return;

        // Ativação imediata do feedback visual
        setIsAnalyzing(true);
        setAnalysisStatus('pending');
        setLoadingMessage('Iniciando análise...');
        setSubMessage('Validando créditos e preparando o motor de análise...');

        try {
            const response = await axios.post('/escritorio-virtual/sacadeiro/analisar', { lyrics });
            if (response.data.success) {
                // Notifica o sistema para atualizar o saldo global
                window.dispatchEvent(new CustomEvent('creditsUpdated'));
                
                startPolling(response.data.analysis_id);
            }
        } catch (err) {
            setIsAnalyzing(false); // Remove o loading em caso de erro

            if (err.response?.status === 402) {
                Swal.fire({
                    icon: 'warning',
                    title: 'Saldo Insuficiente',
                    text: err.response.data.message || 'Você não possui créditos suficientes para esta análise.',
                    confirmButtonText: 'Recarregar',
                    confirmButtonColor: '#6366f1'
                });
            } else {
                Swal.fire('Erro', 'Ocorreu um problema ao iniciar a análise.', 'error');
            }
        }
    };


    const viewHistoryItem = async (item) => {
        setActiveHistoryItem(item.id);
        setLyrics(item.lyrics);
        setResult(item.result);
        setAnalysisStatus(item.status);
        
        if (item.status === 'processing' || item.status === 'pending') {
            startPolling(item.id);
        } else {
            setResult(item.result);
            setIsAnalyzing(false);
        }
    };

    useEffect(() => {
        return () => stopPolling();
    }, []);

    return (
        <AuthenticatedLayout 
            user={user} 
            header="Sacadeiro"
        >
            <Head title="Sacadeiro — Analisador de Letras" />
                        

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 items-start">
                
                {/* Left Area: Editor & Results */}
                <div className="lg:col-span-3 space-y-6">
                    
                    {/* Brand Header UI */}
                    <div className="bg-white rounded-[40px] p-8 shadow-sm border border-slate-100 relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-64 h-64 bg-amber-50 rounded-full -mr-20 -mt-20 opacity-50 blur-3xl"></div>
                        <div className="relative z-10">
                            <div className="flex items-center gap-4">
                                <div className="w-12 h-12 flex items-center justify-center p-2 bg-amber-50 rounded-2xl border border-amber-100 shadow-sm transition-transform hover:scale-105">
                                    <img src="/images/sacadeiro/icon-logo-sacadeiro.svg" alt="Sacadeiro" className="w-full h-full object-contain" />
                                </div>
                                <div>
                                    <h2 className="text-2xl font-black text-slate-800 tracking-tight">Análise de Sacadas</h2>
                                    <p className="text-slate-500 font-medium">Cole sua letra abaixo para descobrir os pontos de maior impacto emocional.</p>
                                    
                                    <div className="mt-4 flex items-center gap-3 p-3 bg-slate-50/80 rounded-2xl border border-slate-100 max-w-2xl">
                                        <div className="w-6 h-6 rounded-lg bg-white flex items-center justify-center text-slate-400 text-[10px] shadow-sm flex-shrink-0">
                                            <i className="fas fa-info-circle"></i>
                                        </div>
                                        <p className="text-[11px] text-slate-500 font-semibold leading-snug">
                                            <strong className="text-slate-700">Insight Estratégico:</strong> Nossa inteligência identifica os gatilhos que tornam uma música inesquecível, mas a essência final é sua. Utilize estes dados como um guia poderoso para dar o toque de mestre na sua obra.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white rounded-[40px] p-6 shadow-sm border border-slate-100 flex flex-col gap-6">
                        {!isAnalyzing ? (
                            <>
                                {/* Busca Rápida no Catálogo */}
                                <div className="relative" ref={catalogRef}>
                                    <div className="flex items-center justify-between mb-2 px-2">
                                        <div className="flex items-center gap-3">
                                            <i className="fas fa-search text-slate-400 text-xs"></i>
                                            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Importar do Meu Catálogo</span>
                                        </div>
                                        {lyrics && (
                                            <button 
                                                onClick={() => setLyrics('')}
                                                className="text-[10px] font-black uppercase tracking-widest text-rose-500 hover:text-rose-700 transition-colors flex items-center gap-2"
                                            >
                                                <i className="fas fa-trash-alt"></i>
                                                Limpar Letra
                                            </button>
                                        )}
                                    </div>
                                    <div className="relative group">
                                        <input 
                                            type="text"
                                            value={catalogSearch}
                                            onChange={(e) => {
                                                setCatalogSearch(e.target.value);
                                                setShowCatalogDropdown(true);
                                            }}
                                            onFocus={() => setShowCatalogDropdown(true)}
                                            placeholder="Digite o título da música para importar a letra..."
                                            className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-6 py-4 text-sm font-bold text-slate-700 focus:outline-none focus:border-amber-400 focus:bg-white transition-all shadow-sm"
                                        />
                                        <div className="absolute right-6 top-1/2 -translate-y-1/2 flex items-center gap-2">
                                            {catalogSearch && (
                                                <button 
                                                    onClick={() => {
                                                        setCatalogSearch('');
                                                        setShowCatalogDropdown(false);
                                                    }}
                                                    className="w-6 h-6 rounded-full bg-slate-200 text-slate-500 flex items-center justify-center hover:bg-slate-300 transition-colors"
                                                >
                                                    <i className="fas fa-times text-[10px]"></i>
                                                </button>
                                            )}
                                            <i className="fas fa-chevron-down text-slate-300 text-xs"></i>
                                        </div>

                                        {/* Dropdown de Resultados */}
                                        {showCatalogDropdown && catalogSearch.length > 0 && (
                                            <div className="absolute left-0 right-0 top-full mt-2 bg-white rounded-3xl border border-slate-100 shadow-2xl z-50 max-h-60 overflow-y-auto custom-scrollbar animate-in fade-in slide-in-from-top-2 duration-200">
                                                {catalog.filter(m => m.title.toLowerCase().includes(catalogSearch.toLowerCase())).length > 0 ? (
                                                    catalog.filter(m => m.title.toLowerCase().includes(catalogSearch.toLowerCase())).map((music) => (
                                                        <button
                                                            key={music.id}
                                                            onClick={() => {
                                                                // Parser para detectar maiúsculas e adicionar quebras de linha automatizadas
                                                                const rawLyrics = music.lyrics || '';
                                                                const formattedLyrics = rawLyrics
                                                                    .replace(/\s+/g, ' ') // Normaliza espaços extras
                                                                    .replace(/ ([A-ZÁÉÍÓÚÂÊÎÔÛÃÕÇ])/g, '\n$1') // Adiciona quebra antes de maiúsculas
                                                                    .trim();

                                                                setLyrics(formattedLyrics);
                                                                setCatalogSearch(music.title);
                                                                setShowCatalogDropdown(false);
                                                                if (!music.lyrics) {
                                                                    Swal.fire({
                                                                        toast: true,
                                                                        position: 'top-end',
                                                                        icon: 'info',
                                                                        title: 'Essa obra não possui letra cadastrada.',
                                                                        showConfirmButton: false,
                                                                        timer: 3000
                                                                    });
                                                                }
                                                            }}
                                                            className="w-full text-left px-6 py-4 hover:bg-amber-50 flex items-center justify-between border-b border-slate-50 last:border-0 group/item"
                                                        >
                                                            <div className="flex items-center gap-3">
                                                                <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-400 group-hover/item:bg-amber-100 group-hover/item:text-amber-600 transition-colors">
                                                                    <i className="fas fa-music text-xs"></i>
                                                                </div>
                                                                <span className="font-bold text-slate-700 text-sm">{music.title}</span>
                                                            </div>
                                                            {music.lyrics ? (
                                                                <span className="text-[9px] font-black uppercase bg-emerald-100 text-emerald-600 px-2 py-0.5 rounded-full">Letra OK</span>
                                                            ) : (
                                                                <span className="text-[9px] font-black uppercase bg-slate-100 text-slate-400 px-2 py-0.5 rounded-full">Sem Letra</span>
                                                            )}
                                                        </button>
                                                    ))
                                                ) : (
                                                    <div className="p-8 text-center">
                                                        <p className="text-sm text-slate-400 font-medium">Nenhuma música encontrada com esse título.</p>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <textarea 
                                    className="w-full h-80 bg-slate-50 border-2 border-slate-100 rounded-[30px] p-8 text-lg font-medium text-slate-700 placeholder:text-slate-300 focus:outline-none focus:border-amber-400 focus:bg-white transition-all resize-none shadow-inner"
                                    placeholder="Cole sua letra aqui..."
                                    value={lyrics}
                                    onChange={(e) => setLyrics(e.target.value)}
                                />
                                <div className="flex justify-center">
                                    <button 
                                        onClick={handleAnalyze}
                                        disabled={isAnalyzing}
                                        className="bg-slate-900 hover:bg-black text-white px-12 py-5 rounded-full font-black text-lg flex items-center gap-3 shadow-xl transition-all hover:-translate-y-1 active:scale-95 group"
                                    >
                                        <i className="fas fa-bolt text-amber-400 group-hover:animate-pulse"></i>
                                        Analisar Agora (-{cost} Créditos)
                                    </button>
                                </div>
                            </>
                        ) : (
                            <div className="py-20 flex flex-col items-center text-center space-y-8 animate-in fade-in zoom-in duration-500">
                                <div className="relative">
                                    <div className="w-24 h-24 border-8 border-slate-100 border-t-amber-400 rounded-full animate-spin"></div>
                                    <div className="absolute inset-0 flex items-center justify-center">
                                        <i className="fas fa-brain text-3xl text-amber-500 animate-pulse"></i>
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <h3 className="text-2xl font-black text-slate-800">{loadingMessage}</h3>
                                    <p className="text-slate-500 font-medium whitespace-pre-line">{subMessage}</p>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Results Display */}
                    {result && !isAnalyzing && (
                        <div className="space-y-6 animate-in slide-in-from-bottom-5 duration-700">
                            <div className="flex items-center justify-between px-4">
                                <h3 className="text-xl font-bold text-slate-800">Sacadas Encontradas</h3>
                                <div className="flex gap-2 bg-white p-1 rounded-full border border-slate-100 shadow-sm text-xs font-bold">
                                    <button onClick={() => setShowFilters(f => ({...f, classificacao: !f.classificacao}))} className={`px-4 py-2 rounded-full transition-all ${showFilters.classificacao ? 'bg-slate-800 text-white shadow-md' : 'text-slate-400 hover:bg-slate-50'}`}>Tags</button>
                                    <button onClick={() => setShowFilters(f => ({...f, porque: !f.porque}))} className={`px-4 py-2 rounded-full transition-all ${showFilters.porque ? 'bg-slate-800 text-white shadow-md' : 'text-slate-400 hover:bg-slate-50'}`}>Explicação</button>
                                    <button onClick={() => setShowFilters(f => ({...f, reacao: !f.reacao}))} className={`px-4 py-2 rounded-full transition-all ${showFilters.reacao ? 'bg-slate-800 text-white shadow-md' : 'text-slate-400 hover:bg-slate-50'}`}>Sentimento</button>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {(Array.isArray(result) ? result : (result?.sacadas || Object.values(result || {}))).map((sacada, idx) => (
                                    <div key={idx} className="bg-white rounded-[32px] p-8 border border-slate-100 shadow-sm hover:shadow-xl hover:border-amber-100 transition-all group flex flex-col gap-4">
                                        <div className="text-2xl font-black text-slate-800 italic leading-tight group-hover:text-amber-600 transition-colors">
                                            "{sacada.sacada}"
                                        </div>
                                        
                                        {showFilters.classificacao && (
                                            <div className="flex flex-wrap gap-2">
                                                <span className="bg-slate-100 text-slate-500 text-[10px] uppercase font-black tracking-widest px-3 py-1 rounded-full">{sacada.classificacao}</span>
                                                <span className="bg-rose-50 text-rose-600 text-[10px] uppercase font-black tracking-widest px-3 py-1 rounded-full">Impacto: {sacada.impacto}</span>
                                                <span className="bg-amber-50 text-amber-600 text-[10px] uppercase font-black tracking-widest px-3 py-1 rounded-full">Memorização: {sacada.memorizacao}/10</span>
                                            </div>
                                        )}

                                        {showFilters.porque && (
                                            <div className="bg-slate-50 rounded-2xl p-4 text-sm text-slate-600 border border-slate-100/50">
                                                <strong className="text-slate-800 font-bold block mb-1">Por que funciona:</strong>
                                                {sacada.porque}
                                            </div>
                                        )}

                                        {showFilters.reacao && (
                                            <div className="text-emerald-600 text-sm font-bold flex items-center gap-2">
                                                <i className="fas fa-heart animate-pulse"></i>
                                                {sacada.reacao}
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* Right Area: Sidebar History */}
                <div className="lg:sticky lg:top-24 space-y-6">
                    <div className="bg-white rounded-[30px] p-6 shadow-sm border border-slate-100 h-[calc(100vh-140px)] flex flex-col">
                        <h4 className="font-bold text-slate-800 mb-4 flex items-center justify-between px-2">
                            <div className="flex items-center gap-2">
                                <i className="fas fa-history text-slate-400"></i>
                                Galeria de Sacadas
                            </div>
                        </h4>

                        {/* Busca no Histórico */}
                        <div className="px-2 mb-6">
                            <div className="relative">
                                <input 
                                    type="text"
                                    value={historySearch}
                                    onChange={(e) => {
                                        setHistorySearch(e.target.value);
                                        setVisibleHistoryCount(8); // Reseta paginação ao buscar
                                    }}
                                    placeholder="Buscar nas minhas análises..."
                                    className="w-full bg-slate-50 border border-slate-100 rounded-xl px-4 py-2 text-[11px] font-bold text-slate-700 focus:outline-none focus:border-amber-400 focus:bg-white transition-all pl-9"
                                />
                                <i className="fas fa-search absolute left-3 top-1/2 -translate-y-1/2 text-slate-300 text-[10px]"></i>
                            </div>
                        </div>
                        
                        <div className="flex-1 overflow-y-auto pr-2 space-y-3 custom-scrollbar">
                            {(() => {
                                const historyList = Array.isArray(history) ? history : Object.values(history || {});
                                const filteredHistory = historyList.filter(item => 
                                    item.lyrics.toLowerCase().includes(historySearch.toLowerCase())
                                );
                                const paginatedHistory = filteredHistory.slice(0, visibleHistoryCount);
                                
                                if (filteredHistory.length === 0) {
                                    return (
                                        <div className="text-center py-10 opacity-30 select-none">
                                            <i className="fas fa-search text-4xl mb-4 block"></i>
                                            <p className="text-sm font-bold">{historySearch ? 'Nenhum resultado' : 'Histórico Vazio'}</p>
                                        </div>
                                    );
                                }

                                return (
                                    <>
                                        {paginatedHistory.map(item => (
                                            <div 
                                                key={item.id} 
                                                onClick={() => viewHistoryItem(item)}
                                                className={`p-4 rounded-2xl border transition-all cursor-pointer group animate-in fade-in slide-in-from-right-4 duration-300 ${activeHistoryItem === item.id ? 'bg-amber-50 border-amber-200' : 'bg-slate-50 border-slate-100 hover:border-amber-200 hover:bg-amber-50/30'}`}
                                            >
                                                <div className="text-xs font-bold text-slate-800 mb-1 truncate">
                                                    {item.lyrics.split('\n').filter(l => l.trim()).shift()?.substring(0, 30)}...
                                                </div>
                                                <div className="flex items-center justify-between">
                                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">
                                                        {new Date(item.created_at).toLocaleDateString()}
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
                                                className="w-full py-3 rounded-xl border border-dashed border-slate-200 text-[10px] font-black uppercase tracking-widest text-slate-400 hover:border-amber-300 hover:text-amber-500 hover:bg-amber-50/20 transition-all flex items-center justify-center gap-2 group"
                                            >
                                                <i className="fas fa-plus-circle group-hover:rotate-90 transition-transform"></i>
                                                Carregar mais (+{filteredHistory.length - visibleHistoryCount})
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

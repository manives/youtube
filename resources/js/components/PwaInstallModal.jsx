import React from 'react';

export default function PwaInstallModal({
    isOpen,
    onClose,
    context = 'escritorio', // 'escritorio' | 'vitrine'
    composerName = '',
    slug = '',
    hasNativePrompt = false,
    isIOS = false,
    onInstallNative = () => {},
}) {
    if (!isOpen) return null;

    const isVitrine = context === 'vitrine';
    const appName = isVitrine ? 'Vitrine Virtual' : 'Escritório Virtual';
    const appIcon = isVitrine 
        ? '/images/icons/icon-vitrine-192.png'
        : '/images/icons/icon-escritorio-192.png';
    const appleIcon = isVitrine
        ? '/images/icons/icon-vitrine-180.png'
        : '/images/icons/icon-escritorio-180.png';

    const handleInstallClick = async () => {
        if (hasNativePrompt) {
            const installed = await onInstallNative();
            if (installed) {
                onClose();
            }
        }
    };

    return (
        <div className="fixed inset-0 z-[100000] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
            <div 
                className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-7 max-w-md w-full shadow-2xl relative text-white"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Botão de Fechar */}
                <button
                    type="button"
                    onClick={onClose}
                    className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition-all cursor-pointer"
                    aria-label="Fechar modal"
                >
                    <i className="fas fa-times text-xs"></i>
                </button>

                {/* Cabeçalho do App com Ícone Oficial */}
                <div className="flex items-center gap-4 mb-5">
                    <img
                        src={isIOS ? appleIcon : appIcon}
                        alt={appName}
                        className="w-16 h-16 rounded-2xl shadow-lg border border-purple-500/30 object-contain bg-slate-950 p-1 flex-shrink-0"
                    />
                    <div>
                        <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-purple-500/20 text-purple-300 border border-purple-500/30">
                            Aplicativo PWA
                        </span>
                        <h3 className="text-xl font-black text-white mt-1 leading-tight">
                            {appName}
                        </h3>
                        <p className="text-xs text-slate-400 mt-0.5">
                            {isVitrine && composerName ? (
                                <span>Vitrine de <strong className="text-slate-200">{composerName}</strong></span>
                            ) : (
                                <span>Área de Trabalho e Gestão Musical</span>
                            )}
                        </p>
                    </div>
                </div>

                {/* Descrição do App */}
                <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-4 mb-5 text-xs text-slate-300 space-y-2">
                    {isVitrine ? (
                        <>
                            <p>
                                Instale o aplicativo da <strong className="text-white">Vitrine Virtual</strong> diretamente na tela inicial do seu celular para acesso rápido às obras e novidades.
                            </p>
                            <p className="text-[11px] text-purple-300 font-medium">
                                <i className="fas fa-link mr-1"></i>
                                Vinculado à URL: <span className="underline font-mono">/p/{slug || 'perfil'}</span>
                            </p>
                            <p className="text-[11px] text-slate-400 italic">
                                * As músicas, fotos e dados são sempre atualizados em tempo real conforme as alterações do compositor.
                            </p>
                        </>
                    ) : (
                        <>
                            <p>
                                Instale o <strong className="text-white">Escritório Virtual</strong> como um aplicativo independente para gerenciar suas obras, contratos e produções com rapidez.
                            </p>
                            <p className="text-[11px] text-purple-300 font-medium">
                                <i className="fas fa-lock mr-1"></i>
                                Área privada e autenticada com acesso direto a <span className="underline font-mono">/escritorio-virtual/</span>
                            </p>
                        </>
                    )}
                </div>

                {/* Conteúdo Dinâmico: Android Nativo vs Instruções iOS */}
                {isIOS ? (
                    <div className="space-y-3 mb-6 bg-slate-800/40 border border-slate-700/60 rounded-2xl p-4">
                        <div className="flex items-center gap-2 text-xs font-bold text-white mb-2">
                            <i className="fab fa-apple text-base text-slate-200"></i>
                            <span>Como instalar no Safari do iPhone / iPad:</span>
                        </div>
                        <ol className="text-xs text-slate-300 space-y-2.5 list-none pl-0">
                            <li className="flex items-start gap-2.5">
                                <span className="w-5 h-5 rounded-full bg-purple-600/30 text-purple-300 border border-purple-500/40 flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">1</span>
                                <div>Toque no botão <strong className="text-white">Compartilhar</strong> (<i className="fas fa-arrow-up-from-bracket text-purple-400"></i>) na barra inferior do Safari.</div>
                            </li>
                            <li className="flex items-start gap-2.5">
                                <span className="w-5 h-5 rounded-full bg-purple-600/30 text-purple-300 border border-purple-500/40 flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">2</span>
                                <div>Role as opções e toque em <strong className="text-white">Adicionar à Tela de Início</strong> (<i className="far fa-plus-square text-purple-400"></i>).</div>
                            </li>
                            <li className="flex items-start gap-2.5">
                                <span className="w-5 h-5 rounded-full bg-purple-600/30 text-purple-300 border border-purple-500/40 flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">3</span>
                                <div>Confirme o nome e toque em <strong className="text-white">Adicionar</strong> no canto superior direito.</div>
                            </li>
                        </ol>
                    </div>
                ) : hasNativePrompt ? (
                    <button
                        type="button"
                        onClick={handleInstallClick}
                        className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-black text-sm uppercase tracking-wider shadow-lg shadow-purple-600/30 hover:shadow-purple-600/50 active:scale-98 transition-all flex items-center justify-center gap-2 mb-3 cursor-pointer"
                    >
                        <i className="fas fa-download"></i>
                        <span>Instalar {appName}</span>
                    </button>
                ) : (
                    <div className="bg-slate-800/40 border border-slate-700/60 rounded-2xl p-4 mb-4 text-xs text-slate-300 space-y-2">
                        <div className="flex items-center gap-2 font-bold text-white">
                            <i className="fas fa-info-circle text-purple-400"></i>
                            <span>Instalação manual no navegador:</span>
                        </div>
                        <p>
                            Abra o menu de opções do navegador (<i className="fas fa-ellipsis-vertical"></i>) e selecione <strong className="text-white">"Instalar aplicativo"</strong> ou <strong className="text-white">"Adicionar à tela inicial"</strong>.
                        </p>
                    </div>
                )}

                {/* Botão de Fechar no Rodapé */}
                <button
                    type="button"
                    onClick={onClose}
                    className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white font-bold text-xs transition-colors cursor-pointer text-center"
                >
                    Fechar
                </button>
            </div>
        </div>
    );
}

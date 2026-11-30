import React, { useState, useEffect, useRef } from 'react';

export default function ValidateLyricsNoticeModal({ isOpen, onClose, onConfirm, userId = null }) {
    const storageKey = userId ? `lyrics_notice_seen_count_${userId}` : 'lyrics_notice_seen_count';

    // Determina a contagem de visualizações já realizadas pelo usuário
    const [viewCount, setViewCount] = useState(() => {
        try {
            return parseInt(localStorage.getItem(storageKey) || '0', 10);
        } catch (e) {
            return 0;
        }
    });

    // 1ª vez: 60s | 2ª vez: 30s | 3ª+ vez: 0s
    const targetDuration = viewCount === 0 ? 60 : (viewCount === 1 ? 30 : 0);
    const [timeLeft, setTimeLeft] = useState(targetDuration);
    const timerRef = useRef(null);
    const hasRecordedCountRef = useRef(false);

    useEffect(() => {
        if (!isOpen) {
            if (timerRef.current) {
                clearInterval(timerRef.current);
                timerRef.current = null;
            }
            return;
        }

        let currentViews = 0;
        try {
            currentViews = parseInt(localStorage.getItem(storageKey) || '0', 10);
        } catch (e) {
            currentViews = 0;
        }

        // Se já viu 2 ou mais vezes, não precisa de timer
        if (currentViews >= 2) {
            setTimeLeft(0);
            return;
        }

        const duration = currentViews === 0 ? 60 : 30;
        setViewCount(currentViews);
        setTimeLeft(duration);
        hasRecordedCountRef.current = false;

        timerRef.current = setInterval(() => {
            setTimeLeft(prev => {
                if (prev <= 1) {
                    clearInterval(timerRef.current);
                    timerRef.current = null;
                    if (!hasRecordedCountRef.current) {
                        hasRecordedCountRef.current = true;
                        try {
                            const newCount = currentViews + 1;
                            localStorage.setItem(storageKey, String(newCount));
                            setViewCount(newCount);
                        } catch (err) {
                            console.error('Erro ao salvar visualização do modal:', err);
                        }
                    }
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);

        return () => {
            if (timerRef.current) {
                clearInterval(timerRef.current);
                timerRef.current = null;
            }
        };
    }, [isOpen, storageKey]);

    if (!isOpen) return null;

    // Se já visualizou 2 ou mais vezes, o modal não deve ser exibido
    if (viewCount >= 2 && timeLeft === 0) {
        return null;
    }

    return (
        <div className="fixed inset-0 z-[99999] flex items-center justify-center p-2 sm:p-4 md:p-6 bg-slate-950/75 backdrop-blur-sm overflow-y-auto animate-in fade-in duration-200 select-none">
            <div 
                className="relative w-full max-w-5xl bg-gradient-to-b from-blue-50/40 via-white to-slate-50/80 rounded-[28px] sm:rounded-[36px] shadow-2xl border border-slate-200/90 overflow-hidden my-auto animate-in zoom-in-95 duration-200"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Topo: Personagens Encostados na Barra dos 3 Passos */}
                <div className="pt-4 sm:pt-6 px-4 sm:px-8">
                    <div className="flex items-end justify-between gap-2 sm:gap-4 relative -mb-[1px] z-10">
                        {/* Personagem Masculino (Esquerda) - Encostado na barra */}
                        <div className="hidden sm:flex items-end justify-start w-28 md:w-36 lg:w-44 shrink-0 select-none pointer-events-none">
                            <img 
                                src="/images/personagens/homem.png" 
                                alt="Personagem Masculino" 
                                className="w-full h-auto object-contain max-h-[160px] md:max-h-[190px] drop-shadow-md align-bottom block animate-in slide-in-from-left-4 duration-500" 
                            />
                        </div>

                        {/* Conteúdo Central: Atenção + Headline + Subtítulo */}
                        <div className="flex-1 text-center pb-3 sm:pb-4 px-1 min-w-0">
                            {/* Mini Personagens no Mobile */}
                            <div className="flex sm:hidden items-center justify-center gap-3 mb-2">
                                <img src="/images/personagens/homem.png" alt="Personagem Masculino" className="w-14 h-auto object-contain drop-shadow-sm" />
                                <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center text-base shadow-2xs">
                                    <i className="fas fa-triangle-exclamation"></i>
                                </div>
                                <img src="/images/personagens/mulher.png" alt="Personagem Feminino" className="w-14 h-auto object-contain drop-shadow-sm" />
                            </div>

                            {/* Tag Atenção Desktop */}
                            <div className="hidden sm:inline-flex items-center gap-2 mb-2 bg-amber-50 border border-amber-200/80 px-3.5 py-1 rounded-full shadow-2xs">
                                <div className="w-5 h-5 rounded-full bg-amber-500 text-white flex items-center justify-center text-[10px] font-black">
                                    <i className="fas fa-exclamation"></i>
                                </div>
                                <span className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">Atenção!</span>
                            </div>

                            {/* Headline */}
                            <h2 className="text-sm sm:text-lg md:text-xl font-black text-slate-900 leading-snug max-w-2xl mx-auto">
                                Antes de seguir para a etapa{' '}
                                <span className="text-blue-600 font-black">Design e Capa</span>, finalize com excelência a etapa de{' '}
                                <span className="text-blue-600 font-black">Legenda!</span>
                            </h2>

                            {/* Subtítulo */}
                            <p className="text-[11px] sm:text-xs md:text-[13px] text-slate-600 font-medium leading-relaxed max-w-xl mx-auto mt-2">
                                A legenda é a base para a experiência da sua música na plataforma. Ela orienta o karaokê, melhora a exibição e garante que o artista tenha a melhor interação com a sua obra.
                            </p>
                        </div>

                        {/* Personagem Feminino (Direita) - Encostada na barra */}
                        <div className="hidden sm:flex items-end justify-end w-28 md:w-36 lg:w-44 shrink-0 select-none pointer-events-none">
                            <img 
                                src="/images/personagens/mulher.png" 
                                alt="Personagem Feminino" 
                                className="w-full h-auto object-contain max-h-[160px] md:max-h-[190px] drop-shadow-md align-bottom block animate-in slide-in-from-right-4 duration-500" 
                            />
                        </div>
                    </div>

                    {/* Barra do Stepper (Etapas) - Personagens encostados diretamente no topo desta barra */}
                    <div className="relative z-0 bg-white border border-slate-200/90 rounded-2xl p-2 sm:p-2.5 shadow-xs flex items-center justify-center gap-2 sm:gap-4 flex-wrap">
                        {/* Etapa 1 */}
                        <div className="flex items-center gap-2 px-2.5 py-1 text-slate-700">
                            <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-blue-500 text-white flex items-center justify-center text-[10px] sm:text-xs font-black shadow-2xs">
                                ✓
                            </div>
                            <div className="text-[11px] sm:text-xs font-bold leading-tight">
                                <span className="text-slate-900">1 Transcrição</span>{' '}
                                <span className="text-slate-500 font-normal">com IA</span>
                            </div>
                        </div>

                        <i className="fas fa-chevron-right text-[9px] sm:text-[10px] text-slate-300"></i>

                        {/* Etapa 2 (Ativa / Em Destaque) */}
                        <div className="flex items-center gap-2 px-3 sm:px-4 py-1.5 rounded-xl bg-blue-600 text-white shadow-sm shadow-blue-200 ring-2 ring-blue-200">
                            <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-white text-blue-600 flex items-center justify-center text-[10px] sm:text-xs font-black">
                                2
                            </div>
                            <i className="fas fa-pen-to-square text-xs"></i>
                            <span className="text-[11px] sm:text-xs font-black tracking-wide">Edição da Legenda</span>
                        </div>

                        <i className="fas fa-chevron-right text-[9px] sm:text-[10px] text-slate-300"></i>

                        {/* Etapa 3 */}
                        <div className="flex items-center gap-2 px-2.5 py-1 text-slate-400">
                            <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-slate-100 text-slate-400 border border-slate-200 flex items-center justify-center text-[10px] sm:text-xs font-bold">
                                3
                            </div>
                            <i className="fas fa-palette text-xs"></i>
                            <div className="text-[11px] sm:text-xs font-bold leading-tight text-slate-500">
                                Design e Capa{' '}
                                <span className="text-[9px] text-slate-400 font-normal block sm:inline">(só depois)</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Título da Seção dos Cards */}
                <div className="mt-4 sm:mt-5 px-4 sm:px-8">
                    <h4 className="text-xs sm:text-sm font-black text-slate-900 uppercase tracking-tight flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-blue-600 inline-block"></span>
                        As 3 formas de visualização da legenda
                    </h4>
                </div>

                {/* Grid com os 4 Cards de Ilustração */}
                <div className="mt-2.5 sm:mt-3 px-3 sm:px-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
                    {/* Card 1: Legenda por palavra */}
                    <div className="bg-white rounded-2xl p-3 sm:p-3.5 border border-blue-100/90 shadow-2xs hover:border-blue-300 transition-all flex flex-col justify-between gap-2.5">
                        <div className="flex items-start gap-2">
                            <div className="w-6 h-6 rounded-full bg-blue-600 text-white text-[11px] font-black flex items-center justify-center shrink-0 shadow-2xs">
                                1
                            </div>
                            <div className="min-w-0">
                                <h5 className="text-xs font-black text-blue-700 leading-tight">Legenda por palavra</h5>
                                <p className="text-[10px] text-slate-500 font-medium leading-tight mt-0.5">Orienta a execução do karaokê.</p>
                            </div>
                        </div>

                        <div className="bg-slate-950 rounded-xl p-2.5 border border-slate-800 text-white shadow-inner flex flex-col justify-between h-[96px]">
                            <div className="text-center text-[11px] font-medium text-slate-300 pt-1">
                                <span className="bg-blue-600 text-white px-2 py-0.5 rounded font-bold shadow-xs">Hoje</span> foi o dia D
                            </div>
                            <div>
                                <div className="flex items-center justify-center gap-0.5 h-3 opacity-80 mb-1">
                                    <span className="w-1 h-2 bg-cyan-400 rounded-full animate-pulse"></span>
                                    <span className="w-1 h-3.5 bg-cyan-400 rounded-full"></span>
                                    <span className="w-1 h-2 bg-cyan-400 rounded-full animate-pulse"></span>
                                    <span className="w-1 h-1.5 bg-cyan-400 rounded-full"></span>
                                    <span className="w-1 h-3 bg-cyan-400 rounded-full"></span>
                                </div>
                                <div className="flex items-center gap-1.5 text-[8px] font-mono text-slate-400">
                                    <span>1:24</span>
                                    <div className="flex-1 h-1 bg-slate-800 rounded-full overflow-hidden">
                                        <div className="w-[45%] h-full bg-cyan-400 rounded-full"></div>
                                    </div>
                                    <span>3:52</span>
                                </div>
                            </div>
                        </div>

                        <div className="flex items-start gap-2 pt-1 border-t border-slate-100">
                            <div className="w-5 h-5 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center text-[10px] shrink-0 mt-0.5">
                                <i className="fas fa-microphone"></i>
                            </div>
                            <p className="text-[10px] text-slate-600 leading-tight font-medium">
                                Cada palavra é destacada individualmente para ajudar o artista a cantar no ritmo certo.
                            </p>
                        </div>
                    </div>

                    {/* Card 2: Legenda por frase */}
                    <div className="bg-white rounded-2xl p-3 sm:p-3.5 border border-emerald-100/90 shadow-2xs hover:border-emerald-300 transition-all flex flex-col justify-between gap-2.5">
                        <div className="flex items-start gap-2">
                            <div className="w-6 h-6 rounded-full bg-emerald-600 text-white text-[11px] font-black flex items-center justify-center shrink-0 shadow-2xs">
                                2
                            </div>
                            <div className="min-w-0">
                                <h5 className="text-xs font-black text-emerald-700 leading-tight">Legenda por frase</h5>
                                <p className="text-[10px] text-slate-500 font-medium leading-tight mt-0.5">Ideal para o modo de audição.</p>
                            </div>
                        </div>

                        <div className="bg-slate-950 rounded-xl p-2.5 border border-slate-800 text-white shadow-inner flex flex-col justify-between h-[96px]">
                            <div className="text-center text-[11px] font-medium text-slate-300 pt-3">
                                <span className="text-cyan-300 font-bold">Hoje foi o dia D</span>
                            </div>
                            <div className="flex items-center gap-1.5 text-[8px] font-mono text-slate-400">
                                <span>1:24</span>
                                <div className="flex-1 h-1 bg-slate-800 rounded-full overflow-hidden">
                                    <div className="w-[50%] h-full bg-teal-400 rounded-full"></div>
                                </div>
                                <span>3:52</span>
                            </div>
                        </div>

                        <div className="flex items-start gap-2 pt-1 border-t border-slate-100">
                            <div className="w-5 h-5 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center text-[10px] shrink-0 mt-0.5">
                                <i className="fas fa-headphones"></i>
                            </div>
                            <p className="text-[10px] text-slate-600 leading-tight font-medium">
                                Exibe a letra em blocos de frases, tornando a experiência de audição mais agradável e envolvente.
                            </p>
                        </div>
                    </div>

                    {/* Card 3: Legenda completa */}
                    <div className="bg-white rounded-2xl p-3 sm:p-3.5 border border-purple-100/90 shadow-2xs hover:border-purple-300 transition-all flex flex-col justify-between gap-2.5">
                        <div className="flex items-start gap-2">
                            <div className="w-6 h-6 rounded-full bg-purple-600 text-white text-[11px] font-black flex items-center justify-center shrink-0 shadow-2xs">
                                3
                            </div>
                            <div className="min-w-0">
                                <h5 className="text-xs font-black text-purple-700 leading-tight">Legenda completa</h5>
                                <p className="text-[10px] text-slate-500 font-medium leading-tight mt-0.5">É o modo karaokê!</p>
                            </div>
                        </div>

                        <div className="bg-slate-950 rounded-xl p-2 border border-slate-800 text-white shadow-inner flex flex-col justify-between h-[96px]">
                            <div className="text-center text-[9px] space-y-0.5 leading-tight pt-0.5">
                                <div className="text-purple-300 font-bold">
                                    <span className="bg-purple-900/80 px-1 py-0.2 rounded text-white font-black">Hoje</span> foi o dia D
                                </div>
                                <div className="text-slate-400">O dia da sua partida</div>
                                <div className="text-slate-500 text-[8px]">Tem coisas que eu entendo</div>
                            </div>
                            <div>
                                <div className="flex items-center justify-center gap-0.5 h-2 opacity-80 mb-0.5">
                                    <span className="w-0.5 h-1.5 bg-purple-400 rounded-full"></span>
                                    <span className="w-0.5 h-2.5 bg-purple-400 rounded-full"></span>
                                    <span className="w-0.5 h-1 bg-purple-400 rounded-full"></span>
                                </div>
                                <div className="flex items-center gap-1.5 text-[8px] font-mono text-slate-400">
                                    <span>1:24</span>
                                    <div className="flex-1 h-1 bg-slate-800 rounded-full overflow-hidden">
                                        <div className="w-[60%] h-full bg-purple-400 rounded-full"></div>
                                    </div>
                                    <span>3:52</span>
                                </div>
                            </div>
                        </div>

                        <div className="flex items-start gap-2 pt-1 border-t border-slate-100">
                            <div className="w-5 h-5 rounded-full bg-purple-50 text-purple-600 flex items-center justify-center text-[10px] shrink-0 mt-0.5">
                                <i className="fas fa-music"></i>
                            </div>
                            <p className="text-[10px] text-slate-600 leading-tight font-medium">
                                O sistema compara cada palavra com a legenda por palavra e executa uma animação em tempo real.
                            </p>
                        </div>
                    </div>

                    {/* Card 4: Depois da legenda & Lembre-se */}
                    <div className="bg-slate-50/70 rounded-2xl p-3 sm:p-3.5 border border-amber-100/90 shadow-2xs flex flex-col justify-between gap-2">
                        <div>
                            <div className="flex items-start gap-2">
                                <div className="w-6 h-6 rounded-full bg-amber-500 text-white text-[11px] font-black flex items-center justify-center shrink-0 shadow-2xs">
                                    !
                                </div>
                                <div className="min-w-0">
                                    <h5 className="text-xs font-black text-slate-800 leading-tight">Depois da legenda</h5>
                                    <p className="text-[10px] text-slate-500 font-medium leading-tight mt-0.5">Agora é a hora de criar o visual da sua música!</p>
                                </div>
                            </div>

                            <div className="mt-2 bg-white rounded-xl p-2 border border-slate-200/90 shadow-2xs flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <div className="w-6 h-6 rounded-lg bg-slate-100 text-slate-400 flex items-center justify-center text-xs">
                                        <i className="fas fa-image"></i>
                                    </div>
                                    <span className="text-[11px] font-bold text-slate-700">Design e Capa</span>
                                </div>
                                <i className="fas fa-chevron-right text-[10px] text-slate-300"></i>
                            </div>
                        </div>

                        <div className="bg-amber-50 border border-amber-200/90 rounded-xl p-2.5 text-amber-950 shadow-2xs">
                            <div className="flex items-center gap-1 text-[10px] font-black text-amber-800 uppercase tracking-wider mb-1">
                                <i className="fas fa-circle-exclamation text-amber-600"></i>
                                <span>Lembre-se:</span>
                            </div>
                            <p className="text-[10px] text-amber-900/90 leading-tight font-medium">
                                uma legenda bem feita valoriza a sua música, aumenta o engajamento e garante uma experiência incrível para quem vai ouvir, cantar e interagir com o seu trabalho!
                            </p>
                        </div>

                        <div className="text-right text-blue-600 font-black text-xs italic flex items-center justify-end gap-1.5 pr-1">
                            <i className="fas fa-music text-[10px]"></i>
                            <span>Faça certo!</span>
                        </div>
                    </div>
                </div>

                {/* Footer do Modal com Temporizador e Ações */}
                <div className="mt-4 sm:mt-5 px-4 sm:px-8 py-3.5 sm:py-4 bg-slate-50/90 border-t border-slate-200/80 flex flex-col sm:flex-row items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-slate-500 text-xs font-bold">
                        <i className="fas fa-music text-blue-600"></i>
                        <span>Sua música, ainda mais completa!</span>
                    </div>

                    {timeLeft > 0 ? (
                        <div className="flex items-center gap-2.5 bg-amber-50 border border-amber-200/90 text-amber-950 px-4 py-2 rounded-xl text-xs font-bold shadow-2xs">
                            <i className="fas fa-hourglass-half text-amber-600 animate-spin" style={{ animationDuration: '4s' }}></i>
                            <span>
                                Leia com atenção as orientações. Botões disponíveis em{' '}
                                <strong className="text-blue-600 font-mono font-black text-sm tabular-nums">
                                    {String(timeLeft).padStart(2, '0')}s
                                </strong>
                            </span>
                        </div>
                    ) : (
                        <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end animate-in fade-in zoom-in-95 duration-300">
                            {/* Botão Secundário: Revisar Legendas */}
                            <button
                                type="button"
                                onClick={onClose}
                                className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl border border-slate-300 hover:bg-white text-slate-700 font-bold text-xs uppercase tracking-wider transition-all shadow-2xs cursor-pointer active:scale-95"
                            >
                                Revisar Legendas
                            </button>

                            {/* Botão Primário: Avançar para Design e Capa */}
                            <button
                                type="button"
                                onClick={onConfirm}
                                className="flex-1 sm:flex-none px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-700 hover:to-indigo-700 text-white font-black text-xs uppercase tracking-wider shadow-md shadow-indigo-200 hover:shadow-lg transition-all active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
                            >
                                <span>Avançar para Design e Capa</span>
                                <i className="fas fa-arrow-right text-[10px]"></i>
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

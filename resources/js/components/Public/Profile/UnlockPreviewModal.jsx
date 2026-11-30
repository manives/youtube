import React, { useState, useEffect } from 'react';

const PRELOAD_IMAGES = [
    '/images/40segundos/personagem1.png',
    '/images/40segundos/personagem2.png',
    '/images/40segundos/personagem3.png',
    '/images/40segundos/personagem4.png',
    '/images/40segundos/personagem5.png'
];

// Preload permanente de imagens na memória do navegador para exibição instantânea sem lag
const preloadedImageInstances = [];
if (typeof window !== 'undefined') {
    PRELOAD_IMAGES.forEach(src => {
        const img = new Image();
        img.src = src;
        preloadedImageInstances.push(img);
    });
}

const getRandomImage = () => PRELOAD_IMAGES[Math.floor(Math.random() * PRELOAD_IMAGES.length)];

export default function UnlockPreviewModal({
    isOpen,
    onClose,
    onSubmitEmail,
    onOpenLogin,
    musicTitle = ''
}) {
    const [email, setEmail] = useState('');
    const [error, setError] = useState('');
    const [activeImage, setActiveImage] = useState('/images/40segundos/personagem1.png');

    // Seleciona a imagem aleatória de forma estável na abertura do modal
    const prevIsOpenRef = React.useRef(false);
    useEffect(() => {
        if (isOpen && !prevIsOpenRef.current) {
            prevIsOpenRef.current = true;
            setActiveImage(getRandomImage());
        } else if (!isOpen) {
            prevIsOpenRef.current = false;
        }
    }, [isOpen]);

    if (!isOpen) return null;

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!email || !email.trim()) {
            setError('Por favor, informe seu e-mail.');
            return;
        }
        if (!/\S+@\S+\.\S+/.test(email)) {
            setError('Por favor, informe um e-mail válido.');
            return;
        }

        setError('');
        onSubmitEmail(email.trim());
    };

    return (
        <div className="fixed inset-0 z-[999999] flex items-center justify-center p-4 sm:p-6 bg-slate-950/70 backdrop-blur-md animate-in fade-in duration-200">
            <div 
                className="bg-white rounded-[36px] max-w-4xl w-full shadow-2xl relative overflow-hidden border border-slate-100 max-h-[92vh] flex flex-col animate-in zoom-in-95 duration-300"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Botão Fechar X */}
                <button
                    type="button"
                    onClick={onClose}
                    className="absolute top-5 right-5 z-30 w-10 h-10 rounded-full bg-slate-100/80 hover:bg-slate-200 text-slate-400 hover:text-slate-700 transition-all flex items-center justify-center shadow-sm cursor-pointer"
                    title="Fechar"
                >
                    <i className="fas fa-times text-base"></i>
                </button>

                <div className="flex-1 overflow-y-auto overflow-x-hidden custom-scrollbar p-5 sm:p-[37px]">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-center">
                        
                        {/* ── COLUNA DA ESQUERDA ── */}
                        <div className="flex flex-col justify-between space-y-4">
                            {/* Título com Destaques */}
                            <div>
                                <h2 
                                    style={{
                                        fontSize: '33px',
                                        fontWeight: 700,
                                        lineHeight: '1.2'
                                    }}
                                    className="text-slate-900 tracking-tight"
                                >
                                    Ouça mais. <span className="text-purple-600">Sinta o refrão.</span><br />
                                    <span className="text-purple-600">
                                        Licencie com{' '}
                                        <span 
                                            className="relative inline-block pb-[6px] bg-no-repeat bg-bottom bg-contain"
                                            style={{
                                                backgroundImage: "url('/images/40segundos/underscor.svg')",
                                                backgroundPosition: 'bottom left',
                                                backgroundSize: '100% 6px'
                                            }}
                                        >
                                            segurança.
                                        </span>
                                    </span>
                                </h2>

                                <p className="text-sm font-semibold text-slate-500 mt-3 leading-relaxed">
                                    Cadastre-se grátis e ouça <strong style={{ color: '#7C44DE', fontWeight: 800 }}>40 segundos</strong> do próximo hit do seu repertório!
                                </p>
                            </div>

                            {/* Layout do Personagem com Círculo de Fundo, Notas Flutuantes Animadas e Waveform Player Card */}
                            <div className="relative w-full mx-auto my-1 flex flex-col items-center overflow-visible">
                                <style>{`
                                    @keyframes floatUpMusicNote {
                                        0% {
                                            opacity: 0;
                                            transform: translateY(20px) scale(0.6) rotate(-15deg);
                                        }
                                        25% {
                                            opacity: 0.95;
                                        }
                                        75% {
                                            opacity: 0.95;
                                        }
                                        100% {
                                            opacity: 0;
                                            transform: translateY(-95px) scale(1.15) rotate(20deg);
                                        }
                                    }
                                `}</style>

                                {/* Círculo de fundo suave */}
                                <div className="absolute top-2 left-1/2 -translate-x-1/2 w-[280px] h-[280px] rounded-full bg-gradient-to-b from-[#F5F0FB] via-[#F8F3FC] to-transparent pointer-events-none z-0" />

                                {/* Stream de Notas Musicais Flutuantes em Movimento Contínuo (Subindo) */}
                                <div className="absolute inset-0 pointer-events-none z-10 overflow-hidden">
                                    <img 
                                        src="/images/40segundos/icon-colcheia-dupla-orange.svg" 
                                        alt="" 
                                        style={{
                                            left: '8%',
                                            bottom: '25%',
                                            animation: 'floatUpMusicNote 3.6s ease-in-out infinite 0s'
                                        }}
                                        className="absolute w-7 h-7 pointer-events-none" 
                                    />
                                    <img 
                                        src="/images/40segundos/icon-colcheia-dupla-purple.svg" 
                                        alt="" 
                                        style={{
                                            right: '8%',
                                            bottom: '30%',
                                            animation: 'floatUpMusicNote 3.9s ease-in-out infinite 1.2s'
                                        }}
                                        className="absolute w-7 h-7 pointer-events-none" 
                                    />
                                    <img 
                                        src="/images/40segundos/icon-colcheia.svg" 
                                        alt="" 
                                        style={{
                                            left: '20%',
                                            bottom: '40%',
                                            animation: 'floatUpMusicNote 4.2s ease-in-out infinite 0.6s'
                                        }}
                                        className="absolute w-5 h-5 pointer-events-none" 
                                    />
                                    <img 
                                        src="/images/40segundos/icon-colcheia-dupla-purple.svg" 
                                        alt="" 
                                        style={{
                                            right: '22%',
                                            bottom: '48%',
                                            animation: 'floatUpMusicNote 3.5s ease-in-out infinite 2.1s'
                                        }}
                                        className="absolute w-6 h-6 pointer-events-none" 
                                    />
                                    <img 
                                        src="/images/40segundos/icon-colcheia-dupla-orange.svg" 
                                        alt="" 
                                        style={{
                                            left: '28%',
                                            bottom: '15%',
                                            animation: 'floatUpMusicNote 4s ease-in-out infinite 1.6s'
                                        }}
                                        className="absolute w-6 h-6 pointer-events-none" 
                                    />
                                    <img 
                                        src="/images/40segundos/icon-colcheia.svg" 
                                        alt="" 
                                        style={{
                                            right: '14%',
                                            bottom: '18%',
                                            animation: 'floatUpMusicNote 3.7s ease-in-out infinite 2.7s'
                                        }}
                                        className="absolute w-5 h-5 pointer-events-none" 
                                    />
                                </div>

                                {/* Imagem do Personagem com Fundo Transparente (Deslocada 14px para baixo no desktop) */}
                                <div className="relative z-10 flex items-center justify-center max-w-[260px] sm:max-w-[280px] min-h-[220px] w-full px-3 translate-y-[14px]">
                                    <img 
                                        src={activeImage || '/images/40segundos/personagem1.png'} 
                                        alt="Ouça a música" 
                                        loading="eager"
                                        fetchPriority="high"
                                        className="w-full h-auto max-h-[270px] min-h-[200px] object-contain mx-auto drop-shadow-md transition-opacity duration-300"
                                        onError={(e) => {
                                            e.target.src = '/images/40segundos/personagem1.png';
                                        }}
                                    />
                                </div>

                                {/* Floating Waveform Player Card perfeitamente colado embaixo do personagem */}
                                <div className="w-full z-20 -mt-[14px]">
                                    <img 
                                        src="/images/40segundos/waveform.svg" 
                                        alt="Waveform Player" 
                                        className="w-full h-auto object-contain drop-shadow-xl" 
                                    />
                                </div>
                            </div>

                            {/* Rodapé da Esquerda */}
                            <div className="flex items-center gap-3 mt-3 pt-0">
                                <img src="/images/40segundos/icon-cadeado.svg" alt="Cadeado" className="w-[41px] h-[41px] min-w-[41px] min-h-[41px] shrink-0 object-contain" />
                                <p className="text-xs font-semibold leading-relaxed" style={{ color: '#686A84' }}>
                                    Seu próximo hit está a <strong style={{ color: '#7C44DE', fontWeight: 800 }}>40 segundos</strong> de distância. Cadastre-se e descubra.
                                </p>
                            </div>
                        </div>

                        {/* ── COLUNA DA DIREITA ── */}
                        <div className="flex flex-col justify-between">
                            <div>
                                {/* Ícone de Presente no topo (70px centralizado) */}
                                <div className="flex justify-center w-full">
                                    <img src="/images/40segundos/icon-presente-borda.svg" alt="Presente" className="w-[70px] h-[70px] shrink-0 mb-4 object-contain mx-auto block" />
                                </div>

                                <h3 
                                    style={{ fontFamily: '"Arial Rounded MT Bold", "Quicksand", "Outfit", system-ui, sans-serif' }}
                                    className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight leading-snug text-center"
                                >
                                    Cadastre-se grátis e libere <strong style={{ color: '#7C44DE', fontWeight: 800 }}>40 segundos</strong> do refrão!
                                </h3>
                                <p className="text-xs font-semibold text-slate-400 mt-1 text-center">
                                    Mais música, mais oportunidades para você.
                                </p>

                                {/* Lista de Vantagens (Ícones livres de 63px) */}
                                <div className="my-6 space-y-4">
                                    {/* Item 1 */}
                                    <div className="flex items-center gap-3.5">
                                        <img src="/images/40segundos/icon-fone.svg" alt="Fone" className="w-[63px] h-[63px] shrink-0 object-contain" />
                                        <div>
                                            <h4 className="text-xs font-black text-slate-800">Ouça mais do que importa</h4>
                                            <p className="text-[11px] font-medium text-slate-500 leading-snug mt-0.5">
                                                Descubra o refrão completo e sinta a essência da música.
                                            </p>
                                        </div>
                                    </div>

                                    {/* Item 2 */}
                                    <div className="flex items-center gap-3.5">
                                        <img src="/images/40segundos/icon-licenca.svg" alt="Licença" className="w-[63px] h-[63px] shrink-0 object-contain" />
                                        <div>
                                            <h4 className="text-xs font-black text-slate-800">Licencie com confiança</h4>
                                            <p className="text-[11px] font-medium text-slate-500 leading-snug mt-0.5">
                                                Todas as músicas são 100% originais e prontas para licenciamento.
                                            </p>
                                        </div>
                                    </div>

                                    {/* Item 3 */}
                                    <div className="flex items-center gap-3.5">
                                        <img src="/images/40segundos/icon-foguete.svg" alt="Foguete" className="w-[63px] h-[63px] shrink-0 object-contain" />
                                        <div>
                                            <h4 className="text-xs font-black text-slate-800">Mais música, mais negócios</h4>
                                            <p className="text-[11px] font-medium text-slate-500 leading-snug mt-0.5">
                                                Encontre músicas exclusivas e impulsione seus projetos com qualidade.
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Formulário de E-mail */}
                            <form onSubmit={handleSubmit} className="space-y-3">
                                <div className="relative">
                                    <i className="fas fa-envelope absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-sm"></i>
                                    <input 
                                        type="email"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        placeholder="Seu melhor e-mail"
                                        className="w-full pl-11 pr-4 py-3.5 bg-white rounded-[9px] border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-500/30 focus:border-purple-500 shadow-none"
                                        required
                                    />
                                </div>

                                {error && (
                                    <p className="text-[11px] font-bold text-rose-500 pl-1">{error}</p>
                                )}

                                <button
                                    type="submit"
                                    className="w-full py-4 rounded-[9px] bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-700 hover:from-purple-700 hover:to-indigo-700 active:scale-[0.98] text-white font-black text-xs uppercase tracking-wider shadow-lg shadow-purple-300/50 transition-all cursor-pointer flex items-center justify-center gap-2"
                                >
                                    <span>QUERO OUVIR 40 SEGUNDOS AGORA!</span>
                                    <i className="fas fa-headphones text-sm"></i>
                                </button>

                                {/* Link Já tem conta? Entrar */}
                                <div className="text-center pt-1">
                                    <span className="text-xs font-semibold text-slate-500">
                                        Já tem uma conta?{' '}
                                        <button 
                                            type="button" 
                                            onClick={onOpenLogin}
                                            className="text-purple-600 hover:text-purple-800 font-bold underline cursor-pointer"
                                        >
                                            Entrar
                                        </button>
                                    </span>
                                </div>
                            </form>

                            {/* Footer Badges de Confiança (Sem wrapper circular, ícones com 25px e texto em 2 linhas) */}
                            <div className="mt-6 pt-5 border-t border-slate-100 flex items-center justify-between text-[10px] sm:text-[11px] font-semibold text-[#5B5D7A] gap-1 sm:gap-1.5 overflow-hidden">
                                {/* Badge 1 */}
                                <div className="flex items-center gap-1.5 shrink-0">
                                    <img src="/images/40segundos/icon-licenca.svg" alt="Gratuito" style={{ width: '25px', height: '25px' }} className="shrink-0 object-contain" />
                                    <div className="leading-tight text-left text-[10px] sm:text-[11px]">
                                        <span>Cadastro 100%</span><br />
                                        <span>gratuito</span>
                                    </div>
                                </div>

                                {/* Separador 1 */}
                                <span className="w-px h-7 bg-slate-200 shrink-0 inline-block"></span>

                                {/* Badge 2 */}
                                <div className="flex items-center gap-1.5 shrink-0">
                                    <img src="/images/40segundos/icon-relogio-borda.svg" alt="Tempo" style={{ width: '25px', height: '25px' }} className="shrink-0 object-contain" />
                                    <div className="leading-tight text-left text-[10px] sm:text-[11px]">
                                        <span>Leva menos de</span><br />
                                        <span><strong style={{ color: '#7C44DE', fontWeight: 800 }}>30 segundos</strong></span>
                                    </div>
                                </div>

                                {/* Separador 2 */}
                                <span className="w-px h-7 bg-slate-200 shrink-0 inline-block"></span>

                                {/* Badge 3 */}
                                <div className="flex items-center gap-1.5 shrink-0">
                                    <img src="/images/40segundos/icon-cadeado-borda.svg" alt="Seguro" style={{ width: '25px', height: '25px' }} className="shrink-0 object-contain" />
                                    <div className="leading-tight text-left text-[10px] sm:text-[11px]">
                                        <span>Seus dados estão</span><br />
                                        <span>protegidos</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

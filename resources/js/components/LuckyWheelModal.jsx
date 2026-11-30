import React, { useState, useRef, useEffect } from 'react';
import confetti from 'canvas-confetti';

const LuckyWheelModal = ({ isOpen, onClose, onApplyDiscount, isLocked, maxSpins = 3, minBonus = 2.5, maxBonus = 15.0 }) => {
    const [isSpinning, setIsSpinning] = useState(false);
    const [result, setResult] = useState(null);
    const [showClaimButton, setShowClaimButton] = useState(false);
    const [power, setPower] = useState(0); // 0 to 100
    const [isCharging, setIsCharging] = useState(false);
    const [spinsLeft, setSpinsLeft] = useState(maxSpins);
    
    const wheelRef = useRef(null);
    const powerBarRef = useRef(null);
    const currentRotationRef = useRef(0);

    // Reset state when modal opens
    useEffect(() => {
        if (isOpen) {
            setSpinsLeft(maxSpins);
            setResult(null);
            setShowClaimButton(false);
            setPower(0);
            setIsSpinning(false);
            currentRotationRef.current = 0;
            if (wheelRef.current) wheelRef.current.style.transform = 'rotate(0deg)';
        }
    }, [isOpen, maxSpins]);

    const segments = [];
    const step = (maxBonus - minBonus) / 19; // aiming for ~20 segments
    for (let i = 0; i <= 19; i++) {
        const val = parseFloat((minBonus + (i * step)).toFixed(1));
        segments.push(val);
    }
    const numSegments = segments.length;
    const segmentAngle = 360 / numSegments;

    const getSegmentColor = (index) => {
        if (index === 0) return '#f97316'; // Laranja vibrante no topo
        return index % 2 === 1 ? '#ffffff' : '#e11d48'; // Alternância branco e vermelho
    };

    const getSegmentTextColor = (index) => {
        return (index !== 0 && index % 2 === 1) ? '#0f172a' : '#ffffff';
    };

    const fireFireworks = () => {
        const duration = 3 * 1000;
        const animationEnd = Date.now() + duration;
        const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 10001 };
        const randomInRange = (min, max) => Math.random() * (max - min) + min;

        const interval = setInterval(function() {
            const timeLeft = animationEnd - Date.now();
            if (timeLeft <= 0) return clearInterval(interval);
            const particleCount = 50 * (timeLeft / duration);
            confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 } });
            confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 } });
        }, 250);
    };

    const handleSpinEnd = (finalRotation) => {
        setIsSpinning(false);
        const normalizedR = (finalRotation % 360 + 360) % 360;
        const targetAngle = (360 - normalizedR) % 360;
        const segmentIdx = Math.floor(targetAngle / segmentAngle);
        
        setResult(segments[segmentIdx]);
        setShowClaimButton(true);
        setSpinsLeft(prev => prev - 1);
        fireFireworks();
    };

    const startAutoSpin = (initialVelocity) => {
        setIsSpinning(true);
        const startTime = performance.now();
        const duration = 5000;
        const startRot = currentRotationRef.current;
        const randomOffset = Math.random() * 360;
        const totalSpin = (initialVelocity * 20) + (360 * 5) + randomOffset; 

        const animate = (currentTime) => {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            
            const easeProgress = 1 - Math.pow(1 - progress, 4);
            const currentRot = startRot + totalSpin * easeProgress;
            
            if (wheelRef.current) {
                wheelRef.current.style.transform = `rotate(${currentRot}deg) translate3d(0,0,0)`;
            }
            currentRotationRef.current = currentRot;

            if (progress < 1) {
                requestAnimationFrame(animate);
            } else {
                handleSpinEnd(currentRot);
            }
        };
        requestAnimationFrame(animate);
    };

    const handlePowerStart = (e) => {
        if (isSpinning || showClaimButton || spinsLeft <= 0) return;
        setIsCharging(true);
    };

    const handlePowerMove = (e) => {
        if (!isCharging) return;
        const clientY = e.clientY || (e.touches && e.touches[0].clientY);
        const rect = powerBarRef.current.getBoundingClientRect();
        const relativeY = clientY - rect.top;
        const p = Math.max(0, Math.min(100, (relativeY / rect.height) * 100));
        setPower(p);
    };

    const handlePowerEnd = () => {
        if (!isCharging) return;
        setIsCharging(false);
        if (power > 5) {
            startAutoSpin(power * 1.2);
        }
        setPower(0);
    };

    const describeArc = (x, y, radius, startAngle, endAngle) => {
        const start = polarToCartesian(x, y, radius, endAngle);
        const end = polarToCartesian(x, y, radius, startAngle);
        const largeArcFlag = endAngle - startAngle <= 180 ? "0" : "1";
        return [
            "M", x, y,
            "L", start.x, start.y,
            "A", radius, radius, 0, largeArcFlag, 0, end.x, end.y,
            "Z"
        ].join(" ");
    };

    const polarToCartesian = (centerX, centerY, radius, angleInDegrees) => {
        const angleInRadians = (angleInDegrees - 90) * Math.PI / 180.0;
        return {
            x: centerX + (radius * Math.cos(angleInRadians)),
            y: centerY + (radius * Math.sin(angleInRadians))
        };
    };

    if (!isOpen) return null;

    // Locked Screen
    if (isLocked) {
        return (
            <div className="fixed inset-0 z-[10002] flex items-center justify-center p-4 select-none">
                <div className="absolute inset-0 bg-slate-950/95 backdrop-blur-md animate-in fade-in duration-500" onClick={onClose}></div>
                <div className="relative w-full max-w-md bg-white rounded-[48px] overflow-hidden shadow-2xl animate-in zoom-in duration-500 flex flex-col items-center p-10 text-center">
                    <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mb-6">
                        <i className="fas fa-lock text-red-500 text-3xl"></i>
                    </div>
                    <h2 className="text-2xl font-black uppercase italic tracking-tight text-slate-800 mb-2">OPORTUNIDADE UTILIZADA</h2>
                    <p className="text-slate-400 font-bold uppercase tracking-wider text-[10px] mb-8 max-w-[280px]">
                        Você já aproveitou seu bônus de hoje! Retorne em breve para uma nova chance de economizar.
                    </p>
                    <button onClick={onClose} className="w-full py-4 bg-slate-900 text-white rounded-full font-black uppercase tracking-wider text-[11px] shadow-xl hover:bg-slate-800 transition-all active:scale-95">
                        FECHAR E CONTINUAR
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div 
            className="fixed inset-0 z-[10002] flex items-center justify-center p-4 select-none"
            onMouseMove={handlePowerMove}
            onMouseUp={handlePowerEnd}
            onTouchMove={handlePowerMove}
            onTouchEnd={handlePowerEnd}
        >
            {/* Backdrop */}
            <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-md animate-in fade-in duration-300" onClick={onClose}></div>
            
            {/* Modal Card */}
            <div className="relative w-full max-w-[430px] sm:max-w-[460px] bg-white rounded-[44px] sm:rounded-[52px] overflow-hidden shadow-[0_25px_70px_rgba(0,0,0,0.5)] border-2 border-white/80 animate-in zoom-in duration-300 flex flex-col items-center p-6 sm:p-8 text-center">
                
                {/* Botão Fechar X no topo direito */}
                <button
                    type="button"
                    onClick={onClose}
                    className="absolute top-4 right-4 w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-400 hover:text-slate-700 flex items-center justify-center transition-all cursor-pointer z-50 active:scale-95 shadow-sm"
                    title="Fechar"
                >
                    <i className="fas fa-times text-sm"></i>
                </button>

                {/* ── HEADER TIPOGRÁFICO ESTILO REFERÊNCIA ── */}
                <div className="relative flex flex-col items-center mb-1 select-none">
                    {/* Faíscas e Linha 1 */}
                    <div className="flex items-center gap-3">
                        {/* Faísca Esquerda */}
                        <div className="flex flex-col gap-1 items-end opacity-90">
                            <span className="w-3 h-1 bg-amber-400 rounded-full rotate-45 transform origin-right"></span>
                            <span className="w-3.5 h-1 bg-amber-400 rounded-full -rotate-12 transform origin-right"></span>
                        </div>

                        <h2 className="text-xl sm:text-2xl font-black uppercase italic tracking-wider text-slate-900 leading-none">
                            {showClaimButton ? 'PRÊMIO' : `${maxSpins} CHANCES DE`}
                        </h2>

                        {/* Faísca Direita */}
                        <div className="flex flex-col gap-1 items-start opacity-90">
                            <span className="w-3 h-1 bg-amber-400 rounded-full -rotate-45 transform origin-left"></span>
                            <span className="w-3.5 h-1 bg-amber-400 rounded-full rotate-12 transform origin-left"></span>
                        </div>
                    </div>

                    {/* Linha 2 em Destaque Gigante com Gradiente e Sombra */}
                    <div className="relative mt-1">
                        <h1 className="text-4xl sm:text-5xl font-black uppercase italic tracking-tight text-transparent bg-clip-text bg-gradient-to-b from-amber-400 via-orange-500 to-amber-500 drop-shadow-[0_4px_8px_rgba(249,115,22,0.3)] leading-none">
                            {showClaimButton ? 'REVELADO!' : 'GANHAR!'}
                        </h1>
                        {/* Sublinhado Brush Suave */}
                        <svg className="w-44 sm:w-52 h-2.5 mx-auto -mt-0.5 text-amber-400/90" viewBox="0 0 200 12" fill="none">
                            <path d="M3 8.5C45 4.5 120 3 197 7.5" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round"/>
                        </svg>
                    </div>

                    {/* Indicador de Chances (Bolinhas Luminosas) */}
                    <div className="flex items-center justify-center gap-2 mt-2.5 mb-4">
                        <div className="flex items-center gap-1.5">
                            {[...Array(maxSpins)].map((_, i) => {
                                const isActive = i < spinsLeft;
                                return (
                                    <div 
                                        key={i} 
                                        className={`transition-all duration-300 rounded-full ${
                                            isActive 
                                                ? 'w-4 h-4 border-2 border-amber-400 bg-amber-300 shadow-[0_0_12px_rgba(245,158,11,0.85)]' 
                                                : 'w-3.5 h-3.5 bg-slate-200'
                                        }`}
                                    />
                                );
                            })}
                        </div>
                        <span className="text-slate-300 mx-0.5 font-light">|</span>
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                            {spinsLeft === 1 ? (
                                <>ÚLTIMA <span className="text-blue-600 font-extrabold">CHANCE!</span></>
                            ) : spinsLeft === 0 ? (
                                <span className="text-rose-500 font-extrabold">SEM CHANCES</span>
                            ) : (
                                <>{spinsLeft} <span className="text-blue-600 font-extrabold">CHANCES RESTANTES</span></>
                            )}
                        </span>
                    </div>
                </div>

                {/* ── ÁREA CENTRAL: ROLETA DOURADA 3D + ALAVANCA ── */}
                <div className="flex items-center justify-center gap-4 sm:gap-6 w-full max-w-sm">
                    {/* ROLETA CONTAINER COM MOLDURA DOURADA METÁLICA */}
                    <div className="relative w-[260px] h-[260px] sm:w-[290px] sm:h-[290px] select-none touch-none shrink-0">
                        {/* SETA INDICADORA DOURADA NO TOPO */}
                        <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 z-40 origin-top pointer-events-none drop-shadow-[0_4px_8px_rgba(0,0,0,0.35)]">
                            <div 
                                className="w-10 h-14 bg-gradient-to-b from-amber-300 via-yellow-400 to-amber-600 border-2 border-amber-600/50 relative shadow-md" 
                                style={{ 
                                    clipPath: 'polygon(0 0, 100% 0, 50% 100%)',
                                    boxShadow: 'inset 0 2px 4px rgba(255,255,255,0.8)'
                                }}
                            >
                                <div 
                                    className="absolute inset-0 m-auto w-6 h-10 bg-gradient-to-b from-yellow-200 to-amber-500 opacity-90"
                                    style={{ clipPath: 'polygon(0 0, 100% 0, 50% 100%)' }}
                                />
                            </div>
                        </div>

                        {/* DISCO DA ROLETA (GIRA) */}
                        <div 
                            ref={wheelRef}
                            style={{ 
                                willChange: 'transform',
                                transform: 'translate3d(0,0,0)',
                                backfaceVisibility: 'hidden',
                                WebkitBackfaceVisibility: 'hidden',
                                isolation: 'isolate',
                                WebkitMaskImage: '-webkit-radial-gradient(white, black)'
                            }}
                            className="w-full h-full rounded-full shadow-[0_15px_35px_rgba(245,158,11,0.3),0_6px_15px_rgba(0,0,0,0.15)] relative overflow-hidden bg-slate-900 border-4 border-amber-400"
                        >
                            <svg viewBox="0 0 400 400" className="w-full h-full" shapeRendering="geometricPrecision">
                                {/* Moldura circular externa com gradiente dourado */}
                                <circle cx="200" cy="200" r="198" fill="#f59e0b" stroke="#d97706" strokeWidth="4" />

                                {/* Fatias / Segmentos */}
                                {segments.map((val, i) => {
                                    const startA = i * segmentAngle;
                                    const endA = (i + 1) * segmentAngle;
                                    const midA = startA + (segmentAngle / 2);
                                    const textPos = polarToCartesian(200, 200, 138, midA);
                                    const sliceFill = getSegmentColor(i);
                                    const textFill = getSegmentTextColor(i);
                                    
                                    return (
                                        <g key={`seg-${i}`}>
                                            <path 
                                                d={describeArc(200, 200, 185, startA, endA)}
                                                fill={sliceFill}
                                                stroke="#f59e0b"
                                                strokeWidth="0.8"
                                            />
                                            <text 
                                                x={textPos.x} 
                                                y={textPos.y} 
                                                fill={textFill}
                                                textAnchor="middle"
                                                alignmentBaseline="middle"
                                                transform={`rotate(${midA}, ${textPos.x}, ${textPos.y})`}
                                                textRendering="geometricPrecision"
                                                className="text-[14px] sm:text-[15px] font-black italic select-none"
                                                style={{ fontFamily: "'Montserrat', sans-serif" }}
                                            >
                                                {val}%
                                            </text>
                                        </g>
                                    );
                                })}

                                {/* Lâmpadas / Bulbos Luminosos de Cassino na Borda */}
                                {segments.map((_, i) => {
                                    const endA = (i + 1) * segmentAngle;
                                    const pinPos = polarToCartesian(200, 200, 192, endA);
                                    return (
                                        <g key={`pin-${i}`}>
                                            {/* Halo de luz difusa */}
                                            <circle cx={pinPos.x} cy={pinPos.y} r="7" fill="#f59e0b" opacity="0.5" />
                                            {/* Bulbo externo aquecido */}
                                            <circle cx={pinPos.x} cy={pinPos.y} r="4.5" fill="#fef08a" stroke="#b45309" strokeWidth="0.8" />
                                            {/* Ponto central brilhante branco */}
                                            <circle cx={pinPos.x} cy={pinPos.y} r="2.2" fill="#ffffff" />
                                        </g>
                                    );
                                })}
                            </svg>
                        </div>

                        {/* MIOLO CENTRAL DA ROLETA (3D METÁLICO DOURADO E AZUL MARINHO) */}
                        <div className="absolute inset-0 m-auto w-22 h-22 sm:w-26 sm:h-26 rounded-full shadow-2xl flex items-center justify-center z-20 pointer-events-none">
                            {/* Anel Externo Dourado com Relevo */}
                            <div className="w-full h-full rounded-full bg-gradient-to-tr from-amber-600 via-yellow-300 to-amber-500 p-1.5 shadow-[0_6px_15px_rgba(0,0,0,0.35)] flex items-center justify-center">
                                {/* Anel Azul Marinho Interno */}
                                <div className="w-full h-full rounded-full bg-[#0d1527] border-2 border-amber-300/80 flex items-center justify-center p-2 shadow-inner">
                                    {/* Medalha Central com Estrela */}
                                    <div className="w-full h-full rounded-full bg-gradient-to-tr from-amber-500 via-yellow-300 to-amber-600 flex items-center justify-center shadow-md">
                                        <i className="fas fa-star text-amber-950 text-base sm:text-lg drop-shadow-sm"></i>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* ALAVANCA DE DISPARO (LADO DIREITO) */}
                    {!showClaimButton && spinsLeft > 0 && (
                        <div className="flex flex-col items-center select-none shrink-0">
                            {/* Badge Tooltip "ARRASTE PARA BAIXO ↓" */}
                            <div className="bg-[#eef4ff] text-[#1e40af] border border-[#dbeafe] rounded-2xl py-1.5 px-2 text-center shadow-sm mb-2.5 select-none shrink-0 w-16">
                                <span className="block text-[8px] font-black uppercase tracking-wider leading-tight">
                                    Arraste
                                </span>
                                <span className="block text-[7.5px] font-black uppercase tracking-wider leading-tight">
                                    para baixo
                                </span>
                                <i className="fas fa-arrow-down text-[8px] mt-0.5 block text-[#1e40af]"></i>
                            </div>

                            {/* Canaleta da Alavanca */}
                            <div 
                                ref={powerBarRef}
                                onMouseDown={handlePowerStart}
                                onTouchStart={handlePowerStart}
                                className="relative w-13 sm:w-14 h-64 sm:h-72 bg-gradient-to-b from-slate-100 via-slate-50 to-slate-100 rounded-full border-2 border-slate-200/90 shadow-[inset_0_4px_12px_rgba(0,0,0,0.12),inset_0_-2px_6px_rgba(255,255,255,0.9)] cursor-ns-resize overflow-visible touch-none"
                            >
                                {/* Chevrons laranjas indicando a descida */}
                                <div className="absolute inset-x-0 bottom-12 flex flex-col items-center gap-1 opacity-60 pointer-events-none">
                                    <i className="fas fa-chevron-down text-amber-500 text-xs animate-bounce"></i>
                                    <i className="fas fa-chevron-down text-amber-400 text-xs -mt-1.5"></i>
                                    <i className="fas fa-chevron-down text-amber-300 text-xs -mt-1.5"></i>
                                </div>

                                {/* Preenchimento de força translúcido */}
                                <div 
                                    className="absolute top-0 inset-x-0 bg-gradient-to-b from-amber-300/30 via-orange-400/30 to-amber-500/40 rounded-full transition-all duration-75 pointer-events-none"
                                    style={{ height: `${power}%` }}
                                />

                                {/* Manopla / Botão Circular Deslizante */}
                                <div 
                                    className="absolute w-13 h-13 sm:w-14 sm:h-14 -left-[2px] rounded-full bg-white shadow-[0_8px_20px_rgba(0,0,0,0.2),0_0_15px_rgba(245,158,11,0.4)] border-3 border-amber-400 ring-4 ring-amber-300/30 flex items-center justify-center cursor-grab active:cursor-grabbing transition-transform duration-75 active:scale-105"
                                    style={{ 
                                        top: `${Math.max(0, Math.min(82, power))}%`,
                                        transform: 'translateY(-10%)'
                                    }}
                                >
                                    <div className="w-8 h-8 rounded-full bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-700 shadow-inner">
                                        <i className="fas fa-arrow-down text-xs sm:text-sm font-black"></i>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* ── BANNER DE INSTRUÇÃO INFERIOR ESTILO REFERÊNCIA OU TELA DE RESULTADO ── */}
                {showClaimButton ? (
                    <div className="mt-6 space-y-4 animate-in fade-in duration-300 w-full px-2">
                        <div className="flex flex-col items-center mb-2">
                            <span className="text-6xl sm:text-7xl font-black text-transparent bg-clip-text bg-gradient-to-r from-red-600 via-orange-500 to-red-600 tracking-tighter leading-none drop-shadow-md">
                                {result}%
                            </span>
                            <span className="text-slate-500 font-black uppercase tracking-[0.25em] text-[10px] sm:text-xs mt-2">
                                DE DESCONTO EXTRA LIBERADO! 🎉
                            </span>
                        </div>
                        
                        <button
                            type="button"
                            onClick={(e) => {
                                e.preventDefault();
                                onApplyDiscount(result);
                            }}
                            className="w-full py-4 sm:py-4.5 bg-gradient-to-b from-[#ff2344] via-[#e50914] to-[#bd0612] text-white rounded-[32px] font-black uppercase tracking-widest text-xs sm:text-sm hover:scale-[1.02] active:scale-95 transition-all shadow-xl shadow-red-600/35 border-0 outline-none focus:outline-none focus:ring-0 focus-visible:outline-none cursor-pointer"
                        >
                            EU QUERO O DESCONTO AGORA!
                        </button>

                        {spinsLeft > 0 && (
                            <button
                                type="button"
                                onClick={() => {
                                    setResult(null);
                                    setShowClaimButton(false);
                                }}
                                className="w-full py-2.5 text-slate-400 hover:text-red-500 font-black uppercase tracking-widest text-[10px] transition-colors flex items-center justify-center gap-2 cursor-pointer border-0 outline-none focus:outline-none focus:ring-0 focus-visible:outline-none"
                            >
                                <i className="fas fa-redo text-xs"></i>
                                <span>Arriscar Tudo e Girar Novamente ({spinsLeft} chances restantes)</span>
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="w-full bg-[#f0f5ff]/80 rounded-[28px] p-3 sm:p-3.5 border border-[#e0eaff] shadow-sm flex items-center gap-3.5 mt-6 max-w-sm mx-auto select-none">
                        {/* Ícone de Mão Apontando para Baixo */}
                        <div className="w-12 h-12 rounded-2xl bg-[#fef3c7] border border-[#fde68a] flex items-center justify-center text-amber-700 shadow-sm shrink-0">
                            <i className="fas fa-hand-pointer text-xl rotate-180 transform translate-y-0.5"></i>
                        </div>
                        
                        {/* Divisor Vertical */}
                        <div className="h-9 w-[1px] bg-slate-200/80 shrink-0"></div>

                        {/* Textos */}
                        <div className="flex flex-col text-left">
                            <span className="text-slate-900 font-black text-xs sm:text-sm uppercase tracking-wider leading-tight">
                                Puxe a Alavanca
                            </span>
                            <span className="text-slate-400 font-bold text-[10px] sm:text-[11px] uppercase tracking-wide leading-tight mt-0.5">
                                Para disparar a roleta
                            </span>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default LuckyWheelModal;

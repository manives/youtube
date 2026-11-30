import React, { useEffect, useState, useRef } from 'react';

export default function WordCloud3D({ words, radius = 120 }) {
    const containerRef = useRef(null);
    const [points, setPoints] = useState([]);
    const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
    const [active, setActive] = useState(false);
    
    // Initial distribution using Fibonacci sphere
    useEffect(() => {
        if (!words || words.length === 0) return;
        
        const N = words.length;
        const pts = [];
        for (let i = 0; i < N; i++) {
            const phi = Math.acos(-1 + (2 * i) / N);
            const theta = Math.sqrt(N * Math.PI) * phi;
            
            pts.push({
                ...words[i],
                x: radius * Math.cos(theta) * Math.sin(phi),
                y: radius * Math.sin(theta) * Math.sin(phi),
                z: radius * Math.cos(phi),
            });
        }
        setPoints(pts);
    }, [words, radius]);

    // Animation loop
    useEffect(() => {
        if (points.length === 0) return;
        
        let animationFrameId;
        let currentPoints = [...points];
        
        const animate = () => {
            // Determine rotation speeds based on mouse pos (or default slow rotation)
            const speedX = active ? mousePos.y * 0.00005 : 0.003;
            const speedY = active ? mousePos.x * 0.00005 : 0.003;
            
            const sinX = Math.sin(speedX);
            const cosX = Math.cos(speedX);
            const sinY = Math.sin(speedY);
            const cosY = Math.cos(speedY);
            
            currentPoints = currentPoints.map(p => {
                // Rotate around X
                let y1 = p.y * cosX - p.z * sinX;
                let z1 = p.z * cosX + p.y * sinX;
                
                // Rotate around Y
                let x2 = p.x * cosY + z1 * sinY;
                let z2 = z1 * cosY - p.x * sinY;
                
                return { ...p, x: x2, y: y1, z: z2 };
            });
            
            setPoints(currentPoints);
            animationFrameId = requestAnimationFrame(animate);
        };
        
        animate();
        return () => cancelAnimationFrame(animationFrameId);
    }, [active, mousePos, points.length]);

    if (!words || words.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center h-full py-4 text-center">
                <p className="text-sm font-medium text-gray-500">Sem dados suficientes</p>
            </div>
        );
    }

    return (
        <div 
            ref={containerRef}
            className="relative w-full h-[280px] flex items-center justify-center overflow-hidden select-none"
            onMouseEnter={() => setActive(true)}
            onMouseLeave={() => { setActive(false); setMousePos({x: 0, y: 0}); }}
            onMouseMove={(e) => {
                if (!containerRef.current) return;
                const rect = containerRef.current.getBoundingClientRect();
                const x = e.clientX - rect.left - rect.width / 2;
                const y = e.clientY - rect.top - rect.height / 2;
                setMousePos({ x, y });
            }}
        >
            {points.map((p, idx) => {
                // z goes from -radius to +radius
                const scale = (radius + p.z) / (radius * 2); // 0 to 1
                const opacity = 0.3 + scale * 0.7;
                const zIndex = Math.round(scale * 100);
                
                // Base size from 12px to 32px based on weight
                const baseSize = p.value >= 90 ? 32 :
                                 p.value >= 75 ? 26 :
                                 p.value >= 50 ? 20 :
                                 p.value >= 25 ? 16 : 12;
                                 
                // Scale the base size using the 3D perspective
                const fontSize = baseSize * (0.6 + scale * 0.8);
                
                // Colors logic
                const colorClass = p.value >= 80 ? 'text-green-700' :
                                   p.value >= 60 ? 'text-green-600' :
                                   p.value >= 40 ? 'text-green-500' :
                                   p.value >= 20 ? 'text-green-400' : 'text-gray-400';
                
                return (
                    <span 
                        key={idx} 
                        className={`absolute font-bold transition-colors hover:text-green-900 cursor-default ${colorClass}`}
                        style={{
                            transform: `translate(-50%, -50%) translate3d(${p.x}px, ${p.y}px, 0px)`,
                            opacity,
                            zIndex,
                            fontSize: `${fontSize}px`,
                            left: '50%',
                            top: '50%',
                            filter: `blur(${scale < 0.3 ? 1 : 0}px)`
                        }}
                        title={`${p.value} pesquisas`}
                    >
                        {p.text}
                    </span>
                );
            })}
        </div>
    );
}

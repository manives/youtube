import React, { useMemo } from 'react';

/**
 * Reusable Password Strength Indicator Tooltip
 * Based on Hitmaker design.
 */
export default function PasswordStrength({ password = '', visible, position = 'top' }) {
    const checks = useMemo(() => ({
        len: (password || '').length >= 8,
        upper: /[A-Z]/.test(password || ''),
        lower: /[a-z]/.test(password || ''),
        num: /[0-9]/.test(password || ''),
        spec: /[^A-Za-z0-9]/.test(password || ''),
        len12: (password || '').length >= 12,
    }), [password]);

    const score = [checks.len, checks.upper, checks.lower, checks.num, checks.spec].filter(Boolean).length;
    const level = Math.min(Math.max(score - 1, 0), 3);

    const colors = ['#ef4444', '#f97316', '#eab308', '#22c55e'];
    const labels = ['Muito fraca', 'Fraca', 'Moderada', 'Forte'];

    const pwdLen = (password || '').length;
    const activeColor = pwdLen === 0 ? '#9ca3af' : colors[level];
    const activeLabel = pwdLen === 0 ? 'Digite uma senha' : labels[level];

    if (!visible && pwdLen === 0) return null;

    const isBottom = position === 'bottom';

    return (
        <div 
            className={`absolute ${isBottom ? 'top-[calc(100%+12px)]' : 'bottom-[calc(100%+12px)]'} left-0 w-[290px] sm:w-[310px] z-[200] bg-[#fdf8f4] border border-[#f0e0d0] rounded-xl p-3.5 shadow-xl transition-all duration-300 transform ${
                isBottom ? 'origin-top' : 'origin-bottom'
            } ${
                visible 
                    ? 'opacity-100 scale-100 translate-y-0' 
                    : `opacity-0 scale-95 ${isBottom ? '-translate-y-2' : 'translate-y-2'} pointer-events-none`
            }`}
        >
            <div className="text-[11.5px] font-bold mb-2 transition-colors duration-300" style={{ color: activeColor }}>
                {activeLabel}
            </div>
            
            <div className="flex gap-1 mb-2.5">
                {[1, 2, 3, 4].map(i => (
                    <div 
                        key={i}
                        className="flex-1 h-[5px] rounded-full transition-all duration-500"
                        style={{ 
                            background: pwdLen > 0 && i <= (level + 1) ? activeColor : '#e5e7eb' 
                        }}
                    />
                ))}
            </div>

            <div className="grid grid-cols-2 gap-x-4 gap-y-1.5">
                <Criterion label="Mín. 8 caracteres" ok={checks.len} />
                <Criterion label="Letra maiúscula" ok={checks.upper} />
                <Criterion label="Letra minúscula" ok={checks.lower} />
                <Criterion label="Número" ok={checks.num} />
                <Criterion label="Símbolo (!@#...)" ok={checks.spec} />
                <Criterion label="Mín. 12 (ideal)" ok={checks.len12} />
            </div>

            {/* Triangle Arrow */}
            <div className={`absolute ${isBottom ? '-top-1.5 border-l border-t' : '-bottom-1.5 border-r border-b'} left-8 w-3 h-3 bg-[#fdf8f4] border-[#f0e0d0] rotate-45`} />
        </div>
    );
}

function Criterion({ label, ok }) {
    return (
        <div className={`flex items-center gap-1.5 text-[10px] whitespace-nowrap transition-colors duration-300 ${ok ? 'text-green-600' : 'text-slate-400'}`}>
            <i className={`fas ${ok ? 'fa-check-circle' : 'fa-circle-dot'} scale-90`}></i>
            <span className="font-medium">{label}</span>
        </div>
    );
}


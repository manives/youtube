import React, { useState, useEffect, useRef } from 'react';
import '../../css/pro-color-picker.css';

const ProColorPicker = ({ value, onChange, label }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [color, setColor] = useState({ h: 0, s: 100, v: 100, a: 1 });
    const [format, setFormat] = useState('hex');
    const containerRef = useRef(null);
    const satValRef = useRef(null);
    const hueRef = useRef(null);
    const alphaRef = useRef(null);
    const [isDragging, setIsDragging] = useState(false);

    // Initial color setup
    useEffect(() => {
        if (value) {
            const hsv = hexToHsv(value);
            setColor(hsv);
        }
    }, [value]);

    // Close on outside click
    useEffect(() => {
        const handleClickOutside = (e) => {
            if (containerRef.current && !containerRef.current.contains(e.target)) {
                setIsOpen(false);
            }
        };
        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [isOpen]);

    // Converters
    const hexToHsv = (hex) => {
        if (!hex) hex = '#ffffff';
        if (!hex.startsWith('#')) hex = '#' + hex;
        let colorHex = hex.replace('#', '');
        let r, g, b, a = 1;

        if (colorHex.length === 3) {
            r = parseInt(colorHex[0] + colorHex[0], 16);
            g = parseInt(colorHex[1] + colorHex[1], 16);
            b = parseInt(colorHex[2] + colorHex[2], 16);
        } else if (colorHex.length === 6) {
            r = parseInt(colorHex.substring(0, 2), 16);
            g = parseInt(colorHex.substring(2, 4), 16);
            b = parseInt(colorHex.substring(4, 6), 16);
        } else if (colorHex.length === 8) {
            r = parseInt(colorHex.substring(0, 2), 16);
            g = parseInt(colorHex.substring(2, 4), 16);
            b = parseInt(colorHex.substring(4, 6), 16);
            a = parseInt(colorHex.substring(6, 8), 16) / 255;
        } else {
            r = 255; g = 255; b = 255;
        }

        r /= 255; g /= 255; b /= 255;
        const max = Math.max(r, g, b), min = Math.min(r, g, b);
        let h, s, v = max;
        const d = max - min;
        s = max === 0 ? 0 : d / max;
        if (max === min) {
            h = 0;
        } else {
            switch (max) {
                case r: h = (g - b) / d + (g < b ? 6 : 0); break;
                case g: h = (b - r) / d + 2; break;
                case b: h = (r - g) / d + 4; break;
            }
            h /= 6;
        }
        return { h: h * 360, s: s * 100, v: v * 100, a };
    };

    const hsvToRgb = (h, s, v) => {
        h /= 360; s /= 100; v /= 100;
        let r, g, b;
        const i = Math.floor(h * 6);
        const f = h * 6 - i;
        const p = v * (1 - s);
        const q = v * (1 - f * s);
        const t = v * (1 - (1 - f) * s);
        switch (i % 6) {
            case 0: r = v, g = t, b = p; break;
            case 1: r = q, g = v, b = p; break;
            case 2: r = p, g = v, b = t; break;
            case 3: r = p, g = q, b = v; break;
            case 4: r = t, g = p, b = v; break;
            case 5: r = v, g = p, b = q; break;
        }
        return { r: Math.round(r * 255), g: Math.round(g * 255), b: Math.round(b * 255) };
    };

    const rgbToHex = (r, g, b) => {
        return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
    };

    const updateColor = (newValues) => {
        const updated = { ...color, ...newValues };
        setColor(updated);
        
        const rgb = hsvToRgb(updated.h, updated.s, updated.v);
        const hex = rgbToHex(rgb.r, rgb.g, rgb.b);
        const alphaHex = Math.round(updated.a * 255).toString(16).padStart(2, '0');
        
        if (updated.a < 1) {
            onChange(hex + alphaHex);
        } else {
            onChange(hex);
        }
    };

    const handleDrag = (e, type, ref) => {
        if (!ref.current) return;
        const rect = ref.current.getBoundingClientRect();
        let x = ((e.clientX || e.touches?.[0].clientX) - rect.left) / rect.width;
        let y = ((e.clientY || e.touches?.[0].clientY) - rect.top) / rect.height;

        x = Math.max(0, Math.min(1, x));
        y = Math.max(0, Math.min(1, y));

        if (type === 'satVal') {
            updateColor({ s: x * 100, v: (1 - y) * 100 });
        } else if (type === 'hue') {
            updateColor({ h: x * 360 });
        } else if (type === 'alpha') {
            updateColor({ a: x });
        }
    };

    const onMouseDown = (e, type, ref) => {
        setIsDragging(true);
        handleDrag(e, type, ref);
        
        const onMove = (me) => handleDrag(me, type, ref);
        const onUp = () => {
            setIsDragging(false);
            window.removeEventListener('mousemove', onMove);
            window.removeEventListener('mouseup', onUp);
        };
        
        window.addEventListener('mousemove', onMove);
        window.addEventListener('mouseup', onUp);
    };

    const rgb = hsvToRgb(color.h, color.s, color.v);
    const pureHueRgb = hsvToRgb(color.h, 100, 100);
    const hexFull = rgbToHex(rgb.r, rgb.g, rgb.b);

    return (
        <div className="relative" ref={containerRef}>
            {label && <label className="text-[9px] uppercase font-bold text-slate-500 block mb-1">{label}</label>}
            
            <div className="flex gap-2 items-center">
                <button 
                    onClick={() => setIsOpen(!isOpen)}
                    className="w-10 h-10 rounded-lg shadow-sm border border-white/20 transition-transform active:scale-90"
                    style={{ backgroundColor: value || '#ffffff' }}
                />
                <input 
                    type="text" 
                    value={value?.toUpperCase() || ''} 
                    onChange={(e) => onChange(e.target.value)}
                    className="flex-1 bg-slate-800 border-none text-[10px] p-2 rounded h-10 text-white font-mono"
                    placeholder="#HEX"
                />
            </div>

            {isOpen && (
                <div className="pro-color-picker absolute top-full left-0 mt-2 z-[600]">
                    <div 
                        className="pro-cp-sat-val" 
                        ref={satValRef}
                        onMouseDown={(e) => onMouseDown(e, 'satVal', satValRef)}
                        style={{ backgroundColor: `rgb(${pureHueRgb.r}, ${pureHueRgb.g}, ${pureHueRgb.b})` }}
                    >
                        <div className="pro-cp-sat-val-white"></div>
                        <div className="pro-cp-sat-val-black"></div>
                        <div 
                            className="pro-cp-sat-val-cursor" 
                            style={{ left: `${color.s}%`, top: `${100 - color.v}%` }}
                        ></div>
                    </div>

                    <div className="pro-cp-controls">
                        {window.EyeDropper && (
                            <button 
                                className="pro-cp-eye-dropper"
                                onClick={async () => {
                                    const dropper = new window.EyeDropper();
                                    try {
                                        const result = await dropper.open();
                                        const hsv = hexToHsv(result.sRGBHex);
                                        updateColor(hsv);
                                    } catch (e) {}
                                }}
                                title="Selecionar cor da tela"
                            >
                                <i className="fas fa-eye-dropper"></i>
                            </button>
                        )}
                        <div className="pro-cp-sliders">
                            <div 
                                className="pro-cp-slider-container pro-cp-hue-slider" 
                                ref={hueRef}
                                onMouseDown={(e) => onMouseDown(e, 'hue', hueRef)}
                            >
                                <div className="pro-cp-slider-cursor" style={{ left: `${(color.h / 360) * 100}%` }}></div>
                            </div>
                            <div 
                                className="pro-cp-slider-container pro-cp-alpha-slider" 
                                ref={alphaRef}
                                onMouseDown={(e) => onMouseDown(e, 'alpha', alphaRef)}
                            >
                                <div 
                                    className="pro-cp-alpha-slider-inner" 
                                    style={{ background: `linear-gradient(to right, transparent, ${hexFull})` }}
                                ></div>
                                <div className="pro-cp-slider-cursor" style={{ left: `${color.a * 100}%` }}></div>
                            </div>
                        </div>
                    </div>

                    <div className="pro-cp-inputs">
                        <div className="pro-cp-format-group">
                            <select 
                                className="pro-cp-format-select" 
                                value={format} 
                                onChange={(e) => setFormat(e.target.value)}
                            >
                                <option value="hex">Hex</option>
                                <option value="rgba">RGBA</option>
                            </select>
                            <div className="pro-cp-hex-input">
                                {format === 'rgba' ? `${rgb.r}, ${rgb.g}, ${rgb.b}` : hexFull.substring(1).toUpperCase()}
                            </div>
                        </div>
                        <div className="pro-cp-alpha-group">
                            <div className="pro-cp-alpha-input">{Math.round(color.a * 100)}</div>
                            <span className="pro-cp-alpha-label">%</span>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ProColorPicker;

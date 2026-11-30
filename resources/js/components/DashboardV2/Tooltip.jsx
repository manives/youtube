import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';

export default function Tooltip({ children, text, enabled = true }) {
    const [show, setShow] = useState(false);
    const [coords, setCoords] = useState({ top: 0, left: 0 });
    const triggerRef = useRef(null);

    const updateCoords = () => {
        if (triggerRef.current) {
            const rect = triggerRef.current.getBoundingClientRect();
            setCoords({
                top: rect.top + rect.height / 2,
                left: rect.right + 12
            });
        }
    };

    useEffect(() => {
        if (show) {
            updateCoords();
            window.addEventListener('scroll', updateCoords, true);
            window.addEventListener('resize', updateCoords);
        }
        return () => {
            window.removeEventListener('scroll', updateCoords, true);
            window.removeEventListener('resize', updateCoords);
        };
    }, [show]);

    if (!enabled) return children;

    return (
        <div 
            ref={triggerRef}
            onMouseEnter={() => setShow(true)}
            onMouseLeave={() => setShow(false)}
            className="w-full flex justify-center"
        >
            {children}
            {show && createPortal(
                <AnimatePresence>
                    <motion.div
                        initial={{ opacity: 0, x: -10, y: '-50%' }}
                        animate={{ opacity: 1, x: 0, y: '-50%' }}
                        exit={{ opacity: 0, x: -10, y: '-50%' }}
                        className="fixed z-[9999] pointer-events-none"
                        style={{ 
                            top: coords.top, 
                            left: coords.left
                        }}
                    >
                        <div className="px-3 py-2 bg-slate-900/95 backdrop-blur-md text-white text-[10px] font-black uppercase tracking-[0.2em] rounded-xl shadow-2xl border border-white/10 flex items-center gap-2 whitespace-nowrap">
                            <div className="w-1.5 h-1.5 rounded-full bg-indigo-500"></div>
                            {text}
                            {/* Arrow */}
                            <div className="absolute top-1/2 -left-1 -translate-y-1/2 border-y-[5px] border-y-transparent border-r-[5px] border-r-slate-900/95"></div>
                        </div>
                    </motion.div>
                </AnimatePresence>,
                document.body
            )}
        </div>
    );
}

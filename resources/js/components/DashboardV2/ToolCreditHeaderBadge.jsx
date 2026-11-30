import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { Coins, Receipt } from 'lucide-react';

export default function ToolCreditHeaderBadge({ toolSlug }) {
    if (!toolSlug) return null;

    const [credits, setCredits] = useState(null);
    const [toolInfo, setToolInfo] = useState(null);
    const [loading, setLoading] = useState(true);

    const fetchToolCredits = useCallback(async () => {
        try {
            const res = await axios.get(`/api/tool-credits/${toolSlug}`);
            if (res.data?.success) {
                setCredits(res.data.data.credits);
                setToolInfo(res.data.data.feature);
            }
        } catch (error) {
            console.error('Erro ao buscar créditos da ferramenta:', error);
        } finally {
            setLoading(false);
        }
    }, [toolSlug]);

    useEffect(() => {
        fetchToolCredits();

        const handleCreditsUpdated = (e) => {
            if (!e.detail?.slug || e.detail.slug === toolSlug) {
                if (typeof e.detail?.credits === 'number') {
                    setCredits(e.detail.credits);
                } else {
                    fetchToolCredits();
                }
            }
        };

        window.addEventListener('toolCreditsUpdated', handleCreditsUpdated);

        return () => {
            window.removeEventListener('toolCreditsUpdated', handleCreditsUpdated);
        };
    }, [toolSlug, fetchToolCredits]);

    const handleOpenStatement = () => {
        window.dispatchEvent(new CustomEvent('openToolCreditsModal', {
            detail: {
                slug: toolSlug,
                mode: 'statement',
                viewMode: 'statement',
                feature: toolInfo,
            }
        }));
    };

    const displayCredits = credits !== null ? credits : '—';

    return (
        <div className="inline-flex items-center gap-2 align-middle ml-2 sm:ml-3">
            {/* BADGE SINALIZANDO QUANTIDADE DE CRÉDITOS DISPONÍVEIS */}
            <div 
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-amber-500/10 via-amber-500/20 to-orange-500/10 text-amber-900 border border-amber-300/70 shadow-xs text-xs sm:text-sm font-black tracking-tight"
                title={`Quantidade de créditos disponíveis para ${toolInfo?.name || 'esta ferramenta'}`}
            >
                <Coins className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-500 shrink-0" />
                <span>
                    {displayCredits} {displayCredits === 1 ? 'crédito' : 'créditos'}
                </span>
            </div>

            {/* BOTÃO EXTRATO COM ÍCONE DE EXTRATO - Dispara abertura centralizada no ToolCreditsModal */}
            <button
                type="button"
                onClick={handleOpenStatement}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white hover:bg-indigo-50 text-indigo-700 hover:text-indigo-800 border border-indigo-200/90 hover:border-indigo-300 shadow-xs hover:shadow-sm text-xs sm:text-sm font-bold transition-all cursor-pointer active:scale-95"
                title="Acompanhar extrato de interações e saldo da ferramenta"
            >
                <Receipt className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                <span>Extrato</span>
            </button>
        </div>
    );
}

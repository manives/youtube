import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { router } from '@inertiajs/react';

/**
 * UserBalance Component
 * Independent component that manages and displays the user's credit balance.
 * Listens for 'creditsUpdated' global event to refresh data proactively.
 */
export default function UserBalance() {
    const [credits, setCredits] = useState(null);
    const [loading, setLoading] = useState(false);

    const fetchBalance = async () => {
        setLoading(true);
        try {
            const res = await axios.get('/credits/balance');
            if (res.data.success) {
                setCredits(res.data.credits);
            }
        } catch (error) {
            // Se for 403 (e-mail pendente de validação) ou 401 (sessão), ignora silenciosamente
            if (error?.response?.status !== 403 && error?.response?.status !== 401) {
                console.error('Failed to fetch balance:', error);
            }
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        // Initial fetch
        fetchBalance();

        // 1. Ouvinte para eventos manuais (despachados via CustomEvent)
        const handleUpdate = (e) => {
            console.log('[UserBalance] Syncing balance due to manual creditsUpdated event...', e?.detail);
            if (e && e.detail && typeof e.detail.credits !== 'undefined' && e.detail.credits !== null) {
                setCredits(Number(e.detail.credits));
            }
            fetchBalance();
        };

        // 2. Ouvinte para eventos do Inertia (navegação ou formulários finalizados)
        // Isso garante que após qualquer POST/PUT bem sucedido o saldo seja conferido
        const unbindInertiaListener = router.on('finish', () => {
            console.log('[UserBalance] Syncing balance due to Inertia action finish...');
            fetchBalance();
        });

        window.addEventListener('creditsUpdated', handleUpdate);
        
        return () => {
            window.removeEventListener('creditsUpdated', handleUpdate);
            unbindInertiaListener();
        };
    }, []);


    // Skeleton loading while first fetch is in progress
    if (credits === null && loading) {
        return (
            <div className="flex items-center gap-2 bg-slate-50 px-3 py-1.5 rounded-full border border-slate-200/40 shadow-sm">
                <i className="fas fa-coins text-amber-500/50 animate-pulse"></i>
                <div className="h-4 w-6 bg-slate-200 rounded animate-pulse"></div>
            </div>
        );
    }

    return (
        <button 
            type="button"
            id="user-balance-top"
            onClick={() => window.dispatchEvent(new CustomEvent('openToolCreditsModal'))} 
            className={`flex items-center gap-2 bg-slate-50 px-3 py-1.5 rounded-full border border-slate-200/60 shadow-sm cursor-pointer hover:bg-amber-50 transition-all group ${loading ? 'opacity-70' : ''}`} 
            title="Ver saldo de créditos por ferramenta"
        >
            <i className={`fas fa-coins text-amber-500 transition-transform group-hover:scale-110 ${loading ? 'animate-spin' : ''}`}></i>
            <span className="font-bold text-slate-700 tabular-nums">
                {credits ?? 0}
            </span>
            {loading && (
                <div className="absolute -top-1 -right-1 w-2 h-2 bg-indigo-500 rounded-full border border-white"></div>
            )}
        </button>
    );
}

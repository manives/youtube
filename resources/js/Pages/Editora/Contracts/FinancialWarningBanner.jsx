import React from 'react';
import { AlertTriangle, DollarSign, Info, ShieldAlert } from 'lucide-react';

const FinancialWarningBanner = ({ compact = false }) => {
    if (compact) {
        return (
            <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-200/80 text-amber-900 text-xs">
                <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
                <p>
                    <strong>Atenção às regras financeiras:</strong> Não insira valores monetários fixos no template. Os valores e repasses são gerados dinamicamente pelo sistema financeiro.
                </p>
            </div>
        );
    }

    return (
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-amber-500/10 via-amber-400/5 to-transparent border border-amber-300/80 p-5 mb-8 shadow-sm">
            <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center flex-shrink-0 shadow-md shadow-amber-500/25">
                    <AlertTriangle className="w-5 h-5" />
                </div>
                <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                        <h4 className="font-bold text-amber-950 text-sm tracking-tight">
                            Importante: Não insira valores monetários fixos no template
                        </h4>
                        <span className="text-[10px] font-black uppercase tracking-wider bg-amber-200 text-amber-900 px-2 py-0.5 rounded-full">
                            Regra da Plataforma
                        </span>
                    </div>
                    <p className="text-xs text-amber-900/90 leading-relaxed">
                        Os valores de licenciamento, repasses, adiantamentos e splits percentuais <strong>NÃO</strong> devem ser digitados de forma estática no texto do contrato. Todos os cálculos financeiros, splits de pagamento e comprovantes são gerados e exibidos de forma dinâmica através do <strong>sistema financeiro integrado da plataforma</strong>, assegurando a validade jurídica, tributária e contábil das transações.
                    </p>
                </div>
            </div>
        </div>
    );
};

export default FinancialWarningBanner;

import React, { useState } from 'react';
import Swal from 'sweetalert2';
import ModalHeader from '@/components/ModalHeader';

/**
 * Gera a mensagem de cobrança personalizada para o parceiro.
 */
export function generatePendencyMessage(partnerName, musicTitle, issues = []) {
    const pName = partnerName?.trim() || 'Parceiro';
    const mTitle = musicTitle?.trim() || 'nossa música';
    const issuesList = issues.length > 0
        ? `\n📌 Pendência(s) identificada(s):\n• ${issues.join('\n• ')}\n`
        : '';
    const loginUrl = typeof window !== 'undefined' ? `${window.location.origin}/login` : 'https://compositor.top/login';

    return `Olá, ${pName}! 👋🎶

Nossa música "${mTitle}" já está cadastrada na plataforma Compositor.top.

Para que a nossa música possa ser liberada e exibida na Vitrine Virtual para audição e venda de licenciamento para artistas, todos os compositores da obra precisam estar com o cadastro completo e com o Mandato de Autorização assinado na plataforma.${issuesList}
Por favor, acesse seu painel na plataforma o quanto antes para regularizar sua situação e assinar o mandato de autorização:
👉 ${loginUrl}

Assim a nossa música fica 100% liberada para venda e começamos a lucrar juntos! 🎼💵🤝`;
}

export default function CadastralPendenciesModal({
    isOpen,
    onClose,
    musicTitle,
    pendingPartners = []
}) {
    const [copiedIndex, setCopiedIndex] = useState(null);

    if (!isOpen) return null;

    const title = musicTitle?.trim() || 'nossa música';

    const handleShareOrCopy = async (partner, index) => {
        const text = generatePendencyMessage(partner.name, title, partner.issues || []);
        const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || window.innerWidth < 768;

        if (isMobile && navigator.share) {
            try {
                await navigator.share({
                    title: `Pendência cadastral em ${title}`,
                    text: text,
                });
                return;
            } catch (e) {
                if (e.name === 'AbortError') return;
            }
        }

        // WhatsApp direto se tiver telefone limpo
        if (partner.phone) {
            const cleanPhone = String(partner.phone).replace(/\D/g, '');
            if (cleanPhone.length >= 10) {
                const encodedText = encodeURIComponent(text);
                window.open(`https://api.whatsapp.com/send?phone=55${cleanPhone}&text=${encodedText}`, '_blank');
                return;
            }
        }

        // Fallback: Copiar para área de transferência
        try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                await navigator.clipboard.writeText(text);
            } else {
                const textArea = document.createElement('textarea');
                textArea.value = text;
                document.body.appendChild(textArea);
                textArea.select();
                document.execCommand('copy');
                document.body.removeChild(textArea);
            }

            setCopiedIndex(index);
            setTimeout(() => setCopiedIndex(null), 3000);

            Swal.fire({
                icon: 'success',
                title: 'Mensagem Copiada!',
                text: `A mensagem para ${partner.name} foi copiada para sua área de transferência. Envie para o parceiro no WhatsApp!`,
                confirmButtonText: 'Entendido',
                confirmButtonColor: '#4f3af6',
                timer: 4000,
                timerProgressBar: true,
                customClass: {
                    popup: 'rounded-[32px] p-8',
                    confirmButton: 'rounded-2xl font-black px-6 py-3 shadow-lg shadow-indigo-600/20'
                }
            });
        } catch (err) {
            console.error('Erro ao copiar texto:', err);
        }
    };

    return (
        <div className="fixed inset-0 z-[999] flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-md animate-in fade-in duration-300">
            <div className="bg-white w-full max-w-2xl rounded-[40px] shadow-2xl overflow-hidden border border-slate-100 flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-200">
                {/* Header */}
                <ModalHeader
                    title="Pendências Cadastrais da Obra"
                    subtitle={`Obra: "${title}"`}
                    icon="fas fa-user-clock"
                    onClose={onClose}
                    roundedTop="rounded-t-[40px]"
                />

                {/* Body */}
                <div className="p-6 md:p-8 overflow-y-auto space-y-6">
                    {/* Alerta Informativo */}
                    <div className="p-4 md:p-5 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-4">
                        <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0 mt-0.5">
                            <i className="fas fa-exclamation-triangle text-lg"></i>
                        </div>
                        <div className="text-xs md:text-sm text-amber-900 font-medium leading-relaxed">
                            <strong className="block font-black text-amber-950 text-sm mb-1 uppercase tracking-wide">
                                Música Bloqueada na Vitrine Virtual
                            </strong>
                            Para que esta obra seja exibida e liberada para comercialização, <span className="font-bold">todos os compositores</span> devem estar devidamente cadastrados com dados completos e com o <span className="font-bold">Mandato de Autorização assinado</span>.
                        </div>
                    </div>

                    {/* Lista de Parceiros com Pendências */}
                    <div className="space-y-4">
                        <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest px-1">
                            Parceiros com Pendências ({pendingPartners.length})
                        </h4>

                        {pendingPartners.map((partner, index) => (
                            <div
                                key={partner.id || index}
                                className="p-5 rounded-3xl bg-slate-50 border border-slate-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 hover:border-slate-200 transition-all"
                            >
                                <div className="space-y-2">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-black text-sm shrink-0">
                                            <i className="fas fa-user"></i>
                                        </div>
                                        <div>
                                            <h5 className="font-black text-slate-800 text-base">
                                                {partner.name}
                                            </h5>
                                            <p className="text-xs text-slate-400 font-medium">
                                                {partner.is_registered ? (partner.email || 'Usuário Cadastrado') : 'Não cadastrado na plataforma'}
                                            </p>
                                        </div>
                                    </div>

                                    {/* Badges de Pendência */}
                                    <div className="flex flex-wrap gap-1.5 pt-1">
                                        {partner.issues && partner.issues.map((issue, i) => (
                                            <span
                                                key={i}
                                                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-rose-50 text-rose-700 border border-rose-200/60"
                                            >
                                                <i className="fas fa-times-circle text-rose-500"></i>
                                                {issue}
                                            </span>
                                        ))}
                                    </div>
                                </div>

                                {/* Botão de Cobrança */}
                                <button
                                    type="button"
                                    onClick={() => handleShareOrCopy(partner, index)}
                                    className="w-full sm:w-auto px-4 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-600 active:scale-95 text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 transition-all shrink-0"
                                >
                                    <i className="fab fa-whatsapp text-sm"></i>
                                    <span>
                                        {copiedIndex === index ? 'Copiado!' : 'Cobrar Parceiro'}
                                    </span>
                                </button>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Footer */}
                <div className="p-6 border-t border-slate-100 bg-slate-50/50 flex justify-end gap-3 rounded-b-[40px]">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-6 py-3 rounded-2xl bg-slate-200 hover:bg-slate-300 text-slate-700 font-black text-xs uppercase tracking-wider transition-all"
                    >
                        Fechar
                    </button>
                </div>
            </div>
        </div>
    );
}

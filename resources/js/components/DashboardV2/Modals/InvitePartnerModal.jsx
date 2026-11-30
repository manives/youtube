import React, { useState } from 'react';
import Swal from 'sweetalert2';
import ModalHeader from '@/components/ModalHeader';

/**
 * Converte a lista de compositores para um array de nomes não cadastrados.
 */
export function getUnregisteredComposers(composers, currentUserId) {
    if (!composers) return [];

    let list = composers;
    if (typeof composers === 'string') {
        try {
            list = JSON.parse(composers);
        } catch (_) {
            return [];
        }
    }

    if (!Array.isArray(list)) return [];

    return list.filter(c => {
        if (!c) return false;

        // Se for uma string simples (ex: digitada manualmente sem id)
        if (typeof c === 'string') return true;

        // Se for objeto: extrai o id (pode vir como número ou string do JSON)
        const rawId = c.id ?? c.user_id ?? null;
        const composerId = rawId !== null && rawId !== undefined ? parseInt(rawId, 10) : null;

        // Ignora o próprio usuário logado
        const isSelf = currentUserId && composerId && composerId === parseInt(currentUserId, 10);
        if (isSelf) return false;

        // Se explicitamente marcado como não cadastrado pelo backend
        if (c.is_registered === false) return true;

        // Tem id numérico válido (> 0) → está cadastrado
        const hasValidId = Number.isInteger(composerId) && composerId > 0;
        return !hasValidId;
    });
}

/**
 * Gera o texto exato do convite aprimorado para envio via WhatsApp ou cópia.
 */
export function generateInviteText(musicTitle) {
    const title = musicTitle?.trim() || 'nossa música';
    const registerUrl = typeof window !== 'undefined' ? `${window.location.origin}/login?tab=register` : 'https://compositor.top/login?tab=register';

    return `Olá, parceiro(a)! 👋😊

Tô tentando cadastrar a nossa música "${title}" na Compositor.top 🎶.
Consigo fazer o cadastro da música, mas ela só ficará disponível para venda quando todos os compositores estiverem devidamente cadastrados na plataforma. ✅
O mais legal é que todo o processo é automatizado 🤖: desde a audição 👂, passando pelo licenciamento 📄, até a geração dos contratos ✍️. A gente só precisa cadastrar as nossas músicas 🎵 e deixar que a plataforma faça o restante.
E tem mais! 🚀 A plataforma ainda possui uma mecânica de negócios para atuar com promoters, que trabalham divulgando e vendendo nossas músicas. A gente 💰ganha toda vez que uma música da gente entra em uma audição na plataforma. E sem contar que a gente tem um escritório virtual completo para acompanhar toda a nossa carreira. E ainda tem mais uma super novidade que é, podemos estar indicando promoters e eles ficam vinculados a nós e por 1 ano tudo que eles venderem, a gente além do direito autoral do licenciamento a gente ainda ganha em cima de tudo que eles venderem.
🎯 Achei a ideia sensacional! E o melhor de tudo isso, inteiramente gratuito. Eu já tô levando todas as minhas músicas pra lá!

Então, faz teu cadastro rapidinho 👇
👉 ${registerUrl} 
Assim a gente libera a música para venda e começa a transformar nosso sonho em renda! 🎼💵🤝`;
}

export default function InvitePartnerModal({
    isOpen,
    onClose,
    musicTitle,
    unregisteredComposers = [],
    onContinue = null
}) {
    const [copied, setCopied] = useState(false);

    if (!isOpen) return null;

    const title = musicTitle?.trim() || 'nossa música';
    const inviteText = generateInviteText(title);
    const registerUrl = typeof window !== 'undefined' ? `${window.location.origin}/login?tab=register` : 'https://compositor.top/login?tab=register';

    const handleShareOrCopy = async () => {
        const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || window.innerWidth < 768;

        if (isMobile && navigator.share) {
            try {
                await navigator.share({
                    title: `Convite para cadastrar ${title}`,
                    text: inviteText,
                    url: registerUrl,
                });
                return;
            } catch (e) {
                if (e.name === 'AbortError') return;
            }
        }

        // Desktop ou Fallback: Copiar o texto integral com link para área de transferência
        try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                await navigator.clipboard.writeText(inviteText);
            } else {
                const textArea = document.createElement("textarea");
                textArea.value = inviteText;
                document.body.appendChild(textArea);
                textArea.select();
                document.execCommand('copy');
                document.body.removeChild(textArea);
            }

            setCopied(true);
            setTimeout(() => setCopied(false), 3000);

            // Garanter z-index acima do backdrop do modal
            Swal.fire({
                toast: true,
                position: 'top-end',
                icon: 'success',
                title: 'Convite copiado com sucesso!',
                text: 'Cole e envie para os parceiros da música.',
                showConfirmButton: false,
                timer: 3500,
                timerProgressBar: true,
                customClass: {
                    container: '!z-[100000]'
                }
            });
        } catch (err) {
            console.error('Erro ao copiar convite:', err);
        }
    };

    return (
        <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
            <style>{`
                .swal2-container {
                    z-index: 100000 !important;
                }
            `}</style>
            <div 
                className="bg-white rounded-[36px] max-w-lg w-full shadow-2xl relative overflow-hidden border border-slate-100 max-h-[90vh] flex flex-col animate-in zoom-in-95 duration-300"
                onClick={(e) => e.stopPropagation()}
            >
                <ModalHeader
                    title="Parceiros Não Cadastrados"
                    subtitle="Notifique e envie o link de cadastro para os parceiros da obra."
                    icon="fas fa-user-plus"
                    iconBgColor="bg-amber-50"
                    iconTextColor="text-amber-600"
                    iconBorderColor="border-amber-100/60"
                    onClose={onClose}
                    roundedTop="rounded-t-[36px]"
                />

                {/* Conteúdo com Scroll */}
                <div className="flex-1 overflow-y-auto custom-scrollbar my-5 space-y-5 pr-1 px-7">
                    {/* Aviso */}
                    <div className="bg-amber-50/70 p-4 rounded-2xl border border-amber-100 text-xs text-amber-900/80 leading-relaxed font-medium">
                        <p className="font-bold text-amber-900 mb-1 flex items-center gap-2">
                            <i className="fas fa-exclamation-triangle text-amber-500"></i>
                            Atenção ao Cadastrar:
                        </p>
                        Identificamos que a música <span className="font-black text-amber-950">"{title}"</span> tem parceiro(s) que ainda não possuem cadastro na <strong>compositor.top</strong>. A obra poderá ser cadastrada, mas <span className="font-black underline">não ficará disponível para venda</span> enquanto todos os compositores não estiverem devidamente cadastrados.
                    </div>

                    {/* Lista de Parceiros Não Cadastrados */}
                    {unregisteredComposers.length > 0 && (
                        <div>
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Compositores Pendentes:</span>
                            <div className="flex flex-wrap gap-2">
                                {unregisteredComposers.map((comp, idx) => {
                                    const compName = typeof comp === 'string' ? comp : (comp.name || 'Compositor Sem Nome');
                                    return (
                                        <span 
                                            key={idx} 
                                            className="px-3.5 py-1.5 bg-rose-50 text-rose-700 font-black text-xs rounded-full border border-rose-100 flex items-center gap-1.5 shadow-sm"
                                        >
                                            <i className="fas fa-user-slash text-[10px] text-rose-400"></i>
                                            {compName}
                                        </span>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {/* Caixa de Texto do Convite */}
                    <div>
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Texto do Convite (WhatsApp):</span>
                            {copied && (
                                <span className="text-[10px] font-black text-emerald-600 uppercase tracking-widest flex items-center gap-1 animate-pulse">
                                    <i className="fas fa-check"></i> Copiado!
                                </span>
                            )}
                        </div>
                        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 font-sans text-xs text-slate-700 leading-relaxed whitespace-pre-wrap select-all relative group">
                            {inviteText}
                        </div>
                    </div>
                </div>

                {/* Footer / Botões */}
                <div className="px-7 pb-7 pt-4 border-t border-slate-100 flex flex-col gap-3 shrink-0">
                    {/* Botão Convidar Parceiro (Share/WhatsApp/Clipboard) */}
                    <button
                        type="button"
                        onClick={handleShareOrCopy}
                        className="w-full py-4 rounded-2xl bg-emerald-500 hover:bg-emerald-600 active:scale-[0.98] text-white font-black text-xs uppercase tracking-widest shadow-xl shadow-emerald-100 transition-all flex items-center justify-center gap-2 cursor-pointer"
                    >
                        <i className="fab fa-whatsapp text-lg"></i>
                        <span>Convidar Parceiro</span>
                    </button>

                    {onContinue ? (
                        <button
                            type="button"
                            onClick={() => {
                                onClose();
                                onContinue();
                            }}
                            className="w-full py-3.5 rounded-2xl bg-slate-900 hover:bg-black active:scale-[0.98] text-white font-black text-xs uppercase tracking-widest transition-all cursor-pointer flex items-center justify-center gap-2"
                        >
                            <span>Continuar para os Áudios</span>
                            <i className="fas fa-arrow-right text-[10px]"></i>
                        </button>
                    ) : (
                        <button
                            type="button"
                            onClick={onClose}
                            className="w-full py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-xs transition-all cursor-pointer"
                        >
                            Fechar
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}

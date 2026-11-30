import React, { useState, useEffect } from 'react';

/**
 * Modal de Inconsistência de Dados e Abertura de Chamado no Helpdesk (Pré-cadastro)
 */
export default function InconsistencySupportModal({
    isOpen,
    onClose,
    userName = '',
    userCpf = '',
    userEmail = '',
}) {
    const [view, setView] = useState('alert'); // 'alert' | 'ticket' | 'success'
    
    // Formulário do Chamado
    const [subject, setSubject] = useState('Equívoco na validação de CPF e Nome no cadastro');
    const [name, setName] = useState('');
    const [cpf, setCpf] = useState('');
    const [email, setEmail] = useState('');
    const [message, setMessage] = useState('');

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errors, setErrors] = useState({});
    const [ticketCode, setTicketCode] = useState('');

    // Sincroniza dados sempre que o modal abre
    useEffect(() => {
        if (isOpen) {
            setView('alert');
            setErrors({});
            setName(userName);
            setCpf(userCpf);
            setEmail(userEmail || '');
            setSubject('Equívoco na validação de CPF e Nome no cadastro');
            setMessage(
                `Olá, ao tentar realizar meu cadastro informando o nome "${userName}" e o CPF "${userCpf}", o sistema apontou inconsistência nos dados.\n\nAcredito que se trata de um equívoco de validação das informações e solicito a tratativa da equipe de especialistas para liberação do meu cadastro.`
            );
        }
    }, [isOpen, userName, userCpf, userEmail]);

    if (!isOpen) return null;

    const handleSubmitTicket = async (e) => {
        if (e) e.preventDefault();
        
        const newErrors = {};
        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            newErrors.email = 'Informe um e-mail válido para que possamos responder.';
        }
        if (!message || message.trim().length < 5) {
            newErrors.message = 'A mensagem deve conter no mínimo 5 caracteres.';
        }

        if (Object.keys(newErrors).length > 0) {
            setErrors(newErrors);
            return;
        }

        setErrors({});
        setIsSubmitting(true);

        try {
            const ticketUrl = (typeof window.route === 'function' && window.route().has?.('hitmaker.dev.support-ticket'))
                ? window.route('hitmaker.dev.support-ticket')
                : '/auth/support-ticket';

            const response = await window.axios.post(ticketUrl, {
                subject,
                name,
                cpf,
                email,
                message,
            }, {
                headers: {
                    'X-Requested-With': 'XMLHttpRequest',
                    'Accept': 'application/json',
                }
            });

            setIsSubmitting(false);
            setTicketCode(response.data?.ticket_code || `#${response.data?.ticket_id || '---'}`);
            setView('success');
        } catch (err) {
            setIsSubmitting(false);
            const errData = err.response?.data;
            const msg = errData?.message || errData?.errors?.email?.[0] || 'Ocorreu um erro ao abrir seu chamado. Tente novamente.';
            setErrors({ general: msg });
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
            <div 
                className="bg-white rounded-3xl shadow-2xl border border-slate-100 max-w-lg w-full overflow-hidden transition-all transform animate-in zoom-in-95 duration-200"
                onClick={e => e.stopPropagation()}
            >
                {/* ────────────────────────────────────────────────────────
                    1. VISUALIZAÇÃO: ALERTA DE INCONSISTÊNCIA
                   ──────────────────────────────────────────────────────── */}
                {view === 'alert' && (
                    <div className="p-6 md:p-8 flex flex-col items-center text-center">
                        {/* Ícone de Alerta */}
                        <div className="w-16 h-16 rounded-2xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-500 text-2xl mb-4 shadow-xs">
                            <i className="fas fa-triangle-exclamation"></i>
                        </div>

                        <h3 className="text-xl md:text-2xl font-bold text-slate-800 leading-tight">
                            Inconsistência nos Dados
                        </h3>

                        <div className="mt-3 space-y-3 text-slate-600 text-[14px] leading-relaxed">
                            <p className="font-semibold text-rose-600 bg-rose-50/70 p-3 rounded-xl border border-rose-100">
                                Existe inconsistência nos dados e por esse motivo o cadastro não poderá seguir para as próximas fases.
                            </p>

                            <p className="text-slate-500 font-normal">
                                Se você acredita que foi um equívoco de validação das informações abra um chamado para <strong className="text-slate-700">contato@compositor.top</strong> informando o ocorrido. Que nosso time de especialistas irão dar tratativa.
                            </p>
                        </div>

                        {/* Dados Preenchidos para Conferência */}
                        <div className="w-full bg-slate-50 border border-slate-200/70 rounded-2xl p-4 mt-5 text-left text-xs space-y-1.5">
                            <div className="flex justify-between">
                                <span className="text-slate-400 font-medium">Nome informado:</span>
                                <span className="text-slate-700 font-bold">{userName || '---'}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-slate-400 font-medium">CPF informado:</span>
                                <span className="text-slate-700 font-bold">{userCpf || '---'}</span>
                            </div>
                        </div>

                        {/* Ações */}
                        <div className="w-full mt-6 space-y-2.5">
                            <button
                                type="button"
                                onClick={() => setView('ticket')}
                                className="w-full h-[50px] rounded-full bg-gradient-to-r from-[#6019ea] to-[#7c3aed] text-white font-bold text-[15px] shadow-md shadow-purple-600/25 hover:shadow-lg hover:shadow-purple-600/35 active:scale-98 transition-all flex items-center justify-center gap-2 cursor-pointer"
                            >
                                <i className="fas fa-headset text-sm"></i>
                                <span>Abrir chamado</span>
                            </button>

                            <button
                                type="button"
                                onClick={onClose}
                                className="w-full h-[46px] rounded-full border border-slate-200 text-slate-600 hover:bg-slate-50 font-bold text-[14px] transition-all cursor-pointer"
                            >
                                Revisar dados digitados
                            </button>
                        </div>
                    </div>
                )}

                {/* ────────────────────────────────────────────────────────
                    2. VISUALIZAÇÃO: FORMULÁRIO DO HELPDESK (ABRIR CHAMADO)
                   ──────────────────────────────────────────────────────── */}
                {view === 'ticket' && (
                    <form onSubmit={handleSubmitTicket} className="p-6 md:p-8 flex flex-col">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-5">
                            <div>
                                <h3 className="text-lg md:text-xl font-bold text-slate-800">
                                    Abrir Chamado de Suporte
                                </h3>
                                <p className="text-xs text-slate-400 mt-0.5">
                                    Nossa equipe analisará o caso e entrará em contato.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setView('alert')}
                                className="w-8 h-8 rounded-full bg-slate-100 text-slate-400 hover:text-slate-600 flex items-center justify-center transition-colors"
                            >
                                <i className="fas fa-arrow-left text-xs"></i>
                            </button>
                        </div>

                        {errors.general && (
                            <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-600 text-xs font-semibold">
                                {errors.general}
                            </div>
                        )}

                        <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-1">
                            {/* Motivo (Preenchido) */}
                            <div>
                                <label className="block text-xs font-bold uppercase text-slate-400 tracking-wider mb-1.5">
                                    Motivo do Atendimento
                                </label>
                                <input
                                    type="text"
                                    value={subject}
                                    onChange={e => setSubject(e.target.value)}
                                    className="w-full h-11 px-4 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-700 outline-none focus:border-[#7c3aed]"
                                />
                            </div>

                            {/* Nome Completo (Preenchido) */}
                            <div>
                                <label className="block text-xs font-bold uppercase text-slate-400 tracking-wider mb-1.5">
                                    Nome Completo
                                </label>
                                <div className="relative">
                                    <input
                                        type="text"
                                        value={name}
                                        onChange={e => setName(e.target.value)}
                                        className="w-full h-11 px-4 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-700 outline-none focus:border-[#7c3aed]"
                                    />
                                    <i className="fas fa-lock absolute right-4 top-1/2 -translate-y-1/2 text-slate-300 text-xs"></i>
                                </div>
                            </div>

                            {/* CPF (Preenchido) */}
                            <div>
                                <label className="block text-xs font-bold uppercase text-slate-400 tracking-wider mb-1.5">
                                    CPF
                                </label>
                                <div className="relative">
                                    <input
                                        type="text"
                                        value={cpf}
                                        readOnly
                                        className="w-full h-11 px-4 bg-slate-100 border border-slate-200 rounded-xl text-sm font-semibold text-slate-600 cursor-not-allowed outline-none"
                                    />
                                    <i className="fas fa-lock absolute right-4 top-1/2 -translate-y-1/2 text-slate-300 text-xs"></i>
                                </div>
                            </div>

                            {/* E-mail para Resposta (Campo Adicionado para Resposta) */}
                            <div>
                                <label className="block text-xs font-bold uppercase text-slate-400 tracking-wider mb-1.5">
                                    E-mail para Resposta <span className="text-rose-500">*</span>
                                </label>
                                <div className="relative">
                                    <i className="fas fa-envelope absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-sm pointer-events-none"></i>
                                    <input
                                        type="email"
                                        value={email}
                                        onChange={e => {
                                            setErrors(prev => ({ ...prev, email: null }));
                                            setEmail(e.target.value);
                                        }}
                                        placeholder="seuemail@exemplo.com"
                                        required
                                        className="w-full h-11 pl-11 pr-4 bg-white border border-purple-200 rounded-xl text-sm font-semibold text-slate-700 outline-none focus:border-[#7c3aed] focus:ring-2 focus:ring-purple-500/10"
                                    />
                                </div>
                                {errors.email && (
                                    <p className="text-xs text-rose-500 font-semibold mt-1">
                                        {errors.email}
                                    </p>
                                )}
                                <span className="text-[11px] text-slate-400 mt-1 block">
                                    Utilizaremos este e-mail para responder ao seu chamado.
                                </span>
                            </div>

                            {/* Mensagem (Preenchida com informação de equívoco) */}
                            <div>
                                <label className="block text-xs font-bold uppercase text-slate-400 tracking-wider mb-1.5">
                                    Mensagem
                                </label>
                                <textarea
                                    value={message}
                                    onChange={e => {
                                        setErrors(prev => ({ ...prev, message: null }));
                                        setMessage(e.target.value);
                                    }}
                                    rows={4}
                                    className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 outline-none focus:border-[#7c3aed] resize-none"
                                />
                                {errors.message && (
                                    <p className="text-xs text-rose-500 font-semibold mt-1">
                                        {errors.message}
                                    </p>
                                )}
                            </div>
                        </div>

                        {/* Botões */}
                        <div className="mt-6 flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                            <button
                                type="button"
                                onClick={() => setView('alert')}
                                disabled={isSubmitting}
                                className="px-5 h-11 rounded-full border border-slate-200 text-slate-600 font-bold text-xs hover:bg-slate-50 transition-all cursor-pointer"
                            >
                                Cancelar
                            </button>

                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="px-7 h-11 rounded-full bg-gradient-to-r from-[#6019ea] to-[#7c3aed] text-white font-bold text-xs shadow-md shadow-purple-600/25 hover:shadow-lg active:scale-95 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
                            >
                                {isSubmitting ? (
                                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                ) : (
                                    <>
                                        <span>Enviar Chamado</span>
                                        <i className="fas fa-paper-plane text-xs"></i>
                                    </>
                                )}
                            </button>
                        </div>
                    </form>
                )}

                {/* ────────────────────────────────────────────────────────
                    3. VISUALIZAÇÃO: SUCESSO / CÓDIGO DO CHAMADO
                   ──────────────────────────────────────────────────────── */}
                {view === 'success' && (
                    <div className="p-6 md:p-8 flex flex-col items-center text-center">
                        <div className="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-500 text-3xl mb-4 shadow-xs">
                            <i className="fas fa-circle-check"></i>
                        </div>

                        <h3 className="text-xl md:text-2xl font-bold text-slate-800 leading-tight">
                            Chamado Aberto com Sucesso!
                        </h3>

                        <div className="my-5 p-4 bg-purple-50/70 border border-purple-200/60 rounded-2xl w-full">
                            <span className="text-xs font-bold text-purple-600 uppercase tracking-widest block mb-1">
                                Código de Abertura do Chamado
                            </span>
                            <span className="text-2xl font-black text-[#1e1b4b] tracking-wide">
                                {ticketCode}
                            </span>
                        </div>

                        <p className="text-slate-600 text-sm leading-relaxed max-w-sm font-normal">
                            Seu chamado foi registrado com sucesso. Nosso time de especialistas dará tratativa ao seu caso e responderá no e-mail <strong className="text-slate-800">{email}</strong>.
                        </p>

                        <button
                            type="button"
                            onClick={onClose}
                            className="w-full h-[48px] rounded-full bg-[#1e1b4b] hover:bg-slate-800 text-white font-bold text-[14px] mt-6 transition-all cursor-pointer shadow-md"
                        >
                            Fechar
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}

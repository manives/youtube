import React, { useState, useEffect, useRef } from 'react';
import { usePage, router } from '@inertiajs/react';
import axios from 'axios';
import Swal from 'sweetalert2';

export default function EmailVerificationBlocker({ forceShow = false }) {
    const { auth, must_verify_email: mustVerifyFromProps } = usePage().props;
    const user = auth?.user;

    // Se o usuário já verificou ou é admin, não deve bloquear
    const isVerified = Boolean(user?.email_verified || user?.email_verified_at);
    const isAdmin = ['admin', 'super-admin'].includes(auth?.activeRole) || ['admin', 'super-admin'].includes(user?.role);

    // Deve exibir se forçado (ex: pós-onboarding imediato) ou se a prop do backend indicar necessidade
    const shouldBlock = (forceShow || mustVerifyFromProps) && !isVerified && !isAdmin;

    const [isVisible, setIsVisible] = useState(shouldBlock);
    const [currentEmail, setCurrentEmail] = useState(user?.email || '');
    const [isEditingEmail, setIsEditingEmail] = useState(false);
    const [newEmailInput, setNewEmailInput] = useState('');
    const [isSavingEmail, setIsSavingEmail] = useState(false);

    // Código de 6 dígitos
    const [codeDigits, setCodeDigits] = useState(['', '', '', '', '', '']);
    const [isSubmittingCode, setIsSubmittingCode] = useState(false);
    const [isResending, setIsResending] = useState(false);
    const [cooldown, setCooldown] = useState(0);
    const [smtpWarning, setSmtpWarning] = useState(null);
    const [isSuccessAnimated, setIsSuccessAnimated] = useState(false);
    const [isLoggingOut, setIsLoggingOut] = useState(false);

    const inputRefs = useRef([]);

    // Sincroniza visibilidade caso as props mudem
    useEffect(() => {
        if (shouldBlock && !isSuccessAnimated) {
            setIsVisible(true);
        } else if (isVerified) {
            setIsVisible(false);
        }
    }, [shouldBlock, isVerified, isSuccessAnimated]);

    // Timer de Cooldown para Reenvio
    useEffect(() => {
        let interval;
        if (cooldown > 0) {
            interval = setInterval(() => setCooldown((prev) => prev - 1), 1000);
        }
        return () => clearInterval(interval);
    }, [cooldown]);

    // Polling inteligente em tempo real para detectar quando o link foi clicado no celular / outra aba
    useEffect(() => {
        if (!isVisible || isVerified || isSuccessAnimated) return;

        const pollInterval = setInterval(async () => {
            try {
                const res = await axios.get('/email/check-status');
                if (res.data?.verified) {
                    clearInterval(pollInterval);
                    handleValidationSuccess('E-mail confirmado com sucesso pelo link!');
                }
            } catch (e) {
                // Silencioso em caso de oscilação momentânea
            }
        }, 3500);

        return () => clearInterval(pollInterval);
    }, [isVisible, isVerified, isSuccessAnimated]);

    // Dispara envio automático na primeira vez que o blocker aparece caso ainda não tenha sido gerado código
    useEffect(() => {
        if (isVisible && !isVerified && cooldown === 0) {
            // Requisita envio silencioso do link/código caso não tenha sido enviado recentemente
            axios.post('/email/verification-notification')
                .then((res) => {
                    setCooldown(60);
                    setSmtpWarning(null);
                })
                .catch((err) => {
                    if (err.response?.data?.smtp_error) {
                        setSmtpWarning(err.response.data.message || 'O servidor recusou a entrega neste endereço de e-mail.');
                    }
                });
        }
    }, [isVisible]);

    const handleValidationSuccess = (msg) => {
        setIsSuccessAnimated(true);
        Swal.fire({
            title: 'Parabéns! 🎉',
            text: msg || 'Seu e-mail foi validado com sucesso! Acesso liberado.',
            icon: 'success',
            timer: 2500,
            showConfirmButton: false,
            customClass: { popup: 'rounded-[32px]' }
        });

        setTimeout(() => {
            setIsVisible(false);
            router.reload({ preserveScroll: true });
        }, 2200);
    };

    // Manipulação dos 6 dígitos
    const handleDigitChange = (index, value) => {
        const cleaned = value.replace(/\D/g, '');
        if (!cleaned) {
            const next = [...codeDigits];
            next[index] = '';
            setCodeDigits(next);
            return;
        }

        // Se o usuário colou múltiplos dígitos (ex: 6 dígitos de uma vez)
        if (cleaned.length > 1) {
            const pasted = cleaned.slice(0, 6).split('');
            const next = [...codeDigits];
            pasted.forEach((char, idx) => {
                if (index + idx < 6) next[index + idx] = char;
            });
            setCodeDigits(next);
            const focusIndex = Math.min(index + pasted.length, 5);
            inputRefs.current[focusIndex]?.focus();

            // Se completou 6 dígitos na colagem, submete automaticamente
            if (next.every(d => d !== '')) {
                submitCode(next.join(''));
            }
            return;
        }

        const next = [...codeDigits];
        next[index] = cleaned.charAt(0);
        setCodeDigits(next);

        // Avança para o próximo campo
        if (index < 5 && cleaned) {
            inputRefs.current[index + 1]?.focus();
        }

        // Se completou 6 dígitos, dispara validação
        if (index === 5 || next.every(d => d !== '')) {
            submitCode(next.join(''));
        }
    };

    const handleKeyDown = (index, e) => {
        if (e.key === 'Backspace' && !codeDigits[index] && index > 0) {
            inputRefs.current[index - 1]?.focus();
        }
    };

    const submitCode = async (codeToSubmit = null) => {
        const finalCode = codeToSubmit || codeDigits.join('');
        if (finalCode.length !== 6) {
            Swal.fire({
                title: 'Código incompleto',
                text: 'Por favor, digite todos os 6 números do código de confirmação.',
                icon: 'warning',
                confirmButtonColor: '#4f46e5',
                customClass: { popup: 'rounded-[30px]' }
            });
            return;
        }

        setIsSubmittingCode(true);
        try {
            const res = await axios.post('/email/verify-code', { code: finalCode });
            if (res.data.success) {
                handleValidationSuccess(res.data.message);
            }
        } catch (err) {
            const errMsg = err.response?.data?.message || 'Código de verificação incorreto ou expirado.';
            Swal.fire({
                title: 'Código Inválido',
                text: errMsg,
                icon: 'error',
                confirmButtonColor: '#4f46e5',
                customClass: { popup: 'rounded-[30px]' }
            });
            setCodeDigits(['', '', '', '', '', '']);
            inputRefs.current[0]?.focus();
        } finally {
            setIsSubmittingCode(false);
        }
    };

    const handleResend = async () => {
        if (cooldown > 0 || isResending) return;

        setIsResending(true);
        try {
            const res = await axios.post('/email/verification-notification');
            if (res.data.success) {
                setCooldown(60);
                setSmtpWarning(null);
                Swal.fire({
                    title: 'Novo Código Enviado! ✉️',
                    text: 'Verifique sua caixa de entrada e a pasta de spam.',
                    icon: 'success',
                    timer: 2500,
                    showConfirmButton: false,
                    customClass: { popup: 'rounded-[30px]' }
                });
            }
        } catch (err) {
            if (err.response?.data?.smtp_error) {
                setSmtpWarning(err.response.data.message);
            } else {
                Swal.fire('Atenção', err.response?.data?.message || 'Erro ao reenviar. Aguarde um instante.', 'error');
            }
        } finally {
            setIsResending(false);
        }
    };

    const handleSaveNewEmail = async () => {
        if (!newEmailInput || !newEmailInput.includes('@')) {
            Swal.fire('Atenção', 'Informe um endereço de e-mail válido.', 'warning');
            return;
        }

        setIsSavingEmail(true);
        try {
            const res = await axios.post('/email/update-email', { email: newEmailInput });
            if (res.data.success) {
                setCurrentEmail(res.data.email);
                setIsEditingEmail(false);
                setNewEmailInput('');
                setCooldown(60);
                setCodeDigits(['', '', '', '', '', '']);

                if (res.data.smtp_error) {
                    setSmtpWarning(res.data.message);
                } else {
                    setSmtpWarning(null);
                    Swal.fire({
                        title: 'E-mail Atualizado! ✉️',
                        text: 'Enviamos o código e o link para o seu novo endereço.',
                        icon: 'success',
                        timer: 2500,
                        showConfirmButton: false,
                        customClass: { popup: 'rounded-[30px]' }
                    });
                }
            }
        } catch (err) {
            const msg = err.response?.data?.errors?.email?.[0] || err.response?.data?.message || 'Erro ao atualizar e-mail.';
            Swal.fire('Erro', msg, 'error');
        } finally {
            setIsSavingEmail(false);
        }
    };

    const handleLogout = () => {
        if (isLoggingOut) return;
        setIsLoggingOut(true);
        try {
            router.post('/logout', {}, {
                onSuccess: () => {
                    window.location.href = '/login';
                },
                onError: () => {
                    window.location.href = '/login';
                },
                onFinish: () => {
                    window.location.href = '/login';
                }
            });
        } catch (_) {
            window.location.href = '/login';
        }
    };

    if (!isVisible) return null;

    const firstName = user?.name ? user.name.split(' ')[0] : 'Compositor';

    return (
        <div className="fixed inset-0 z-[9998] bg-slate-950/85 backdrop-blur-xl flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-300">
            <div className="bg-white w-full max-w-lg rounded-[38px] shadow-2xl border border-slate-100 overflow-hidden relative p-6 sm:p-10 text-center animate-in zoom-in-95 duration-200">
                
                {/* Brilho decorativo de fundo */}
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-72 h-32 bg-gradient-to-b from-indigo-100/60 to-transparent rounded-full blur-2xl -z-10 pointer-events-none" />

                {/* Ícone Intimista e Acolhedor */}
                <div className="relative mb-6">
                    <div className="w-20 h-20 mx-auto rounded-3xl bg-indigo-50 border border-indigo-100/80 flex items-center justify-center text-indigo-600 shadow-xl shadow-indigo-100/60 transition-transform duration-300 hover:scale-105">
                        <i className="fas fa-envelope-open-text text-3xl animate-bounce" style={{ animationDuration: '2.5s' }}></i>
                    </div>
                    {/* Badge KYC Flutuante */}
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-black uppercase tracking-wider mt-4 shadow-xs">
                        <i className="fas fa-shield-alt text-[10px]"></i>
                        <span>+10 Pts de Segurança KYC</span>
                    </div>
                </div>

                {/* Título e Texto Intimista */}
                <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight leading-snug mb-2">
                    Quase lá, {firstName}! ✉️
                </h2>
                <p className="text-sm text-slate-500 font-medium leading-relaxed max-w-md mx-auto mb-6">
                    Para proteger suas músicas, garantir a autoria das suas obras e liberar seu acesso completo à plataforma, confirme seu endereço de e-mail.
                </p>

                {/* Box de Exibição do E-mail Atual */}
                <div className="bg-slate-50/80 border border-slate-200/80 rounded-2xl p-3.5 mb-6 text-left transition-all">
                    {!isEditingEmail ? (
                        <div className="flex items-center justify-between gap-3">
                            <div className="min-w-0 flex items-center gap-2.5">
                                <div className="w-8 h-8 rounded-xl bg-indigo-100/60 text-indigo-600 flex items-center justify-center shrink-0 text-xs">
                                    <i className="fas fa-at"></i>
                                </div>
                                <div className="truncate">
                                    <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block leading-none">
                                        E-mail cadastrado
                                    </span>
                                    <span className="text-sm font-bold text-slate-800 truncate block mt-0.5">
                                        {currentEmail}
                                    </span>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => {
                                    setNewEmailInput(currentEmail);
                                    setIsEditingEmail(true);
                                }}
                                className="text-xs font-bold text-indigo-600 hover:text-indigo-700 bg-white hover:bg-indigo-50/60 px-3 py-1.5 rounded-xl border border-slate-200 shadow-2xs shrink-0 transition-all flex items-center gap-1.5"
                                title="Corrigir e-mail digitado"
                            >
                                <i className="fas fa-pen text-[10px]"></i>
                                <span>Corrigir</span>
                            </button>
                        </div>
                    ) : (
                        <div className="space-y-2">
                            <label className="text-[10px] font-black uppercase tracking-wider text-slate-500 block">
                                Digite seu e-mail correto:
                            </label>
                            <div className="flex items-center gap-2">
                                <input
                                    type="email"
                                    value={newEmailInput}
                                    onChange={(e) => setNewEmailInput(e.target.value)}
                                    placeholder="seuemail@exemplo.com"
                                    className="flex-1 text-xs font-medium px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                                    autoFocus
                                />
                                <button
                                    type="button"
                                    onClick={handleSaveNewEmail}
                                    disabled={isSavingEmail}
                                    className="px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 transition-all disabled:opacity-50 shrink-0"
                                >
                                    {isSavingEmail ? <i className="fas fa-spinner fa-spin"></i> : 'Salvar'}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setIsEditingEmail(false)}
                                    className="px-3 py-2 rounded-xl bg-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-300 transition-all shrink-0"
                                >
                                    Cancelar
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Aviso sutil se o SMTP falhou por domínio inexistente */}
                    {smtpWarning && (
                        <div className="mt-2.5 pt-2.5 border-t border-rose-200/60 flex items-start gap-2 text-rose-600 text-xs font-medium animate-in fade-in duration-200">
                            <i className="fas fa-exclamation-triangle mt-0.5 text-rose-500 shrink-0"></i>
                            <span>
                                {smtpWarning} Clique em <strong>Corrigir</strong> para inserir um e-mail válido.
                            </span>
                        </div>
                    )}
                </div>

                {/* Bloco de Digitação do Código de 6 dígitos */}
                <div className="mb-6">
                    <label className="text-xs font-bold text-slate-700 block mb-3">
                        Digite o código de 6 números enviado ao seu e-mail:
                    </label>

                    <div className="flex items-center justify-center gap-2 sm:gap-2.5 mb-4">
                        {codeDigits.map((digit, idx) => (
                            <input
                                key={idx}
                                ref={(el) => (inputRefs.current[idx] = el)}
                                type="text"
                                inputMode="numeric"
                                maxLength={6}
                                value={digit}
                                onChange={(e) => handleDigitChange(idx, e.target.value)}
                                onKeyDown={(e) => handleKeyDown(idx, e)}
                                disabled={isSubmittingCode}
                                className="w-11 h-13 sm:w-12 sm:h-14 text-center text-xl sm:text-2xl font-black rounded-2xl border-2 border-slate-200 bg-slate-50/60 text-slate-800 focus:bg-white focus:border-indigo-600 focus:ring-4 focus:ring-indigo-100 transition-all outline-none"
                            />
                        ))}
                    </div>

                    <button
                        type="button"
                        onClick={() => submitCode()}
                        disabled={isSubmittingCode || codeDigits.some(d => d === '')}
                        className="w-full py-3.5 px-6 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm transition-all shadow-lg shadow-indigo-200 hover:shadow-indigo-300 disabled:opacity-50 disabled:shadow-none flex items-center justify-center gap-2"
                    >
                        {isSubmittingCode ? (
                            <>
                                <i className="fas fa-spinner fa-spin text-sm"></i>
                                <span>Validando Código...</span>
                            </>
                        ) : (
                            <>
                                <span>Confirmar Código</span>
                                <i className="fas fa-arrow-right text-xs"></i>
                            </>
                        )}
                    </button>
                </div>

                {/* Opção Alternativa: Link no E-mail com Detecção Automática */}
                <div className="bg-indigo-50/40 border border-indigo-100/80 rounded-2xl p-3.5 mb-6 text-xs text-slate-600 flex items-center gap-3 text-left">
                    <div className="w-3 h-3 rounded-full bg-emerald-500 animate-ping shrink-0 ml-1"></div>
                    <div className="leading-relaxed">
                        <span className="font-bold text-slate-700 block">Prefere clicar no link?</span>
                        Basta abrir a mensagem no seu celular e clicar em <strong>"Validar Meu E-mail"</strong>. Esta tela liberará seu acesso na hora!
                    </div>
                </div>

                {/* Ações de Reenvio e Logout */}
                <div className="flex items-center justify-between gap-4 pt-2 border-t border-slate-100 text-xs text-slate-500">
                    <button
                        type="button"
                        onClick={handleResend}
                        disabled={cooldown > 0 || isResending}
                        className="font-bold text-indigo-600 hover:text-indigo-800 transition-colors disabled:text-slate-400 disabled:cursor-not-allowed flex items-center gap-1.5"
                    >
                        {isResending ? (
                            <i className="fas fa-spinner fa-spin"></i>
                        ) : (
                            <i className="fas fa-redo-alt text-[10px]"></i>
                        )}
                        <span>
                            {cooldown > 0 ? `Reenviar código em ${cooldown}s` : 'Não recebeu? Reenviar código'}
                        </span>
                    </button>

                    <button
                        type="button"
                        onClick={handleLogout}
                        disabled={isLoggingOut}
                        className="font-medium text-slate-400 hover:text-slate-600 transition-colors flex items-center gap-1 disabled:opacity-50 cursor-pointer"
                    >
                        {isLoggingOut ? (
                            <i className="fas fa-spinner fa-spin text-[10px]"></i>
                        ) : (
                            <i className="fas fa-sign-out-alt text-[10px]"></i>
                        )}
                        <span>{isLoggingOut ? 'Saindo...' : 'Sair da conta'}</span>
                    </button>
                </div>

            </div>
        </div>
    );
}

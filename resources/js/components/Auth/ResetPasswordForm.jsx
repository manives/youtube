import React, { useState } from 'react';
import axios from 'axios';
import PasswordStrength from './PasswordStrength';

/**
 * Shared Reset Password Form Component
 * Integrated into AuthCard design ecosystem.
 */
export default function ResetPasswordForm({ token = '', email = '', onSuccess, onSwitch }) {
    const [data, setData] = useState({
        token: token,
        email: email,
        password: '',
        password_confirmation: '',
    });

    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [showStrength, setShowStrength] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [errors, setErrors] = useState({});
    const [successMessage, setSuccessMessage] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        setErrors({});
        setSuccessMessage('');

        if (data.password !== data.password_confirmation) {
            setErrors({ password_confirmation: 'As senhas não coincidem.' });
            setIsLoading(false);
            return;
        }

        if (data.password.length < 6) {
            setErrors({ password: 'A senha deve ter no mínimo 6 caracteres.' });
            setIsLoading(false);
            return;
        }

        try {
            const url = route('hitmaker.password.update') === '#' ? '/hitmaker/auth/reset-password' : route('hitmaker.password.update');
            const response = await axios.post(url, {
                token: data.token,
                email: data.email,
                password: data.password,
                password_confirmation: data.password_confirmation
            }, {
                headers: {
                    'X-Requested-With': 'XMLHttpRequest',
                    'Accept': 'application/json',
                }
            });

            if (response.data.success) {
                setSuccessMessage('Senha redefinida com sucesso! Entrando...');
                setTimeout(() => {
                    if (onSuccess) {
                        onSuccess(response.data);
                    } else if (response.data.redirect) {
                        window.location.href = response.data.redirect;
                    } else {
                        window.location.href = '/escritorio-virtual';
                    }
                }, 1000);
            } else {
                setErrors({ general: response.data.message || 'Falha ao redefinir senha.' });
            }
        } catch (err) {
            if (err.response?.data?.errors) {
                setErrors(err.response.data.errors);
            } else if (err.response?.data?.message) {
                setErrors({ general: err.response.data.message });
            } else {
                setErrors({ general: 'Ocorreu um erro ao processar a redefinição de senha.' });
            }
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className={`w-full space-y-3 transition-opacity duration-300 ${isLoading ? 'opacity-60 pointer-events-none' : 'opacity-100'}`}>
            {successMessage && (
                <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3.5 mb-2 text-center animate-in fade-in">
                    <p className="text-[13px] font-bold text-emerald-600 leading-tight flex items-center justify-center gap-1.5">
                        <i className="fas fa-check-circle"></i>
                        {successMessage}
                    </p>
                </div>
            )}

            {errors.general && (
                <div className="bg-rose-50 border border-rose-200 rounded-2xl p-3.5 mb-2 text-center animate-in fade-in">
                    <p className="text-[12px] font-bold text-rose-600 leading-tight flex items-center justify-center gap-1.5">
                        <i className="fas fa-circle-exclamation"></i>
                        {errors.general}
                    </p>
                </div>
            )}

            {/* Campo E-mail (Identificação da conta) */}
            <div className="relative w-full mb-2">
                <i className="fas fa-envelope absolute left-6 top-[26px] -translate-y-1/2 text-[#6e57ab] opacity-60 text-sm"></i>
                <input 
                    type="email"
                    value={data.email}
                    readOnly={Boolean(email)}
                    onChange={e => setData(prev => ({ ...prev, email: e.target.value }))}
                    placeholder="Seu e-mail"
                    className="w-full h-[52px] pl-[56px] pr-5 border border-slate-200 rounded-full focus:border-[#6e57ab] focus:ring-4 focus:ring-[#6e57ab]/10 outline-none transition-all font-['Outfit'] font-bold text-[15px] bg-slate-50 text-slate-700 placeholder:font-normal placeholder:text-slate-400 shadow-sm cursor-default"
                />
                {errors.email && <p className="text-[12px] font-bold text-rose-500 px-6 mt-1">{errors.email}</p>}
            </div>

            {/* Campo Nova Senha */}
            <div className="relative w-full mb-2">
                <i className="fas fa-lock absolute left-6 top-[26px] -translate-y-1/2 text-[#6e57ab] opacity-60 text-sm"></i>
                <input 
                    type={showPassword ? "text" : "password"}
                    value={data.password}
                    onChange={e => setData(prev => ({ ...prev, password: e.target.value }))}
                    onFocus={() => setShowStrength(true)}
                    onBlur={() => setShowStrength(false)}
                    placeholder="Nova Senha (mínimo 6 dígitos)"
                    autoComplete="new-password"
                    autoFocus
                    className="w-full h-[52px] rounded-full border border-slate-200 pl-[56px] pr-[52px] focus:border-[#6e57ab] focus:ring-4 focus:ring-[#6e57ab]/10 outline-none transition-all font-['Outfit'] font-bold text-[15px] bg-white text-slate-700 placeholder:font-normal placeholder:text-slate-400 shadow-sm"
                />
                <button 
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-6 top-[26px] -translate-y-1/2 text-slate-300 hover:text-[#6e57ab] transition-colors bg-transparent border-none p-0 cursor-pointer"
                >
                    <i className={`fas ${showPassword ? 'fa-eye-slash' : 'fa-eye'} text-sm`}></i>
                </button>

                {/* Medidor de Força da Senha */}
                <PasswordStrength 
                    password={data.password} 
                    visible={showStrength} 
                    position="bottom" 
                />

                {errors.password && <p className="text-[12px] font-bold text-rose-500 px-6 mt-1">{errors.password}</p>}
            </div>

            {/* Campo Confirmar Nova Senha */}
            <div className="relative w-full mb-3">
                <i className="fas fa-lock absolute left-6 top-[26px] -translate-y-1/2 text-[#6e57ab] opacity-60 text-sm"></i>
                <input 
                    type={showConfirmPassword ? "text" : "password"}
                    value={data.password_confirmation}
                    onChange={e => setData(prev => ({ ...prev, password_confirmation: e.target.value }))}
                    placeholder="Confirme a Nova Senha"
                    autoComplete="new-password"
                    className="w-full h-[52px] rounded-full border border-slate-200 pl-[56px] pr-[52px] focus:border-[#6e57ab] focus:ring-4 focus:ring-[#6e57ab]/10 outline-none transition-all font-['Outfit'] font-bold text-[15px] bg-white text-slate-700 placeholder:font-normal placeholder:text-slate-400 shadow-sm"
                />
                <button 
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-6 top-[26px] -translate-y-1/2 text-slate-300 hover:text-[#6e57ab] transition-colors bg-transparent border-none p-0 cursor-pointer"
                >
                    <i className={`fas ${showConfirmPassword ? 'fa-eye-slash' : 'fa-eye'} text-sm`}></i>
                </button>
                {errors.password_confirmation && <p className="text-[12px] font-bold text-rose-500 px-6 mt-1">{errors.password_confirmation}</p>}
            </div>

            {/* Botão de Ação: Redefinir Senha */}
            <button 
                type="submit"
                disabled={isLoading}
                className="w-full h-[52px] bg-[#6e57ab] hover:bg-[#5b4694] text-white border-none rounded-full text-[15px] font-bold font-['Outfit'] shadow-lg shadow-[#6e57ab]/25 active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer mt-2 disabled:opacity-60"
            >
                {isLoading ? (
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                    <>
                        <i className="fas fa-lock-open text-xs"></i>
                        <span>Redefinir Senha e Entrar</span>
                    </>
                )}
            </button>

            {/* Link para voltar ao Login */}
            <div className="text-center pt-2">
                <button 
                    type="button"
                    onClick={() => onSwitch?.('login')}
                    className="text-[13px] font-bold text-[#6e57ab] hover:text-[#5b4694] transition-colors bg-transparent border-none cursor-pointer"
                >
                    <i className="fas fa-arrow-left mr-1.5 text-xs"></i>
                    Voltar para o Login
                </button>
            </div>
        </form>
    );
}

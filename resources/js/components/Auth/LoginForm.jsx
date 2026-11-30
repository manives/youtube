import React, { useState } from 'react';
import { useForm } from '@inertiajs/react';
import axios from 'axios';

/**
 * Shared Login Form Component
 * Matches "Image 1" design equilibrium.
 */
export default function LoginForm({ onSuccess, onSwitch }) {
    const [showPassword, setShowPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [localErrors, setLocalErrors] = useState({});
    
    const { data, setData } = useForm({
        phone: '',
        password: '',
        remember: true,
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        setIsLoading(true);
        setLocalErrors({});
        
        // Garantimos que o POST vá para /login mesmo se o helper route falhar, e preservamos a querystring
        const baseUrl = route('login.post') === '#' ? '/login' : route('login.post');
        const url = `${baseUrl}${window.location.search}`;
        
        // Usamos axios em vez do post do useForm para evitar crash no router do Inertia 2.0 
        // durante o redirecionamento/reload (race condition).
        axios.post(url, data, {
                headers: {
                    'X-Requested-With': 'XMLHttpRequest',
                    'Accept': 'application/json',
                }
            })
            .then(res => {
                // Simulamos o comportamento do Inertia para o componente pai
                onSuccess?.({
                    props: res.data,
                    flash: res.data.flash || {}
                });
            })
            .catch(err => {
                setIsLoading(false);
                // Se houver erro de versão do Inertia (409 Conflict)
                if (err.response?.status === 409) {
                    window.location.reload();
                    return;
                }
                // Atualizamos os erros para exibição no formulário
                if (err.response?.data?.errors) {
                    setLocalErrors(err.response.data.errors);
                }
            });
    };

    const errors = localErrors;

    return (
        <div className={`w-full transition-opacity duration-300 ${isLoading ? 'opacity-60 pointer-events-none' : 'opacity-100'}`}>
            {/* Welcome Header */}
            <div className="w-full text-left mb-6">
                <h1 className="text-[25px] sm:text-[27px] font-extrabold text-[#1e1136] tracking-tight leading-tight font-['Outfit']">
                    Bem-vindo(a)!
                </h1>
                <p className="text-[14px] sm:text-[14.5px] text-[#6d6582] font-normal leading-[1.45] mt-1.5">
                    Faça seu login para continuar<br />
                    com sua jornada musical.
                </p>
            </div>

            <form onSubmit={handleSubmit} className="w-full">
                {/* E-mail Input */}
                <div className="relative w-full mb-3.5">
                    <span className="absolute left-5 top-[25px] -translate-y-1/2 text-[#7a6f96] pointer-events-none flex items-center justify-center">
                        <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                            <rect x="2" y="4" width="20" height="16" rx="3" />
                            <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                        </svg>
                    </span>
                    <input 
                        type="text"
                        value={data.phone}
                        onChange={e => setData('phone', e.target.value.toLowerCase())}
                        placeholder="E-mail"
                        autoComplete="username"
                        autoFocus
                        className="w-full h-[50px] pl-[50px] pr-5 border border-[#d6d0e6] rounded-full focus:bg-white focus:border-[#6333e8] focus:ring-4 focus:ring-[#6333e8]/10 outline-none transition-all font-['Outfit'] font-medium text-[14.5px] bg-[#f2f0f9] text-[#28154d] placeholder:font-normal placeholder:text-[#968eb0]"
                    />
                    {errors.phone && <p className="text-[12px] font-bold text-rose-500 px-5 mt-1">{errors.phone}</p>}
                </div>

                {/* Password Input */}
                <div className="relative w-full mb-3.5">
                    <span className="absolute left-5 top-[25px] -translate-y-1/2 text-[#7a6f96] pointer-events-none flex items-center justify-center">
                        <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                            <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                        </svg>
                    </span>
                    <input 
                        type={showPassword ? "text" : "password"}
                        value={data.password}
                        onChange={e => setData('password', e.target.value)}
                        placeholder="Senha"
                        autoComplete="current-password"
                        className="w-full h-[50px] rounded-full border border-[#d6d0e6] pl-[50px] pr-[48px] focus:bg-white focus:border-[#6333e8] focus:ring-4 focus:ring-[#6333e8]/10 outline-none transition-all font-['Outfit'] font-medium text-[14.5px] bg-[#f2f0f9] text-[#28154d] placeholder:font-normal placeholder:text-[#968eb0]"
                    />
                    <button 
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-4 top-[25px] -translate-y-1/2 text-[#7a6f96] hover:text-[#6333e8] transition-colors bg-transparent border-none p-1 cursor-pointer flex items-center justify-center"
                        tabIndex={-1}
                    >
                        {showPassword ? (
                            <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                                <line x1="1" y1="1" x2="23" y2="23" />
                            </svg>
                        ) : (
                            <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                                <circle cx="12" cy="12" r="3" />
                            </svg>
                        )}
                    </button>
                    {errors.password && <p className="text-[12px] font-bold text-rose-500 px-5 mt-1">{errors.password}</p>}
                </div>

                {/* Options Row */}
                <div className="flex items-center justify-between px-0.5 mt-1 mb-6 gap-2 w-full">
                    <label className="flex items-center gap-2 cursor-pointer group shrink-0">
                        <input 
                            type="checkbox" 
                            checked={data.remember}
                            onChange={e => setData('remember', e.target.checked)}
                            className="w-[16px] h-[16px] rounded-[4px] border-[#968eb0] text-[#6333e8] focus:ring-[#6333e8] accent-[#6333e8] cursor-pointer"
                        />
                        <span className="text-[13px] font-normal text-[#4a4260] group-hover:text-[#1e1136] transition-colors pointer-events-none select-none whitespace-nowrap">
                            Lembrar de mim
                        </span>
                    </label>
                    <button 
                        type="button"
                        onClick={() => onSwitch?.('forgot')}
                        className="text-[13px] font-medium text-[#6333e8] underline underline-offset-2 hover:text-[#4b1ed1] bg-transparent border-none p-0 cursor-pointer shrink-0 whitespace-nowrap transition-colors"
                    >
                        Esqueceu sua senha?
                    </button>
                </div>

                {/* Submit Button */}
                <button 
                    type="submit"
                    disabled={isLoading}
                    className="w-full h-[50px] bg-gradient-to-r from-[#5b28e5] via-[#6634f0] to-[#7140fa] hover:from-[#501ed6] hover:to-[#6330ec] text-white border-none rounded-full text-[15px] font-bold font-['Outfit'] shadow-[0_6px_20px_rgba(99,51,232,0.28)] active:scale-[0.98] transition-all flex items-center justify-center gap-2.5 disabled:opacity-60 cursor-pointer"
                >
                    {isLoading ? (
                        <div className="flex items-center gap-2.5">
                            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            <span>Autenticando...</span>
                        </div>
                    ) : (
                        <>
                            <span>Entrar</span>
                            <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                <line x1="5" y1="12" x2="19" y2="12" />
                                <polyline points="12 5 19 12 12 19" />
                            </svg>
                        </>
                    )}
                </button>

                {/* Divider & Create Account Section */}
                <div className="w-full border-t border-[#e4dff0] my-6" />

                <div className="w-full text-center">
                    <p className="text-[13px] text-[#6d6582] font-normal mb-3">
                        Ainda não tem uma conta?
                    </p>
                    <button
                        type="button"
                        onClick={() => onSwitch?.('register')}
                        className="w-full h-[48px] rounded-full border border-[#b7add1] bg-transparent hover:bg-[#6333e8]/[0.05] hover:border-[#6333e8] text-[#28154d] font-bold text-[14.5px] font-['Outfit'] active:scale-[0.98] transition-all flex items-center justify-center cursor-pointer"
                    >
                        Criar conta
                    </button>
                </div>
            </form>
        </div>
    );
}

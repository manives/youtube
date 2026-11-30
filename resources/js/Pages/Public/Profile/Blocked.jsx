import React from 'react';
import { Head, router } from '@inertiajs/react';

export default function Blocked({ auth, landpage, user }) {
    return (
        <div 
            className="h-screen w-screen bg-[#00322c] flex flex-col items-center justify-start bg-fixed overflow-y-auto"
            style={{ 
                backgroundImage: `url('/images/login/background-form-login-home.svg')`,
                backgroundSize: '370px'
            }}
        >
            <Head title="Perfil Indisponível" />

            {/* Header */}
            <div className="w-full max-w-[95%] lg:max-w-[800px] xl:max-w-[1000px] flex items-center justify-between py-6 px-4 select-none flex-shrink-0">
                <div className="flex items-center gap-3">
                    {auth?.user ? (
                        <>
                            <div className="w-10 h-10 rounded-full bg-slate-200 overflow-hidden border-2 border-white shadow">
                                <img src={auth.user.photo_url || '/images/user-music.svg'} alt={auth.user.name} className="w-full h-full object-cover" />
                            </div>
                            <div className="flex flex-col text-left">
                                <span className="text-[9px] font-black text-slate-400/80 uppercase tracking-widest leading-none">BEM-VINDO(A)</span>
                                <span className="text-xs font-bold text-white uppercase tracking-tight truncate max-w-[200px] mt-0.5">{auth.user.name}</span>
                            </div>
                        </>
                    ) : (
                        <div className="flex flex-col text-left">
                            <span className="text-[9px] font-black text-slate-400/80 uppercase tracking-widest leading-none">BEM-VINDO(A)</span>
                            <span className="text-xs font-bold text-white uppercase tracking-tight mt-0.5">VISITANTE</span>
                        </div>
                    )}
                </div>
                
                {/* Logo */}
                <div className="w-12 h-12 bg-black rounded-full flex items-center justify-center border border-slate-700/50 shadow-lg">
                    <span className="text-white font-black text-sm tracking-tighter">.top</span>
                </div>

                <div className="flex items-center gap-4">
                    <div className="flex flex-col items-center cursor-pointer opacity-70 hover:opacity-100 transition-opacity">
                        <div className="w-8 h-8 rounded-full flex items-center justify-center text-white">
                            <i className="fas fa-briefcase"></i>
                        </div>
                        <span className="text-[8px] font-black text-white/80 uppercase tracking-widest mt-0.5">Hits</span>
                    </div>
                    <div className="flex flex-col items-center cursor-pointer opacity-70 hover:opacity-100 transition-opacity">
                        <div className="w-8 h-8 rounded-full flex items-center justify-center text-white">
                            <i className="fas fa-palette"></i>
                        </div>
                        <span className="text-[8px] font-black text-white/80 uppercase tracking-widest mt-0.5">Tema</span>
                    </div>
                </div>
            </div>

            {/* Main block message card in the center */}
            <div className="flex-1 w-full max-w-[95%] lg:max-w-[800px] xl:max-w-[1000px] flex items-center justify-center px-4 py-6">
                <div className="w-full py-16 px-6 md:px-12 bg-[#021815]/90 border border-[#04332d]/40 rounded-[40px] shadow-2xl flex flex-col items-center text-center space-y-8 select-none">
                    
                    {/* Center Icon */}
                    <div className="relative">
                        <img src="/images/usuario-bloqueado.svg" alt="Bloqueado" className="w-36 h-36 object-contain" />
                    </div>

                    {/* Message Title & Description */}
                    <div className="space-y-4 max-w-xl">
                        <h2 className="text-xl md:text-2xl font-black text-white leading-tight">
                            Perfil de compositor não encontrado ou momentaneamente indisponível.
                        </h2>
                        <p className="text-xs md:text-sm text-slate-400 font-semibold leading-relaxed">
                            O compositor que você está tentando acessar não existe, foi removido da plataforma ou está temporariamente indisponível.
                        </p>
                    </div>

                    {/* Support bar */}
                    <div className="w-full max-w-md bg-[#002722]/50 border border-[#053d35]/30 rounded-3xl p-5 flex items-center gap-4 text-left">
                        <div className="w-10 h-10 rounded-full bg-[#003830] flex items-center justify-center text-emerald-400 flex-shrink-0">
                            <i className="fas fa-headphones text-lg"></i>
                        </div>
                        <div className="text-xs leading-normal">
                            <p className="text-white font-bold">Verifique o link ou tente novamente mais tarde.</p>
                            <p className="text-slate-400 font-semibold mt-0.5">Se o problema persistir, entre em contato com o suporte.</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Footer floating Navigation Bar */}
            <div className="w-full py-8 flex justify-center select-none flex-shrink-0">
                <div className="bg-[#021815]/80 border border-[#04332d]/30 px-6 py-3.5 rounded-full flex items-center gap-6 shadow-xl backdrop-blur-md">
                    <div className="w-10 h-10 rounded-full bg-slate-800/50 flex items-center justify-center text-white/50 cursor-not-allowed">
                        <i className="fas fa-compact-disc"></i>
                    </div>
                    <div className="w-10 h-10 rounded-full bg-slate-800/50 flex items-center justify-center text-white/50 cursor-not-allowed">
                        <i className="fas fa-heart"></i>
                    </div>
                    <div className="w-12 h-12 rounded-full bg-[#044a41] flex items-center justify-center text-emerald-300 cursor-pointer shadow-md shadow-emerald-950/20" onClick={() => router.get('/')}>
                        <i className="fas fa-search text-lg"></i>
                    </div>
                    <div className="w-10 h-10 rounded-full bg-slate-800/50 flex items-center justify-center text-white/50 cursor-not-allowed">
                        <i className="fas fa-headphones"></i>
                    </div>
                    <div className="w-10 h-10 rounded-full bg-slate-800/50 flex items-center justify-center text-white/50 cursor-not-allowed">
                        <i className="fas fa-user-secret"></i>
                    </div>
                </div>
            </div>
        </div>
    );
}

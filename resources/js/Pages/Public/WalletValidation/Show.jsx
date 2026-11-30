import React from 'react';
import { Head, Link } from '@inertiajs/react';

export default function Show({ isValid, composer, validationDetails, errorMessage, composerCode }) {
    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-emerald-50/40 text-slate-800 flex flex-col justify-between font-sans selection:bg-emerald-500 selection:text-white">
            <Head title={isValid ? `Autenticidade Confirmada — ${composer?.name} (${composer?.composer_code})` : 'Validação de Registro — compositor.top'} />

            {/* Top Navigation */}
            <header className="border-b border-slate-100/80 bg-white/80 backdrop-blur-md sticky top-0 z-50">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 h-20 flex items-center justify-between">
                    <Link href="/" className="flex items-center gap-3">
                        <img src="/images/logocompositortop.png" alt="compositor.top" className="h-8 w-auto object-contain" onError={(e) => { e.target.src = '/icons/icon-192.png'; }} />
                        <span className="text-xs font-black tracking-widest text-emerald-600 bg-emerald-50 border border-emerald-100 px-2.5 py-1 rounded-full uppercase">
                            Validação Oficial
                        </span>
                    </Link>

                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                        <i className="fas fa-shield-halved text-emerald-500 text-base"></i>
                        <span className="hidden sm:inline">Ambiente Seguro & Criptografado</span>
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <main className="flex-1 flex items-center justify-center p-4 sm:p-6 lg:p-8">
                <div className="max-w-xl w-full">
                    {isValid ? (
                        <div className="bg-white rounded-[32px] border border-slate-100 shadow-[0_25px_60px_-15px_rgba(16,185,129,0.12)] overflow-hidden animate-in fade-in zoom-in-95 duration-500">
                            {/* Header Status Bar */}
                            <div className="bg-gradient-to-r from-emerald-500 to-teal-600 p-6 sm:p-8 text-white text-center relative overflow-hidden">
                                <div className="absolute -right-8 -bottom-8 w-32 h-32 bg-white/10 rounded-full blur-xl pointer-events-none"></div>
                                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-white text-emerald-600 shadow-xl mb-4 text-2xl font-black">
                                    <i className="fas fa-check"></i>
                                </div>
                                <h1 className="text-xl sm:text-2xl font-black tracking-tight mb-1 uppercase">
                                    Autenticidade Confirmada
                                </h1>
                                <p className="text-emerald-50 text-xs sm:text-sm font-medium">
                                    Registro de compositor ativo e verificado na base oficial
                                </p>
                            </div>

                            {/* Body Information */}
                            <div className="p-6 sm:p-8 space-y-6">
                                {/* Composer Profile Card */}
                                <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 p-5 rounded-2xl bg-slate-50/80 border border-slate-100">
                                    {composer?.photo_url ? (
                                        <img 
                                            src={composer.photo_url} 
                                            alt={composer.name} 
                                            className="w-20 h-20 rounded-2xl object-cover ring-4 ring-white shadow-md flex-shrink-0"
                                        />
                                    ) : (
                                        <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-700 text-white flex items-center justify-center text-2xl font-black ring-4 ring-white shadow-md flex-shrink-0">
                                            {composer?.name?.charAt(0) || 'C'}
                                        </div>
                                    )}

                                    <div className="text-center sm:text-left flex-1 min-w-0">
                                        <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-100/70 text-emerald-800 text-[10px] font-black uppercase tracking-wider mb-1.5">
                                            <i className="fas fa-badge-check text-emerald-600"></i>
                                            Compositor Oficial
                                        </div>
                                        <h2 className="text-lg font-black text-slate-900 truncate">
                                            {composer?.nome_artistico ? `${composer.nome_artistico}` : composer?.name}
                                        </h2>
                                        {composer?.nome_artistico && composer?.name && (
                                            <p className="text-xs text-slate-500 font-medium truncate">
                                                Nome civil: {composer.name}
                                            </p>
                                        )}
                                        <p className="text-xs font-mono font-bold text-emerald-600 mt-1">
                                            ID: {composer?.composer_code}
                                        </p>
                                    </div>
                                </div>

                                {/* Validation Meta Grid */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">
                                            Identificador Oficial
                                        </span>
                                        <span className="font-mono font-black text-slate-800 text-sm">
                                            {composer?.composer_code}
                                        </span>
                                    </div>

                                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">
                                            Status do Cadastro
                                        </span>
                                        <span className="inline-flex items-center gap-1 font-bold text-emerald-700">
                                            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                                            Ativo & Homologado
                                        </span>
                                    </div>

                                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">
                                            Data da Consulta
                                        </span>
                                        <span className="font-medium text-slate-700">
                                            {validationDetails?.validated_at}
                                        </span>
                                    </div>

                                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">
                                            Hash de Integridade
                                        </span>
                                        <span className="font-mono text-[11px] font-bold text-slate-700 truncate block">
                                            {validationDetails?.validation_hash}
                                        </span>
                                    </div>
                                </div>

                                {/* Security Notice */}
                                <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-100/80 flex items-start gap-3">
                                    <i className="fas fa-lock-alt text-emerald-600 text-lg mt-0.5"></i>
                                    <div className="text-xs leading-relaxed text-emerald-950 font-medium">
                                        Esta validação confirma que o titular possui registro ativo e autenticado pela plataforma <strong className="font-bold">compositor.top</strong>, com conformidade de integridade e registro autoral.
                                    </div>
                                </div>

                                <div className="text-center pt-2">
                                    <Link 
                                        href="/"
                                        className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-slate-900 text-white text-xs font-black uppercase tracking-wider hover:bg-emerald-600 transition-all shadow-md hover:shadow-lg"
                                    >
                                        <i className="fas fa-home"></i>
                                        Conhecer a compositor.top
                                    </Link>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="bg-white rounded-[32px] border border-rose-100 shadow-[0_25px_60px_-15px_rgba(244,63,94,0.1)] overflow-hidden p-8 text-center animate-in fade-in zoom-in-95 duration-500">
                            <div className="w-16 h-16 rounded-full bg-rose-50 text-rose-500 flex items-center justify-center mx-auto text-2xl font-black mb-4">
                                <i className="fas fa-exclamation-triangle"></i>
                            </div>
                            <h1 className="text-xl font-black text-slate-900 mb-2 uppercase">
                                Registro Não Encontrado
                            </h1>
                            <p className="text-xs sm:text-sm text-slate-500 mb-6 leading-relaxed max-w-sm mx-auto">
                                {errorMessage || `Não foi possível encontrar nenhum registro associado ao código ${composerCode || ''}.`}
                            </p>

                            <Link 
                                href="/"
                                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-slate-900 text-white text-xs font-black uppercase tracking-wider hover:bg-slate-800 transition-all"
                            >
                                Ir para Página Inicial
                            </Link>
                        </div>
                    )}
                </div>
            </main>

            {/* Footer */}
            <footer className="border-t border-slate-100 bg-white/60 py-6 text-center text-xs text-slate-400">
                <div className="max-w-4xl mx-auto px-4">
                    © {new Date().getFullYear()} compositor.top — Sistema Oficial de Identidade e Direitos Musicais.
                </div>
            </footer>
        </div>
    );
}

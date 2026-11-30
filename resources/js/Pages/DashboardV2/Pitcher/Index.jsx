import React from 'react';
import { Head } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';

export default function Index({ auth }) {
    return (
        <AuthenticatedLayout 
            user={auth?.user} 
            header="Pitcher"
        >
            <Head title="Pitcher — Em Breve" />
                        

            <div className="min-h-[60vh] flex flex-col items-center justify-center text-center px-4 relative overflow-hidden bg-white rounded-[40px] shadow-sm border border-slate-100">
                {/* Decorative Elements */}
                <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-50 rounded-full -mr-48 -mt-48 opacity-40 blur-3xl"></div>
                <div className="absolute bottom-0 left-0 w-96 h-96 bg-purple-50 rounded-full -ml-48 -mb-48 opacity-40 blur-3xl"></div>

                <div className="relative z-10 space-y-8 max-w-2xl">
                    <div className="relative inline-block">
                        <div className="w-32 h-32 bg-indigo-600 rounded-[40px] flex items-center justify-center text-white text-5xl shadow-2xl shadow-indigo-600/30 rotate-12">
                            <i className="fas fa-rocket"></i>
                        </div>
                        <div className="absolute -top-4 -right-4 w-12 h-12 bg-amber-400 border-4 border-white rounded-full flex items-center justify-center text-white animate-bounce shadow-lg">
                            <i className="fas fa-star text-lg"></i>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <h2 className="text-5xl font-black text-slate-800 tracking-tight leading-none">
                            O Futuro do <span className="text-indigo-600">Pitching</span> está Chegando.
                        </h2>
                        <p className="text-xl text-slate-500 font-medium leading-relaxed">
                            Estamos treinando nossos algoritmos para ajudar você a "vender" sua música com perfeição para gravadoras, playlists e curadores mundiais.
                        </p>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
                        <div className="bg-slate-50 px-6 py-3 rounded-2xl border border-slate-100 flex items-center gap-3">
                            <span className="w-3 h-3 bg-emerald-500 rounded-full animate-pulse"></span>
                            <span className="text-sm font-bold text-slate-600 uppercase tracking-widest">Em Desenvolvimento Ativo</span>
                        </div>
                        <button className="bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-4 rounded-2xl font-black transition-all hover:-translate-y-1 shadow-xl shadow-indigo-600/30">
                            Ser Avisado no Lançamento
                        </button>
                    </div>

                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-12">
                        {[
                            { icon: 'fa-bullseye', label: 'Alvos Precisos' },
                            { icon: 'fa-chart-line', label: 'Market Metrics' },
                            { icon: 'fa-paper-plane', label: 'Envio Direto' },
                            { icon: 'fa-shield-halved', label: 'Proteção Total' }
                        ].map((item, idx) => (
                            <div key={idx} className="bg-slate-50/50 p-4 rounded-3xl border border-slate-100 text-center">
                                <i className={`fas ${item.icon} text-indigo-400 text-xl mb-2`}></i>
                                <span className="block text-[10px] uppercase font-black text-slate-400 tracking-widest leading-none">{item.label}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}

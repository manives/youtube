import React from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, useForm, Link } from '@inertiajs/react';

export default function Create({ auth }) {
    const { data, setData, post, processing, errors } = useForm({
        subject: '',
        category: 'Suporte Técnico',
        message: '',
        attachments: [],
    });

    const categories = [
        'Suporte Técnico',
        'Financeiro / Cobrança',
        'Sugestões / Feedback',
        'Dúvidas Comerciais',
        'Denunciar Abuso',
        'Outros'
    ];

    const handleSubmit = (e) => {
        e.preventDefault();
        post('/escritorio-virtual/suporte');
    };

    const handleFileChange = (e) => {
        const files = Array.from(e.target.files);
        const oversized = files.filter(f => f.size > 10 * 1024 * 1024);
        
        if (oversized.length > 0) {
            alert(`O arquivo "${oversized[0].name}" excede o limite de 10MB.`);
            return;
        }
        
        setData('attachments', [...data.attachments, ...files]);
    };

    const removeFile = (index) => {
        setData('attachments', data.attachments.filter((_, i) => i !== index));
    };

    return (
        <AuthenticatedLayout
            user={auth.user}
            header="Abrir Novo Chamado"
            headerSubtitle="Conte-nos o que está acontecendo para que possamos ajudar."
            headerActions={
                <Link 
                    href="/escritorio-virtual/suporte" 
                    className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-600 rounded-xl font-bold text-xs hover:bg-slate-50 transition-all shadow-sm"
                >
                    <i className="fas fa-arrow-left"></i>
                    Voltar para a lista
                </Link>
            }
        >
            <Head title="Abrir Chamado" />

            <div className="max-w-3xl">

                <form onSubmit={handleSubmit} className="bg-white rounded-[32px] p-8 border border-slate-100 shadow-sm space-y-6 relative overflow-hidden">
                    {/* Loading Overlay */}
                    {processing && data.attachments.length > 0 && (
                        <div className="absolute inset-0 z-30 bg-white/80 backdrop-blur-md flex flex-col items-center justify-center">
                            <div className="w-16 h-16 border-4 border-indigo-100 border-t-indigo-600 rounded-full animate-spin mb-6"></div>
                            <h4 className="text-xl font-black text-indigo-900 uppercase tracking-widest">Enviando Chamado...</h4>
                            <p className="text-sm font-bold text-indigo-400 mt-2">Aguarde, estamos processando seus arquivos.</p>
                        </div>
                    )}

                    <div>
                        <label className="block text-xs font-black uppercase text-slate-400 tracking-widest mb-2 px-1">
                            Assunto do Atendimento
                        </label>
                        <input
                            type="text"
                            value={data.subject}
                            onChange={e => setData('subject', e.target.value)}
                            placeholder="Ex: Problema com o arquivo de áudio"
                            className="w-full bg-slate-50 border-slate-100 rounded-2xl py-4 px-6 focus:ring-0 focus:border-indigo-500 outline-none font-bold text-slate-700"
                        />
                        {errors.subject && <div className="text-red-500 text-xs mt-2 font-bold px-1">{errors.subject}</div>}
                    </div>

                    <div>
                        <label className="block text-xs font-black uppercase text-slate-400 tracking-widest mb-2 px-1">
                            Categoria
                        </label>
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                            {categories.map(cat => (
                                <button
                                    key={cat}
                                    type="button"
                                    onClick={() => setData('category', cat)}
                                    className={`py-3 px-4 rounded-xl text-xs font-bold border-2 transition-all ${
                                        data.category === cat 
                                        ? 'bg-indigo-50 border-indigo-500 text-indigo-700 shadow-sm' 
                                        : 'bg-white border-slate-100 text-slate-500 hover:border-slate-200'
                                    }`}
                                >
                                    {cat}
                                </button>
                            ))}
                        </div>
                        {errors.category && <div className="text-red-500 text-xs mt-2 font-bold px-1">{errors.category}</div>}
                    </div>

                    <div>
                        <label className="block text-xs font-black uppercase text-slate-400 tracking-widest mb-2 px-1">
                            Sua Mensagem / Descrição
                        </label>
                        <textarea
                            value={data.message}
                            onChange={e => setData('message', e.target.value)}
                            rows="6"
                            placeholder="Descreva detalhadamente sua solicitação..."
                            className="w-full bg-slate-50 border-slate-100 rounded-2xl py-4 px-6 focus:ring-0 focus:border-indigo-500 outline-none font-bold text-slate-700 resize-none"
                        ></textarea>
                        {errors.message && <div className="text-red-500 text-xs mt-2 font-bold px-1">{errors.message}</div>}
                    </div>

                    <div>
                        <label className="block text-xs font-black uppercase text-slate-400 tracking-widest mb-2 px-1">
                            Anexar Arquivos (Opcional)
                        </label>
                        <div className="relative border-2 border-dashed border-slate-100 rounded-2xl p-8 text-center hover:bg-slate-50 transition-all group">
                            <input
                                type="file"
                                multiple
                                onChange={handleFileChange}
                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                            />
                            <div className="flex flex-col items-center">
                                <div className="w-12 h-12 bg-slate-100 text-slate-400 rounded-xl flex items-center justify-center text-xl mb-3 group-hover:scale-110 transition-transform">
                                    <i className="fas fa-cloud-upload-alt"></i>
                                </div>
                                <span className="text-slate-800 font-bold text-sm">Arraste ou clique para anexar</span>
                                <span className="text-slate-400 text-xs mt-1">Imagens, PDF ou Áudio (MP3, WAV) de até 10MB</span>
                            </div>
                        </div>
                        {data.attachments.length > 0 && (
                            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {data.attachments.map((file, i) => (
                                    <div key={i} className="flex items-center gap-3 bg-indigo-50/50 p-3 rounded-xl border border-indigo-100 group">
                                        <i className="fas fa-file text-indigo-400"></i>
                                        <span className="text-xs font-bold text-indigo-700 flex-1 truncate">{file.name}</span>
                                        <button 
                                            type="button" 
                                            onClick={() => removeFile(i)}
                                            className="w-8 h-8 flex items-center justify-center rounded-lg bg-white text-slate-300 hover:text-red-500 hover:shadow-sm transition-all"
                                        >
                                            <i className="fas fa-times"></i>
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                        {errors.attachments && <div className="text-red-500 text-xs mt-2 font-bold px-1">{errors.attachments}</div>}
                    </div>

                    <div className="pt-4">
                        <button
                            type="submit"
                            disabled={processing}
                            className="w-full bg-indigo-600 text-white rounded-2xl py-4 font-black transition-all hover:bg-indigo-700 shadow-xl shadow-indigo-600/30 active:scale-95 disabled:opacity-50"
                        >
                            {processing ? (
                                <i className="fas fa-circle-notch fa-spin"></i>
                            ) : 'Enviar Chamado'}
                        </button>
                    </div>
                </form>
            </div>
        </AuthenticatedLayout>
    );
}

import React, { useRef, useEffect } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, useForm, Link } from '@inertiajs/react';

export default function Show({ auth, ticket }) {
    const scrollRef = useRef(null);
    const fileInputRef = useRef(null);
    const [lightbox, setLightbox] = React.useState({ open: false, url: '', type: '' });
    
    const { data, setData, post, processing, reset, errors } = useForm({
        message: '',
        attachments: [],
    });

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [ticket.messages]);

    const handleSubmit = (e) => {
        e.preventDefault();
        post(`/suporte/${ticket.id}/message`, {
            onSuccess: () => {
                reset();
                if (fileInputRef.current) fileInputRef.current.value = "";
            },
        });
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
            header={`Chamado #${String(ticket.id).padStart(5, '0')}`}
            headerSubtitle={ticket.subject}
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
            <Head title={`Chamado #${ticket.id}`} />

            <div className="flex flex-col lg:flex-row gap-8">
                {/* Discussion Thread */}
                <div className="flex-1">
                    <div className="mb-6 flex items-center justify-between">
                        <Link href="/escritorio-virtual/suporte" className="text-sm font-bold text-slate-400 hover:text-indigo-600 flex items-center gap-2 transition-colors">
                            <i className="fas fa-arrow-left"></i>
                            Voltar
                        </Link>
                        <div className="flex items-center gap-3">
                            <span className={`text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-full ${ticket.status_info.color}`}>
                                {ticket.status_info.label}
                            </span>
                        </div>
                    </div>

                    <div className="bg-white rounded-[32px] border border-slate-100 shadow-sm overflow-hidden flex flex-col h-[600px]">
                        {/* Messages Area */}
                        <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50/30">
                            {ticket.messages.map((msg) => (
                                <div key={msg.id} className={`flex ${msg.is_admin ? 'justify-start' : 'justify-end'}`}>
                                    <div className={`max-w-[85%] rounded-[24px] p-5 shadow-sm ${
                                        msg.is_admin 
                                        ? 'bg-white border border-slate-100 text-slate-800 rounded-bl-none' 
                                        : 'bg-indigo-600 text-white rounded-br-none'
                                    }`}>
                                        <div className="flex items-center justify-between gap-4 mb-2">
                                            <span className={`text-[10px] font-black uppercase tracking-widest ${msg.is_admin ? 'text-indigo-600' : 'text-indigo-200'}`}>
                                                {msg.is_admin ? 'Suporte Hitmaker' : 'Você'}
                                            </span>
                                            <span className={`text-[10px] ${msg.is_admin ? 'text-slate-400' : 'text-indigo-200'}`}>
                                                {new Date(msg.created_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                                            </span>
                                        </div>
                                        <p className="text-sm font-medium whitespace-pre-wrap leading-relaxed">{msg.message}</p>
                                        
                                        {/* Attachments in message */}
                                        {msg.attachments && msg.attachments.length > 0 && (
                                            <div className="mt-4 pt-4 border-t border-black/5 flex flex-wrap gap-2">
                                                {msg.attachments.map((path, idx) => {
                                                    const url = `/storage/${path}`;
                                                    return (
                                                        <button 
                                                            key={idx} 
                                                            onClick={() => {
                                                                const isImg = path.match(/\.(jpg|jpeg|png)$/i);
                                                                const isAudio = path.match(/\.(mp3|wav)$/i);
                                                                setLightbox({ 
                                                                    open: true, 
                                                                    url: `/storage/${path}`, 
                                                                    type: isImg ? 'image' : (isAudio ? 'audio' : 'file') 
                                                                });
                                                            }}
                                                            className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition-all ${
                                                                msg.is_admin ? 'bg-slate-50 text-slate-600' : 'bg-indigo-700 text-white'
                                                            }`}
                                                        >
                                                            <i className={`fas ${
                                                                path.match(/\.(jpg|jpeg|png)$/i) ? 'fa-image' : 
                                                                path.match(/\.(mp3|wav)$/i) ? 'fa-volume-up' : 'fa-file-pdf'
                                                            }`}></i>
                                                            Anexo {idx + 1}
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Reply Area */}
                        {ticket.status !== 'closed' && (
                            <form onSubmit={handleSubmit} className="p-4 border-t border-slate-100 bg-white relative">
                                {/* Loading Overlay */}
                                {processing && data.attachments.length > 0 && (
                                    <div className="absolute inset-0 z-20 bg-white/80 backdrop-blur-sm flex flex-col items-center justify-center rounded-b-[32px]">
                                        <div className="w-12 h-12 border-4 border-indigo-100 border-t-indigo-600 rounded-full animate-spin mb-4"></div>
                                        <h4 className="text-sm font-black text-indigo-900 uppercase tracking-widest">Enviando anexos...</h4>
                                        <p className="text-[10px] font-bold text-indigo-400 mt-1">Aguarde, isso pode levar alguns segundos.</p>
                                    </div>
                                )}

                                <div className="bg-slate-50 rounded-2xl p-3 border border-slate-100 focus-within:border-indigo-300 transition-all">
                                    <textarea
                                        value={data.message}
                                        onChange={e => setData('message', e.target.value)}
                                        placeholder="Escreva sua resposta..."
                                        rows="3"
                                        className="w-full bg-transparent border-none focus:ring-0 outline-none text-sm font-medium text-slate-700 py-2 resize-none"
                                    ></textarea>
                                    
                                    <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-200/50">
                                        <div className="flex flex-col gap-2 flex-1">
                                            <div className="flex items-center gap-2">
                                                <label className="cursor-pointer w-10 h-10 flex items-center justify-center rounded-xl hover:bg-slate-200 text-slate-400 transition-all">
                                                    <input
                                                        ref={fileInputRef}
                                                        type="file"
                                                        multiple
                                                        onChange={handleFileChange}
                                                        className="hidden"
                                                    />
                                                    <i className="fas fa-paperclip"></i>
                                                </label>
                                                <span className="text-xs font-bold text-slate-400">Anexar arquivos</span>
                                            </div>

                                            {data.attachments.length > 0 && (
                                                <div className="flex flex-wrap gap-2 mt-1">
                                                    {data.attachments.map((file, i) => (
                                                        <div key={i} className="flex items-center gap-2 bg-white border border-slate-100 px-3 py-1.5 rounded-xl shadow-sm group">
                                                            <i className="fas fa-file text-indigo-400 text-[10px]"></i>
                                                            <span className="text-[10px] font-bold text-slate-600 truncate max-w-[120px]">{file.name}</span>
                                                            <button 
                                                                type="button" 
                                                                onClick={() => removeFile(i)}
                                                                className="text-slate-300 hover:text-red-500 transition-colors"
                                                            >
                                                                <i className="fas fa-times"></i>
                                                            </button>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                        <button
                                            type="submit"
                                            disabled={processing || (!data.message && data.attachments.length === 0)}
                                            className="bg-indigo-600 text-white px-6 py-2 rounded-xl font-black text-sm hover:bg-indigo-700 transition-all disabled:opacity-50 flex items-center gap-2"
                                        >
                                            {processing ? <i className="fas fa-circle-notch fa-spin"></i> : <i className="fas fa-paper-plane"></i>}
                                            Enviar
                                        </button>
                                    </div>
                                </div>
                                {errors.message && <div className="text-red-500 text-[10px] mt-1 font-bold px-1">{errors.message}</div>}
                            </form>
                        )}
                    </div>
                </div>

                {/* Sidebar Info */}
                <div className="w-full md:w-80 space-y-6">
                    <div className="bg-white rounded-[32px] p-6 border border-slate-100 shadow-sm relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-50 rounded-full -mr-16 -mt-16 opacity-50"></div>
                        <h4 className="text-xs font-black uppercase text-slate-400 tracking-widest mb-4 relative z-10">Detalhes do Chamado</h4>
                        
                        <div className="space-y-4 relative z-10">
                            <div>
                                <div className="text-[10px] font-black uppercase text-slate-300 tracking-wider">Assunto</div>
                                <div className="text-sm font-bold text-slate-800">{ticket.subject}</div>
                            </div>
                            <div>
                                <div className="text-[10px] font-black uppercase text-slate-300 tracking-wider">Categoria</div>
                                <div className="text-sm font-bold text-slate-800">{ticket.category}</div>
                            </div>
                            <div>
                                <div className="text-[10px] font-black uppercase text-slate-300 tracking-wider">Aberto Em</div>
                                <div className="text-sm font-bold text-slate-800">
                                    {new Date(ticket.created_at).toLocaleDateString('pt-BR')} às {new Date(ticket.created_at).toLocaleTimeString('pt-BR', {hour: '2-digit', minute:'2-digit'})}
                                </div>
                            </div>
                        </div>
                    </div>

                    {ticket.status === 'closed' ? (
                        <div className="bg-emerald-50 rounded-[32px] p-6 border border-emerald-100 text-center">
                            <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center text-xl mx-auto mb-3">
                                <i className="fas fa-check-circle"></i>
                            </div>
                            <h5 className="font-bold text-emerald-800 mb-1">Chamado Resolvido</h5>
                            <p className="text-xs text-emerald-700/70">Este chamado foi marcado como concluído. Se precisar de mais ajuda, você pode abrir um novo chamado.</p>
                        </div>
                    ) : (
                        <div className="bg-indigo-50 rounded-[32px] p-6 border border-indigo-100">
                            <div className="flex items-center gap-3 mb-3">
                                <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-indigo-500 shadow-sm text-lg">
                                    <i className="fas fa-info-circle"></i>
                                </div>
                                <h5 className="font-bold text-indigo-900 text-sm">Aviso de Suporte</h5>
                            </div>
                            <p className="text-xs text-indigo-700/70 leading-relaxed">Nosso tempo médio de resposta é de até **24 horas úteis**. Fique atento às suas notificações.</p>
                        </div>
                    )}
                </div>
            </div>

            {/* Lightbox / Modal Player */}
            {lightbox.open && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                    <div 
                        className="absolute inset-0 bg-slate-900/90 backdrop-blur-md animate-in fade-in duration-300" 
                        onClick={() => setLightbox({ ...lightbox, open: false })}
                    ></div>
                    
                    <button 
                        onClick={() => setLightbox({ ...lightbox, open: false })}
                        className="absolute top-6 right-6 w-12 h-12 flex items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-all z-20"
                    >
                        <i className="fas fa-times text-xl"></i>
                    </button>

                    <div className="relative z-10 max-w-4xl w-full flex items-center justify-center animate-in zoom-in-95 duration-300">
                        {lightbox.type === 'image' && (
                            <img src={lightbox.url} alt="Preview" className="max-h-[85vh] rounded-[32px] shadow-2xl border-4 border-white/5" />
                        )}
                        
                        {lightbox.type === 'audio' && (
                            <div className="bg-white rounded-[40px] p-10 w-full max-w-md shadow-2xl relative overflow-hidden group">
                                <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-indigo-500 to-purple-500"></div>
                                <div className="flex flex-col items-center gap-6">
                                    <div className="w-20 h-20 bg-indigo-50 rounded-full flex items-center justify-center text-indigo-500 text-3xl animate-pulse">
                                        <i className="fas fa-volume-up"></i>
                                    </div>
                                    <div className="text-center">
                                        <h3 className="font-black text-indigo-950 uppercase tracking-widest text-sm mb-1">Visualização de Áudio</h3>
                                        <p className="text-xs font-bold text-slate-400">Clique no player abaixo para ouvir</p>
                                    </div>
                                    <audio controls className="w-full" autoPlay>
                                        <source src={lightbox.url} type="audio/mpeg" />
                                        Seu navegador não suporta o elemento de áudio.
                                    </audio>
                                </div>
                            </div>
                        )}

                        {lightbox.type === 'file' && (
                            <div className="bg-white rounded-[40px] p-10 w-full max-w-md shadow-2xl text-center">
                                <div className="w-20 h-20 bg-amber-50 rounded-full flex items-center justify-center text-amber-500 text-3xl mx-auto mb-6">
                                    <i className="fas fa-file-pdf"></i>
                                </div>
                                <h3 className="font-black text-slate-900 uppercase tracking-widest text-sm mb-6">Documento PDF</h3>
                                <a 
                                    href={lightbox.url} 
                                    target="_blank" 
                                    className="inline-flex items-center justify-center gap-2 w-full py-4 bg-indigo-600 text-white rounded-2xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200"
                                >
                                    <i className="fas fa-external-link-alt"></i>
                                    Abrir em nova aba
                                </a>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}
